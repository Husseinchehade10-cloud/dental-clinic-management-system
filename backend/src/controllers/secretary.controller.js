const bcrypt = require('bcrypt');
const { poolPromise } = require('../config/db');
const path = require('path');

// GET /secretaries — list all secretaries
const getSecretaries = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .query(`SELECT SecretaryID, FullName, Email, PhoneNumber, Avatar FROM Secretary`);
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching secretaries:', error);
    return res.status(500).json({ message: 'Internal server error fetching secretaries', error: error.message });
  }
};

// POST /secretaries — create a new secretary
const createSecretary = async (req, res) => {
  const { FullName, Email, Password, PhoneNumber, Avatar } = req.body;

  if (!FullName || !Email || !Password) {
    return res.status(400).json({ message: 'FullName, Email, and Password are required' });
  }

  try {
    const pool = await poolPromise;

    // Check if email already exists
    const emailCheck = await pool.request()
      .input('email', Email)
      .query(`SELECT SecretaryID FROM Secretary WHERE Email = @email`);
    if (emailCheck.recordset.length > 0) {
      return res.status(409).json({
        error: 'Duplicate secretary email',
        message: 'A secretary with this email already exists.',
        messageFr: 'Une secrétaire avec cet e-mail existe déjà.'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(Password, 10);

    await pool.request()
      .input('fullName', FullName.trim())
      .input('email', Email.trim())
      .input('password', hashedPassword)
      .input('phone', PhoneNumber ? PhoneNumber.trim() : null)
      .input('avatar', Avatar ? Avatar.trim() : null)
      .query(`
        INSERT INTO Secretary (FullName, Email, Password, PhoneNumber, Avatar)
        VALUES (@fullName, @email, @password, @phone, @avatar)
      `);

    return res.status(201).json({ message: 'Secretary created successfully' });
  } catch (error) {
    console.error('Error creating secretary:', error);
    return res.status(500).json({ message: 'Internal server error creating secretary', error: error.message });
  }
};

// PUT /secretaries/:id — update a secretary
const updateSecretary = async (req, res) => {
  const { id } = req.params;
  const { FullName, Email, Password, PhoneNumber, Avatar } = req.body;

  try {
    const pool = await poolPromise;

    // Check exists
    const check = await pool.request()
      .input('id', id)
      .query(`SELECT SecretaryID FROM Secretary WHERE SecretaryID = @id`);
    if (check.recordset.length === 0) {
      return res.status(404).json({ message: 'Secretary not found' });
    }

    if (Email !== undefined && Email.trim()) {
      const emailCheck = await pool.request()
        .input('email', Email.trim())
        .input('id', id)
        .query(`SELECT SecretaryID FROM Secretary WHERE Email = @email AND SecretaryID != @id`);
      if (emailCheck.recordset.length > 0) {
        return res.status(409).json({
          error: 'Duplicate secretary email',
          message: 'A secretary with this email already exists.',
          messageFr: 'Une secrétaire avec cet e-mail existe déjà.'
        });
      }
    }

    let hashedPassword = null;
    if (Password && Password.trim()) {
      hashedPassword = await bcrypt.hash(Password.trim(), 10);
    }

    // Build dynamic update query
    const request = pool.request().input('id', id);
    const setParts = [];

    if (FullName !== undefined) { request.input('fullName', FullName.trim()); setParts.push('FullName = @fullName'); }
    if (Email !== undefined)    { request.input('email', Email.trim());       setParts.push('Email = @email'); }
    if (hashedPassword)         { request.input('password', hashedPassword);  setParts.push('Password = @password'); }
    if (PhoneNumber !== undefined) { request.input('phone', PhoneNumber ? PhoneNumber.trim() : null); setParts.push('PhoneNumber = @phone'); }
    if (Avatar !== undefined)   { request.input('avatar', Avatar ? Avatar.trim() : null); setParts.push('Avatar = @avatar'); }

    if (setParts.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    await request.query(`UPDATE Secretary SET ${setParts.join(', ')} WHERE SecretaryID = @id`);

    return res.status(200).json({ message: 'Secretary updated successfully' });
  } catch (error) {
    console.error('Error updating secretary:', error);
    return res.status(500).json({ message: 'Internal server error updating secretary', error: error.message });
  }
};

// DELETE /secretaries/:id — delete a secretary
const deleteSecretary = async (req, res) => {
  const { id } = req.params;

  try {
    const pool = await poolPromise;
    const check = await pool.request()
      .input('id', id)
      .query(`SELECT SecretaryID FROM Secretary WHERE SecretaryID = @id`);
    if (check.recordset.length === 0) {
      return res.status(404).json({ message: 'Secretary not found' });
    }

    await pool.request()
      .input('id', id)
      .query(`DELETE FROM Secretary WHERE SecretaryID = @id`);

    return res.status(200).json({ message: 'Secretary deleted successfully' });
  } catch (error) {
    console.error('Error deleting secretary:', error);
    return res.status(500).json({ message: 'Internal server error deleting secretary', error: error.message });
  }
};

// POST /secretaries/avatar/upload — upload secretary avatar
const uploadSecretaryAvatar = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  const host = req.get('host') || 'localhost:3001';
  const protocol = req.protocol || 'http';
  const avatarUrl = `${protocol}://${host}/uploads/secretaries/${req.file.filename}`;

  return res.status(200).json({ message: 'Secretary avatar uploaded successfully', avatarUrl });
};

// GET /secretaries/me — secretary fetches own profile
const getOwnProfile = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', req.user.userId)
      .query('SELECT SecretaryID, FullName, Email, PhoneNumber, Avatar FROM Secretary WHERE SecretaryID = @id');
    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Secretary not found' });
    }
    return res.status(200).json(result.recordset[0]);
  } catch (error) {
    console.error('Error fetching own profile:', error);
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

// PUT /secretaries/me — secretary updates own profile
const updateOwnProfile = async (req, res) => {
  const { FullName, Email, PhoneNumber, Avatar } = req.body;
  try {
    const pool = await poolPromise;

    if (Email !== undefined && Email.trim()) {
      const emailCheck = await pool.request()
        .input('email', Email.trim())
        .input('id', req.user.userId)
        .query('SELECT SecretaryID FROM Secretary WHERE Email = @email AND SecretaryID != @id');
      if (emailCheck.recordset.length > 0) {
        return res.status(409).json({ message: 'A secretary with this email already exists.' });
      }
    }

    const request = pool.request().input('id', req.user.userId);
    const setParts = [];
    if (FullName !== undefined) { request.input('fullName', FullName.trim()); setParts.push('FullName = @fullName'); }
    if (Email !== undefined)    { request.input('email', Email.trim());       setParts.push('Email = @email'); }
    if (PhoneNumber !== undefined) { request.input('phone', PhoneNumber ? PhoneNumber.trim() : null); setParts.push('PhoneNumber = @phone'); }
    if (Avatar !== undefined)   { request.input('avatar', Avatar || null);    setParts.push('Avatar = @avatar'); }

    if (setParts.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    await request.query(`UPDATE Secretary SET ${setParts.join(', ')} WHERE SecretaryID = @id`);
    return res.status(200).json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Error updating own profile:', error);
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

// PUT /secretaries/me/password — secretary changes own password
const changeOwnPassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'currentPassword and newPassword are required' });
  }
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', req.user.userId)
      .query('SELECT Password FROM Secretary WHERE SecretaryID = @id');
    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Secretary not found' });
    }
    const isMatch = await bcrypt.compare(currentPassword, result.recordset[0].Password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Incorrect current password' });
    }
    const hashed = await bcrypt.hash(newPassword, 10);
    await pool.request()
      .input('id', req.user.userId)
      .input('password', hashed)
      .query('UPDATE Secretary SET Password = @password WHERE SecretaryID = @id');
    return res.status(200).json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Error changing own password:', error);
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

module.exports = {
  getSecretaries,
  createSecretary,
  updateSecretary,
  deleteSecretary,
  uploadSecretaryAvatar,
  getOwnProfile,
  updateOwnProfile,
  changeOwnPassword,
};
