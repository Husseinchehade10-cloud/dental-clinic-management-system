const bcrypt = require('bcrypt');
const { poolPromise } = require('../config/db');

// Get Doctor Profile
const getProfile = async (req, res) => {
  try {
    const pool = await poolPromise;
    const doctorResult = await pool.request()
      .query(`SELECT DoctorID, FullName, Email, PhoneNumber, Address, LicenseNumber, Avatar FROM Doctor WHERE DoctorID = 1`);

    if (doctorResult.recordset.length === 0) {
      // Seed a blank row so the profile page can render and save without errors
      await pool.request().query(`
        SET IDENTITY_INSERT Doctor ON;
        INSERT INTO Doctor (DoctorID, FullName, Email, PhoneNumber, Address, LicenseNumber, Avatar, Password)
        VALUES (1, '', '', '', '', '', '', '');
        SET IDENTITY_INSERT Doctor OFF;
      `);
      return res.status(200).json({
        DoctorID: 1, FullName: '', Email: '', PhoneNumber: '',
        Address: '', LicenseNumber: '', Avatar: '', Specialties: [], Specialty: '',
      });
    }

    const doctor = doctorResult.recordset[0];

    // Get doctor specialties with DateOfGrad and University
    const specResult = await pool.request()
      .query(`SELECT Name, DateOfGrad, University FROM Speciality WHERE DoctorID = 1`);

    doctor.Specialties = specResult.recordset.map(s => {
      let gradStr = '';
      if (s.DateOfGrad) {
        if (s.DateOfGrad instanceof Date) {
          gradStr = s.DateOfGrad.toISOString().split('T')[0];
        } else {
          gradStr = String(s.DateOfGrad).split('T')[0];
        }
      }
      return {
        Name: s.Name || '',
        DateOfGrad: gradStr,
        University: s.University || '',
      };
    });

    doctor.Specialty = doctor.Specialties.length > 0 ? doctor.Specialties[0].Name : '';

    return res.status(200).json(doctor);
  } catch (error) {
    console.error('Error fetching doctor profile:', error);
    return res.status(500).json({ message: 'Internal server error fetching profile', error: error.message });
  }
};

// Update Doctor Profile
const updateProfile = async (req, res) => {
  const { FullName, PhoneNumber, Address, Email, LicenseNumber, Specialty, Specialties, Avatar } = req.body;

  try {
    const pool = await poolPromise;
    
    // Upsert Doctor row — creates it if the table was empty
    await pool.request()
      .input('name', FullName || '')
      .input('phone', PhoneNumber || '')
      .input('address', Address || '')
      .input('email', Email || '')
      .input('license', LicenseNumber || '')
      .input('avatar', Avatar || '')
      .query(`
        IF EXISTS (SELECT 1 FROM Doctor WHERE DoctorID = 1)
          UPDATE Doctor
          SET FullName = @name, PhoneNumber = @phone, Address = @address,
              Email = @email, LicenseNumber = @license, Avatar = @avatar
          WHERE DoctorID = 1
        ELSE BEGIN
          SET IDENTITY_INSERT Doctor ON;
          INSERT INTO Doctor (DoctorID, FullName, PhoneNumber, Address, Email, LicenseNumber, Avatar, Password)
          VALUES (1, @name, @phone, @address, @email, @license, @avatar, '');
          SET IDENTITY_INSERT Doctor OFF;
        END
      `);

    // Update Speciality table for DoctorID 1
    let specsToSave = null;
    if (Specialties && Array.isArray(Specialties)) {
      specsToSave = Specialties;
    } else if (Specialty) {
      specsToSave = [{ Name: Specialty, DateOfGrad: '', University: '' }];
    }

    if (specsToSave !== null) {
      // Deduplicate incoming list by name (case-insensitive)
      const seen = new Set();
      specsToSave = specsToSave.filter(s => {
        const key = (typeof s === 'string' ? s : s.Name || '').trim().toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      const incomingNames = specsToSave.map(s =>
        (typeof s === 'string' ? s : s.Name || '').trim().toLowerCase()
      ).filter(Boolean);

      // Fetch current specialties for DoctorID=1
      const currentRows = await pool.request()
        .query(`SELECT SpecialityID, Name FROM Speciality WHERE DoctorID = 1`);

      // Delete only rows that are NOT in the incoming list AND have no Post references
      for (const row of currentRows.recordset) {
        const rowKey = (row.Name || '').trim().toLowerCase();
        if (!incomingNames.includes(rowKey)) {
          const refCheck = await pool.request()
            .input('sid', row.SpecialityID)
            .query(`SELECT TOP 1 PostID FROM Post WHERE SpecialityID = @sid`);
          if (refCheck.recordset.length === 0) {
            await pool.request()
              .input('sid', row.SpecialityID)
              .query(`DELETE FROM Speciality WHERE SpecialityID = @sid`);
          }
          // If referenced by Post, leave it in place
        }
      }

      // Build set of names already in DB for DoctorID=1 (after deletions)
      const existingRows = await pool.request()
        .query(`SELECT Name FROM Speciality WHERE DoctorID = 1`);
      const existingNames = new Set(
        existingRows.recordset.map(r => (r.Name || '').trim().toLowerCase())
      );

      // Insert new specialties and update metadata for existing ones
      for (const specObj of specsToSave) {
        const name = (typeof specObj === 'string' ? specObj : specObj.Name || '').trim();
        if (!name) continue;
        const nameKey = name.toLowerCase();

        const gradDateRaw = typeof specObj === 'string' ? '' : (specObj.DateOfGrad || '');
        const university = (typeof specObj === 'string' ? '' : (specObj.University || '')).trim() || null;
        const finalGradDate = gradDateRaw && gradDateRaw.trim() ? gradDateRaw.trim() : null;

        if (existingNames.has(nameKey)) {
          // Update DateOfGrad and University for existing row
          await pool.request()
            .input('grad', finalGradDate)
            .input('uni', university)
            .input('name', name)
            .query(`UPDATE Speciality SET DateOfGrad = @grad, University = @uni WHERE DoctorID = 1 AND Name = @name`);
        } else {
          await pool.request()
            .input('spec', name)
            .input('grad', finalGradDate)
            .input('uni', university)
            .query(`INSERT INTO Speciality (Name, DoctorID, DateOfGrad, University) VALUES (@spec, 1, @grad, @uni)`);
        }
      }
    }

    return res.status(200).json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Error updating doctor profile (SQL/Backend Error):', error);
    return res.status(500).json({ message: 'Internal server error updating profile', error: error.message, stack: error.stack });
  }
};

// Update Doctor Password
const updatePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current password and new password are required' });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .query(`SELECT Password FROM Doctor WHERE DoctorID = 1`);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    const doctor = result.recordset[0];

    // Only verify current password when one has actually been set (valid bcrypt hash).
    // If Password is empty/null or not a bcrypt hash (seed default ''), allow first-time set.
    const isPasswordSet = doctor.Password && doctor.Password.length >= 60 && doctor.Password.startsWith('$2');
    if (isPasswordSet) {
      const isMatch = await bcrypt.compare(currentPassword, doctor.Password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Incorrect current password', messageFr: 'Mot de passe actuel incorrect' });
      }
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await pool.request()
      .input('hashed', hashedPassword)
      .query(`UPDATE Doctor SET Password = @hashed WHERE DoctorID = 1`);

    return res.status(200).json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Error updating password:', error);
    return res.status(500).json({ message: 'Internal server error updating password' });
  }
};

// Get All Distinct Specialties
const getSpecialties = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .query(`SELECT DISTINCT Name FROM Speciality WHERE Name IS NOT NULL AND Name != ''`);
    
    return res.status(200).json(result.recordset.map(s => s.Name));
  } catch (error) {
    console.error('Error fetching specialties:', error);
    return res.status(500).json({ message: 'Internal server error fetching specialties' });
  }
};

// Get Full Specialties List (ID & Name)
const getSpecialtiesList = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .query(`SELECT SpecialityID, Name FROM Speciality WHERE Name IS NOT NULL AND Name != ''`);
    
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching full specialties list:', error);
    return res.status(500).json({ message: 'Internal server error fetching specialties list' });
  }
};

// Add New Specialty
const addSpecialty = async (req, res) => {
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ message: 'Specialty name is required' });
  }

  try {
    const pool = await poolPromise;
    const check = await pool.request()
      .input('name', name)
      .query(`SELECT SpecialityID FROM Speciality WHERE Name = @name`);

    if (check.recordset.length > 0) {
      return res.status(409).json({
        error: 'Duplicate specialty',
        message: 'A specialty with this name already exists.',
        messageFr: 'Une spécialité avec ce nom existe déjà.'
      });
    }

    await pool.request()
      .input('name', name)
      .query(`INSERT INTO Speciality (Name) VALUES (@name)`);

    return res.status(201).json({ message: 'Specialty added successfully', name });
  } catch (error) {
    console.error('Error adding specialty:', error);
    return res.status(500).json({ message: 'Internal server error adding specialty' });
  }
};

// Upload Avatar (Pure storage handler, no DB mutation)
const uploadAvatar = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  const host = req.get('host') || 'localhost:3001';
  const protocol = req.protocol || 'http';
  const avatarUrl = `${protocol}://${host}/uploads/avatars/${req.file.filename}`;

  return res.status(200).json({ message: 'Avatar uploaded successfully', avatarUrl });
};

const getDashboardStats = async (req, res) => {
  try {
    const pool = await poolPromise;
    const statsResult = await pool.request().query(`
      SELECT
        (SELECT COUNT(*) FROM Patient) AS totalPatients,
        (SELECT COUNT(*) FROM Patient WHERE Status = '1') AS activePatients,
        (SELECT COUNT(*) FROM Patient WHERE Status = '0') AS archivedPatients,
        (SELECT COUNT(*) FROM Book WHERE CAST([Date] AS DATE) = CAST(GETDATE() AS DATE)) AS appointmentsToday,
        (SELECT COUNT(*) FROM Services) AS totalServices
    `);

    const recentResult = await pool.request().query(`
      SELECT TOP 5
        b.BookID, b.Date, b.StartTime, b.Status,
        p.FullName AS PatientName,
        c.Note AS CauseNote
      FROM Book b
      LEFT JOIN Patient p ON b.PatientID = p.PatientID
      LEFT JOIN Cause c ON b.CauseID = c.CauseID
      ORDER BY b.CreatedAt DESC
    `);

    const todayResult = await pool.request().query(`
      SELECT
        b.BookID, b.PatientID, b.Date, b.StartTime, b.EndTime, b.Status,
        p.FullName AS PatientName,
        c.Note AS CauseNote
      FROM Book b
      LEFT JOIN Patient p ON b.PatientID = p.PatientID
      LEFT JOIN Cause c ON b.CauseID = c.CauseID
      WHERE CAST(b.Date AS DATE) = CAST(GETDATE() AS DATE)
        AND b.StartTime > CAST(GETDATE() AS TIME)
      ORDER BY b.StartTime ASC
    `);

    return res.status(200).json({
      ...statsResult.recordset[0],
      recentBookings: recentResult.recordset,
      todayBookings:  todayResult.recordset,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch stats', error: err.message });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  updatePassword,
  getSpecialties,
  getSpecialtiesList,
  addSpecialty,
  uploadAvatar,
  getDashboardStats,
};
