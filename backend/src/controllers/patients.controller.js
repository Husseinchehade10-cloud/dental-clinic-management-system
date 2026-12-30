const { poolPromise } = require('../config/db');
const bcrypt = require('bcrypt');
const { getIO } = require('../config/socket');

// ── Credential validation ────────────────────────────────────────────────────
const validateCredentials = (username, password) => {
  const errors = [];

  if (username !== undefined && username !== null && username !== '') {
    if (username.length < 5) {
      errors.push({ en: 'Username must be at least 5 characters.', ar: 'اسم المستخدم يجب أن يكون 5 أحرف على الأقل.' });
    }
    if (!/[A-Z]/.test(username)) {
      errors.push({ en: 'Username must contain at least 1 capital letter.', ar: 'اسم المستخدم يجب أن يحتوي على حرف كبير واحد على الأقل.' });
    }
  }

  if (password !== undefined && password !== null && password !== '') {
    if (password.length < 8) {
      errors.push({ en: 'Password must be at least 8 characters.', ar: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.' });
    }
    if (!/[A-Z]/.test(password)) {
      errors.push({ en: 'Password must contain at least 1 capital letter.', ar: 'كلمة المرور يجب أن تحتوي على حرف كبير واحد على الأقل.' });
    }
    if (!/[0-9]/.test(password)) {
      errors.push({ en: 'Password must contain at least 1 number.', ar: 'كلمة المرور يجب أن تحتوي على رقم واحد على الأقل.' });
    }
    if (!/[@#$!%*?&]/.test(password)) {
      errors.push({ en: 'Password must contain at least 1 special symbol (@, #, $, !, %, *, ?, &).', ar: 'كلمة المرور يجب أن تحتوي على رمز خاص واحد على الأقل (@، #، $، !، %، *، ?، &).' });
    }
  }

  return errors;
};

const validatePatientProfile = (data) => {
  const errors = [];

  if (!data.FullName || !data.FullName.trim()) {
    errors.push({ en: 'Full Name is required.', ar: 'الاسم الكامل مطلوب.' });
  }
  if (!data.PhoneNumber || !data.PhoneNumber.trim()) {
    errors.push({ en: 'Phone Number is required.', ar: 'رقم الهاتف مطلوب.' });
  }
  if (!data.Gender || !['Male', 'Female'].includes(data.Gender)) {
    errors.push({ en: 'Gender is required.', ar: 'الجنس مطلوب.' });
  }
  if (!data.DateOfBirth || !data.DateOfBirth.trim()) {
    errors.push({ en: 'Date of Birth is required.', ar: 'تاريخ الميلاد مطلوب.' });
  }
  if (!data.Group || !['Normal', 'VIP'].includes(data.Group)) {
    errors.push({ en: 'Group is required.', ar: 'المجموعة مطلوبة.' });
  }

  const hasCityID = data.CityID !== undefined && data.CityID !== null && data.CityID !== '';
  const hasCityName = data.CityName && data.CityName.trim() !== '';
  if (!hasCityID && !hasCityName) {
    errors.push({ en: 'City is required.', ar: 'المدينة مطلوبة.' });
  }

  return errors;
};



const getPatients = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT p.PatientID, p.Username, p.FullName, p.PhoneNumber, p.Avatar, 
             p.Gender, p.DateOfBirth, p.[Group], p.Status, p.CityID, c.Name as CityName,
             p.CreatedAt
      FROM Patient p
      LEFT JOIN City c ON p.CityID = c.CityID
      ORDER BY p.PatientID DESC
    `);
    res.json(result.recordset);
  } catch (err) {
    console.error('Error fetching patients:', err);
    res.status(500).json({ error: 'Failed to fetch patients' });
  }
};

const getPatientById = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', id)
      .query(`
        SELECT p.PatientID, p.Username, p.FullName, p.PhoneNumber, p.Avatar, 
               p.Gender, p.DateOfBirth, p.[Group], p.Status, p.CityID, c.Name as CityName,
               p.CreatedAt
        FROM Patient p
        LEFT JOIN City c ON p.CityID = c.CityID
        WHERE p.PatientID = @id
      `);
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    res.json(result.recordset[0]);
  } catch (err) {
    console.error('Error fetching patient:', err);
    res.status(500).json({ error: 'Failed to fetch patient' });
  }
};

const createPatient = async (req, res) => {
  let { FullName, PhoneNumber, Avatar, Gender, DateOfBirth, Group, Status, CityID, CityName } = req.body;
  try {
    const profileErrors = validatePatientProfile(req.body);
    if (profileErrors.length > 0) {
      return res.status(400).json({
        error: 'Validation error',
        errorsEn: profileErrors.map(e => e.en),
        errorsAr: profileErrors.map(e => e.ar),
        messageEn: profileErrors.map(e => e.en).join(' '),
        messageAr: profileErrors.map(e => e.ar).join(' ')
      });
    }

    const pool = await poolPromise;

    // Reject if another patient with same FullName + PhoneNumber already exists
    const _normPhone = (PhoneNumber || '').replace(/[\s\-\+]/g, '');
    const _dupCheck = await pool.request()
      .input('fn', (FullName || '').trim())
      .input('ph', _normPhone)
      .query(`SELECT COUNT(*) AS cnt FROM Patient WHERE LOWER(LTRIM(RTRIM(FullName))) = LOWER(@fn) AND REPLACE(REPLACE(REPLACE(PhoneNumber, ' ', ''), '-', ''), '+', '') = @ph`);
    if (_dupCheck.recordset[0].cnt > 0) {
      return res.status(409).json({ error: 'Duplicate patient', errorEn: 'Patient already exists with same name and phone.', errorAr: 'مريض بنفس الاسم ورقم الهاتف موجود بالفعل.' });
    }

    let finalCityID = null;
    if (CityID !== undefined && CityID !== null && CityID !== '') {
      finalCityID = parseInt(CityID, 10);
      if (isNaN(finalCityID)) finalCityID = null;
    }

    // Auto-create City if CityName is provided but no CityID
    if (!finalCityID && CityName && CityName.trim() !== '') {
      const cityRes = await pool.request()
        .input('name', CityName.trim())
        .query(`
          IF NOT EXISTS (SELECT 1 FROM City WHERE Name = @name)
          BEGIN
            INSERT INTO City (Name) OUTPUT INSERTED.CityID VALUES (@name)
          END
          ELSE
          BEGIN
            SELECT CityID FROM City WHERE Name = @name
          END
        `);
      if (cityRes.recordset && cityRes.recordset.length > 0) {
        finalCityID = cityRes.recordset[0].CityID;
      }
    }

    // Insert patient with placeholder credentials first to get the PatientID
    const insertResult = await pool.request()
      .input('fullName', FullName)
      .input('phone', PhoneNumber)
      .input('avatar', Avatar || null)
      .input('gender', Gender || null)
      .input('dob', DateOfBirth || null)
      .input('group', Group || 'Normal')
      .input('status', Status || '1')
      .input('cityId', finalCityID)
      .query(`
        INSERT INTO Patient (Username, Password, FullName, PhoneNumber, Avatar, Gender, DateOfBirth, [Group], Status, CityID)
        OUTPUT INSERTED.PatientID
        VALUES ('temp', 'temp', @fullName, @phone, @avatar, @gender, @dob, @group, @status, @cityId)
      `);
    
    const newPatientID = insertResult.recordset[0].PatientID;

    // Now generate credentials randomly based on full name and phone number
    const phoneDigits = (PhoneNumber || '').replace(/[^0-9]/g, '');
    const phoneSuffix = phoneDigits.length >= 4 ? phoneDigits.slice(-4) : (phoneDigits || '0000');
    
    // 1. Username generation: CapFirst name part + last phone digits + random numbers
    //    Format: Ahmad1527   (starts with capital letter, rest lowercase, then digits)
    let finalUsername = '';
    let isUnique = false;
    let attempts = 0;
    while (!isUnique && attempts < 10) {
      const rawName = (FullName || '').replace(/[^a-zA-Z]/g, '');
      // Take up to 4 letters, capitalise only the first
      const namePart = rawName.length > 0
        ? rawName.charAt(0).toUpperCase() + rawName.slice(1, 4).toLowerCase()
        : 'User';
      const randNum = String(Math.floor(Math.random() * 900) + 100); // 3 random digits
      finalUsername = `${namePart}${phoneSuffix}${randNum}`;

      const existingCheck = await pool.request()
        .input('uname', finalUsername)
        .input('pid', newPatientID)
        .query(`SELECT COUNT(*) AS cnt FROM Patient WHERE Username = @uname AND PatientID != @pid`);

      if (existingCheck.recordset[0].cnt === 0) isUnique = true;
      attempts++;
    }
    // Fallback if all 10 attempts collided
    if (!isUnique) {
      const rawName = (FullName || '').replace(/[^a-zA-Z]/g, '');
      const namePart = rawName.length > 0
        ? rawName.charAt(0).toUpperCase() + rawName.slice(1, 4).toLowerCase()
        : 'User';
      finalUsername = `${namePart}${phoneSuffix}${newPatientID}`;
    }

    // 2. Password generation with guaranteed complexity:
    //    - Starts with capital letter from name
    //    - Lowercase letters from name
    //    - Digits from phone number
    //    - At least one special symbol
    //    - Additional random uppercase letter
    //    Format example: Ahm@1527X
    const rawName = (FullName || '').replace(/[^a-zA-Z]/g, '');
    const capLetter  = rawName.length > 0 ? rawName.charAt(0).toUpperCase() : 'P';          // e.g. A
    const lowerPart  = rawName.length > 1 ? rawName.slice(1, 3).toLowerCase() : 'at';        // e.g. hm
    const symbols    = '@#$!%*?&';
    const randSymbol = symbols.charAt(Math.floor(Math.random() * symbols.length));            // e.g. @
    const numPart    = phoneSuffix;                                                            // e.g. 1527
    const upperChars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const randUpper  = upperChars.charAt(Math.floor(Math.random() * upperChars.length));      // e.g. X
    const extraDigit = String(Math.floor(Math.random() * 9) + 1);                            // 1-9
    // Combine in order then shuffle the middle section to add randomness
    const plainPassword = `${capLetter}${lowerPart}${randSymbol}${numPart}${randUpper}${extraDigit}`;

    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    await pool.request()
      .input('pid', newPatientID)
      .input('username', finalUsername)
      .input('password', hashedPassword)
      .query(`UPDATE Patient SET Username = @username, Password = @password WHERE PatientID = @pid`);

    getIO()?.emit('patient:created', { PatientID: newPatientID });
    res.status(201).json({
      message: 'Patient created successfully',
      PatientID: newPatientID,
      Username: finalUsername,
      Password: plainPassword   // plaintext — shown once in UI, never stored
    });
  } catch (err) {
    console.error('Error creating patient:', err);
    res.status(500).json({ error: 'Failed to create patient' });
  }
};

const updatePatient = async (req, res) => {
  const { id } = req.params;
  let { Username, Password, FullName, PhoneNumber, Avatar, Gender, DateOfBirth, Group, Status, CityID, CityName } = req.body;
  
  try {
    const profileErrors = validatePatientProfile(req.body);
    if (profileErrors.length > 0) {
      return res.status(400).json({
        error: 'Validation error',
        errorsEn: profileErrors.map(e => e.en),
        errorsAr: profileErrors.map(e => e.ar),
        messageEn: profileErrors.map(e => e.en).join(' '),
        messageAr: profileErrors.map(e => e.ar).join(' ')
      });
    }

    const pool = await poolPromise;
    
    let finalCityID = null;
    if (CityID !== undefined && CityID !== null && CityID !== '') {
      finalCityID = parseInt(CityID, 10);
      if (isNaN(finalCityID)) finalCityID = null;
    }

    // Auto-create City if CityName is provided but no CityID
    if (!finalCityID && CityName && CityName.trim() !== '') {
      const cityRes = await pool.request()
        .input('name', CityName.trim())
        .query(`
          IF NOT EXISTS (SELECT 1 FROM City WHERE Name = @name)
          BEGIN
            INSERT INTO City (Name) OUTPUT INSERTED.CityID VALUES (@name)
          END
          ELSE
          BEGIN
            SELECT CityID FROM City WHERE Name = @name
          END
        `);
      if (cityRes.recordset && cityRes.recordset.length > 0) {
        finalCityID = cityRes.recordset[0].CityID;
      }
    }

    // Retrieve existing username to avoid validation conflicts for unchanged legacy usernames
    const existingRes = await pool.request()
      .input('existingId', id)
      .query('SELECT Username FROM Patient WHERE PatientID = @existingId');
    const existingUsername = existingRes.recordset && existingRes.recordset.length > 0 ? existingRes.recordset[0].Username : null;

    // Reject if new username already belongs to another patient
    if (Username !== existingUsername) {
      const dupCheck = await pool.request()
        .input('uname', Username)
        .input('id', id)
        .query(`SELECT COUNT(*) AS cnt FROM Patient WHERE LOWER(LTRIM(RTRIM(Username))) = LOWER(@uname) AND PatientID != @id`);
      if (dupCheck.recordset[0].cnt > 0) {
        return res.status(409).json({ error: 'Username already taken', errorEn: 'Username already taken', errorAr: 'اسم المستخدم مستخدم بالفعل' });
      }
    }

    // Reject if another patient with same FullName + PhoneNumber already exists
    const _normPhone2 = (PhoneNumber || '').replace(/[\s\-\+]/g, '');
    const _dupCheck2 = await pool.request()
      .input('fn', (FullName || '').trim())
      .input('ph', _normPhone2)
      .input('selfId', id)
      .query(`SELECT COUNT(*) AS cnt FROM Patient WHERE LOWER(LTRIM(RTRIM(FullName))) = LOWER(@fn) AND REPLACE(REPLACE(REPLACE(PhoneNumber, ' ', ''), '-', ''), '+', '') = @ph AND PatientID != @selfId`);
    if (_dupCheck2.recordset[0].cnt > 0) {
      return res.status(409).json({ error: 'Duplicate patient', errorEn: 'Patient already exists with same name and phone.', errorAr: 'مريض بنفس الاسم ورقم الهاتف موجود بالفعل.' });
    }

    // Validate credentials before writing to DB (bypass username checks if unchanged)
    const credErrors = validateCredentials(
      Username === existingUsername ? null : Username,
      Password && Password.trim() !== '' ? Password : null
    );
    if (credErrors.length > 0) {
      return res.status(400).json({
        error: 'Invalid credentials',
        errorsEn: credErrors.map(e => e.en),
        errorsAr: credErrors.map(e => e.ar),
        // Combined bilingual message for easy display
        messageEn: credErrors.map(e => e.en).join(' '),
        messageAr: credErrors.map(e => e.ar).join(' ')
      });
    }

    let query = `
      UPDATE Patient 
      SET Username = @username, FullName = @fullName, PhoneNumber = @phone, 
          Avatar = @avatar, Gender = @gender, DateOfBirth = @dob, 
          [Group] = @group, Status = @status, CityID = @cityId
    `;

    const request = pool.request()
      .input('id', id)
      .input('username', Username)
      .input('fullName', FullName)
      .input('phone', PhoneNumber)
      .input('avatar', Avatar || null)
      .input('gender', Gender || null)
      .input('dob', DateOfBirth || null)
      .input('group', Group || 'Normal')
      .input('status', Status || '1')
      .input('cityId', finalCityID);

    if (Password && Password.trim() !== '') {
      const hashedPassword = await bcrypt.hash(Password, 10);
      query += `, Password = @password`;
      request.input('password', hashedPassword);
    }

    query += ` WHERE PatientID = @id`;

    await request.query(query);
    getIO()?.emit('patient:updated', { PatientID: Number(id) });
    res.json({ message: 'Patient updated successfully' });
  } catch (err) {
    console.error('Error updating patient:', err);
    res.status(500).json({ error: 'Failed to update patient' });
  }
};

const checkUsernameAvailable = async (req, res) => {
  const { username, excludeId } = req.query;
  if (!username || username.trim() === '') return res.status(400).json({ error: 'username required' });
  try {
    const pool = await poolPromise;
    const request = pool.request().input('uname', username.trim());
    let query = `SELECT COUNT(*) AS cnt FROM Patient WHERE LOWER(LTRIM(RTRIM(Username))) = LOWER(@uname)`;
    if (excludeId) {
      request.input('excludeId', parseInt(excludeId, 10));
      query += ` AND PatientID != @excludeId`;
    }
    const result = await request.query(query);
    res.json({ available: result.recordset[0].cnt === 0 });
  } catch (err) {
    console.error('Error checking username:', err);
    res.status(500).json({ error: 'Failed to check username' });
  }
};

const deletePatient = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('id', id)
      .query('UPDATE Patient SET Status = \'0\' WHERE PatientID = @id'); // Soft delete/Archive
    getIO()?.emit('patient:deleted', { PatientID: Number(id) });
    res.json({ message: 'Patient archived successfully' });
  } catch (err) {
    console.error('Error archiving patient:', err);
    res.status(500).json({ error: 'Failed to archive patient' });
  }
};

const getCities = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT CityID, Name FROM City ORDER BY Name ASC');
    res.json(result.recordset);
  } catch (err) {
    console.error('Error fetching cities:', err);
    res.status(500).json({ error: 'Failed to fetch cities' });
  }
};

const createCity = async (req, res) => {
  const { Name } = req.body;
  if (!Name || Name.trim() === '') return res.status(400).json({ error: 'City name required' });
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('name', Name.trim())
      .query(`
        IF NOT EXISTS (SELECT 1 FROM City WHERE Name = @name)
        BEGIN
          INSERT INTO City (Name) OUTPUT INSERTED.CityID, INSERTED.Name VALUES (@name)
        END
        ELSE
        BEGIN
          SELECT CityID, Name FROM City WHERE Name = @name
        END
      `);
    res.status(201).json(result.recordset[0]);
  } catch (err) {
    console.error('Error creating city:', err);
    res.status(500).json({ error: 'Failed to create city' });
  }
};

module.exports = {
  getPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient,
  getCities,
  createCity,
  checkUsernameAvailable
};
