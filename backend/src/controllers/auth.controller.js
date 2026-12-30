const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { poolPromise } = require('../config/db');
const { transporter, SMTP_FROM } = require('../config/mailer');

const JWT_SECRET = process.env.JWT_SECRET || 'dcms-secret-key';

// ── In-memory OTP store ───────────────────────────────────────────────────────
// Map<email, { otp, otpExpiresAt, resetToken, resetExpiresAt, requestCount, windowStart }>
const otpStore = new Map();

const OTP_EXPIRY_MS          = 10 * 60 * 1000; // 10 minutes
const RESET_TOKEN_EXPIRY_MS  = 15 * 60 * 1000; // 15 minutes
const RATE_WINDOW_MS         = 15 * 60 * 1000; // 15-minute rate window
const RATE_MAX               = 3;              // max 3 OTP requests per window

// ── Login ─────────────────────────────────────────────────────────────────────
const login = async (req, res) => {
  const { role, identifier, password } = req.body;

  if (!role || !identifier || !password) {
    return res.status(400).json({ message: 'Role, identifier, and password are required' });
  }

  try {
    const pool = await poolPromise;
    let query = '';

    if (role === 'Doctor') {
      query = 'SELECT DoctorID, FullName, Email, Password, Avatar, PhoneNumber, LicenseNumber FROM Doctor WHERE Email = @identifier';
    } else if (role === 'Secretary') {
      query = 'SELECT SecretaryID, FullName, Email, Password, Avatar, PhoneNumber FROM Secretary WHERE Email = @identifier';
    } else if (role === 'Patient') {
      query = 'SELECT PatientID, Username, Password, FullName, PhoneNumber, Avatar, Gender, DateOfBirth, [Group], Status, CityID FROM Patient WHERE Username = @identifier';
    } else {
      return res.status(400).json({ message: 'Invalid role specified' });
    }

    const result = await pool.request().input('identifier', identifier).query(query);
    const user = result.recordset[0];

    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.Password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    delete user.Password;

    const userId = user.DoctorID || user.SecretaryID || user.PatientID;
    const token = jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: '7d' });

    return res.status(200).json({ message: 'Login successful', user, role, token });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Internal server error during login' });
  }
};

// ── Forgot Password — Step 1: send OTP ───────────────────────────────────────
const forgotPassword = async (req, res) => {
  const { email, role } = req.body;
  if (!email) return res.status(400).json({ message: 'Email is required' });

  const isSecretary = role === 'Secretary';

  try {
    const pool = await poolPromise;
    const query = isSecretary
      ? 'SELECT SecretaryID FROM Secretary WHERE Email = @email'
      : 'SELECT DoctorID FROM Doctor WHERE Email = @email';
    const result = await pool.request()
      .input('email', email)
      .query(query);

    // Always return the same message to avoid leaking whether an email exists
    const GENERIC_MSG = 'If this email is registered, a reset code has been sent.';

    if (!result.recordset[0]) {
      return res.status(200).json({ message: GENERIC_MSG });
    }

    // Rate limiting
    const now = Date.now();
    const existing = otpStore.get(email);
    if (existing) {
      const windowElapsed = now - (existing.windowStart || 0);
      if (windowElapsed < RATE_WINDOW_MS && (existing.requestCount || 0) >= RATE_MAX) {
        return res.status(429).json({ message: 'Too many requests. Please wait before requesting another code.' });
      }
    }

    // Generate 6-digit OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const otpExpiresAt = now + OTP_EXPIRY_MS;

    const prev = otpStore.get(email) || { requestCount: 0, windowStart: now };
    const windowReset = now - (prev.windowStart || 0) >= RATE_WINDOW_MS;
    otpStore.set(email, {
      otp,
      otpExpiresAt,
      resetToken: null,
      resetExpiresAt: null,
      role: isSecretary ? 'Secretary' : 'Doctor',
      requestCount: windowReset ? 1 : (prev.requestCount || 0) + 1,
      windowStart: windowReset ? now : (prev.windowStart || now),
    });

    await transporter.sendMail({
      from: SMTP_FROM,
      to: email,
      subject: 'DCMS — Password Reset Code',
      html: `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:#0f172a;margin-bottom:8px;">Password Reset Code</h2>
          <p style="color:#475569;margin-bottom:20px;">Use the code below to reset your DCMS password. It expires in <strong>10 minutes</strong>.</p>
          <div style="font-size:40px;font-weight:800;letter-spacing:10px;color:#3b82f6;text-align:center;padding:20px 0;background:#f0f9ff;border-radius:8px;margin-bottom:20px;">${otp}</div>
          <p style="color:#94a3b8;font-size:12px;">If you did not request a password reset, you can safely ignore this email.</p>
        </div>
      `,
    });

    return res.status(200).json({ message: GENERIC_MSG });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ message: 'Failed to send reset code. Please try again.' });
  }
};

// ── Forgot Password — Step 2: verify OTP ─────────────────────────────────────
const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) return res.status(400).json({ message: 'Email and code are required' });

  const entry = otpStore.get(email);
  const now = Date.now();

  if (!entry || !entry.otp) {
    return res.status(400).json({ message: 'Invalid or expired code. Please request a new one.' });
  }

  if (now > entry.otpExpiresAt) {
    otpStore.delete(email);
    return res.status(400).json({ message: 'Code has expired. Please request a new one.' });
  }

  if (entry.otp !== String(otp).trim()) {
    return res.status(400).json({ message: 'Incorrect code. Please try again.' });
  }

  // OTP valid — issue a short-lived reset token and invalidate the OTP
  const resetToken = crypto.randomBytes(32).toString('hex');
  otpStore.set(email, {
    ...entry,
    otp: null,
    otpExpiresAt: null,
    resetToken,
    resetExpiresAt: now + RESET_TOKEN_EXPIRY_MS,
  });

  return res.status(200).json({ resetToken });
};

// ── Forgot Password — Step 3: reset password ─────────────────────────────────
const resetPassword = async (req, res) => {
  const { email, resetToken, newPassword } = req.body;

  if (!email || !resetToken || !newPassword) {
    return res.status(400).json({ message: 'Email, token, and new password are required' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters.' });
  }

  const entry = otpStore.get(email);
  const now = Date.now();

  if (!entry || !entry.resetToken) {
    return res.status(400).json({ message: 'Invalid or expired session. Please start over.' });
  }

  if (now > entry.resetExpiresAt) {
    otpStore.delete(email);
    return res.status(400).json({ message: 'Session expired. Please start over.' });
  }

  if (entry.resetToken !== resetToken) {
    return res.status(400).json({ message: 'Invalid session. Please start over.' });
  }

  // Role is taken from the stored entry — not trusted from the request body
  const isSecretary = entry.role === 'Secretary';

  try {
    const pool = await poolPromise;
    const hashed = await bcrypt.hash(newPassword, 12);

    const updateQuery = isSecretary
      ? 'UPDATE Secretary SET Password = @password WHERE Email = @email'
      : 'UPDATE Doctor SET Password = @password WHERE Email = @email';

    const result = await pool.request()
      .input('email', email)
      .input('password', hashed)
      .query(updateQuery);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    otpStore.delete(email);
    return res.status(200).json({ message: 'Password reset successfully.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ message: 'Failed to reset password. Please try again.' });
  }
};

// ── Patient Forgot Password — Step 1: submit username, create clinic request ──
const patientForgotPassword = async (req, res) => {
  const username = (req.body.username || '').trim();
  if (!username) return res.status(400).json({ message: 'Username is required' });

  const GENERIC_MSG = 'Your request has been submitted. A clinic staff member will verify your identity and reset your password.';

  try {
    const pool = await poolPromise;

    const patResult = await pool.request()
      .input('username', username)
      .query('SELECT PatientID FROM Patient WHERE LOWER(LTRIM(RTRIM(Username))) = LOWER(@username)');

    if (!patResult.recordset[0]) {
      return res.status(404).json({ message: 'USERNAME_NOT_FOUND' });
    }

    const patientId = patResult.recordset[0].PatientID;

    // One pending request per patient — do not create a duplicate
    const existing = await pool.request()
      .input('patientId', patientId)
      .query("SELECT RequestID FROM PatientPasswordResetRequest WHERE PatientID = @patientId AND Status = 'Pending'");

    if (existing.recordset[0]) {
      return res.status(200).json({ message: GENERIC_MSG });
    }

    const maxResult = await pool.request()
      .query('SELECT ISNULL(MAX(RequestID), 0) + 1 AS nextId FROM PatientPasswordResetRequest');
    const nextId = maxResult.recordset[0].nextId;

    await pool.request()
      .input('requestId', nextId)
      .input('patientId', patientId)
      .input('username', username)
      .query(`
        INSERT INTO PatientPasswordResetRequest (RequestID, PatientID, Username, RequestedAt, Status)
        VALUES (@requestId, @patientId, @username, GETDATE(), 'Pending')
      `);

    return res.status(200).json({ message: GENERIC_MSG });
  } catch (error) {
    console.error('Patient forgot password error:', error);
    return res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};

// ── Patient Reset Requests — list pending (Doctor/Secretary only) ─────────────
const getPatientResetRequests = async (_req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT r.RequestID, r.PatientID, r.Username, r.RequestedAt,
             p.FullName AS PatientFullName
      FROM PatientPasswordResetRequest r
      LEFT JOIN Patient p ON r.PatientID = p.PatientID
      WHERE r.Status = 'Pending'
      ORDER BY r.RequestedAt DESC
    `);
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Get patient reset requests error:', error);
    return res.status(500).json({ message: 'Failed to load reset requests.' });
  }
};

// ── Check Staff Email — validate before forgot-password flow (public) ─────────
const checkStaffEmail = async (req, res) => {
  const { email, role } = req.body;
  if (!email) return res.status(400).json({ message: 'Email is required' });
  try {
    const pool = await poolPromise;
    const isSecretary = role === 'Secretary';
    const query = isSecretary
      ? 'SELECT 1 AS found FROM Secretary WHERE Email = @email'
      : 'SELECT 1 AS found FROM Doctor WHERE Email = @email';
    const result = await pool.request().input('email', email).query(query);
    if (!result.recordset[0]) return res.status(404).json({ message: 'EMAIL_NOT_FOUND' });
    return res.status(200).json({ message: 'ok' });
  } catch (error) {
    console.error('Check staff email error:', error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
};

// ── Check Patient Username — validate before forgot-password flow (public) ────
const checkPatientUsername = async (req, res) => {
  const username = (req.body.username || '').trim();
  if (!username) return res.status(400).json({ message: 'Username is required' });
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('username', username)
      .query('SELECT 1 AS found FROM Patient WHERE LOWER(LTRIM(RTRIM(Username))) = LOWER(@username)');
    if (!result.recordset[0]) return res.status(404).json({ message: 'USERNAME_NOT_FOUND' });
    return res.status(200).json({ message: 'ok' });
  } catch (error) {
    console.error('Check patient username error:', error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
};

// ── Resolve Patient Reset — set new password (Doctor/Secretary only) ──────────
const resolvePatientReset = async (req, res) => {
  const { requestId, newPassword } = req.body;

  if (!requestId || !newPassword) {
    return res.status(400).json({ message: 'Request ID and new password are required' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters.' });
  }

  try {
    const pool = await poolPromise;

    const reqResult = await pool.request()
      .input('requestId', requestId)
      .query("SELECT PatientID FROM PatientPasswordResetRequest WHERE RequestID = @requestId AND Status = 'Pending'");

    if (!reqResult.recordset[0]) {
      return res.status(404).json({ message: 'Reset request not found or already resolved.' });
    }

    const patientId = reqResult.recordset[0].PatientID;
    const hashed = await bcrypt.hash(newPassword, 12);

    await pool.request()
      .input('password', hashed)
      .input('patientId', patientId)
      .query('UPDATE Patient SET Password = @password WHERE PatientID = @patientId');

    const resolvedBy = req.user ? `${req.user.role} (ID: ${req.user.userId})` : 'staff';
    const updateResult = await pool.request()
      .input('requestId', requestId)
      .input('resolvedBy', resolvedBy)
      .query(`
        UPDATE PatientPasswordResetRequest
        SET Status = 'Resolved', ResolvedAt = GETDATE(), ResolvedBy = @resolvedBy
        OUTPUT INSERTED.ResolvedAt
        WHERE RequestID = @requestId
      `);
    const resolvedAt = updateResult.recordset[0]?.ResolvedAt;

    const patData = await pool.request()
      .input('patientId', patientId)
      .query('SELECT Username, FullName, PhoneNumber FROM Patient WHERE PatientID = @patientId');
    const pat = patData.recordset[0] || {};

    return res.status(200).json({
      message: 'Patient password reset successfully.',
      patient: { username: pat.Username, fullName: pat.FullName, phoneNumber: pat.PhoneNumber },
      resolvedAt,
    });
  } catch (error) {
    console.error('Resolve patient reset error:', error);
    return res.status(500).json({ message: 'Failed to reset patient password.' });
  }
};

// ── Patient Reset History — resolved/completed requests (Doctor/Secretary only) ─
const getPatientResetHistory = async (_req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT r.RequestID, r.PatientID, r.Username, r.RequestedAt,
             r.ResolvedAt, r.ResolvedBy, r.Status,
             p.FullName AS PatientFullName
      FROM PatientPasswordResetRequest r
      LEFT JOIN Patient p ON r.PatientID = p.PatientID
      WHERE r.Status != 'Pending'
      ORDER BY r.ResolvedAt DESC
    `);
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Get patient reset history error:', error);
    return res.status(500).json({ message: 'Failed to load reset history.' });
  }
};

module.exports = { login, forgotPassword, verifyOtp, resetPassword, patientForgotPassword, checkStaffEmail, checkPatientUsername, getPatientResetRequests, resolvePatientReset, getPatientResetHistory };