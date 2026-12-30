const { poolPromise } = require('../config/db');

/**
 * Social_Media table structure:
 *   Social_MediaID (PK), Name (VARCHAR), Link (VARCHAR)
 *
 * Each social platform / contact is its own row:
 *   Name = 'WhatsApp'        Link = 'https://...' or phone number
 *   Name = 'Facebook'        Link = 'https://...'
 *   Name = 'Instagram'       Link = 'https://...'
 *   Name = 'TikTok'          Link = 'https://...'
 *   Name = 'Business Number' Link = 'phone number'
 *   Name = 'Clinic Number'   Link = 'phone number'
 *   Name = 'Location'        Link = 'maps URL or text'
 */

const getSocialLinks = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT Name, Link FROM Social_Media');
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching social links:', error);
    return res.status(500).json({ message: 'Internal server error fetching social links' });
  }
};

const updateSocialLinks = async (req, res) => {
  // Expect body: { facebook, instagram, tiktok, businessNumber, clinicNumber, location }
  const {
    facebook = '',
    instagram = '',
    tiktok = '',
    businessNumber = '',
    clinicNumber = '',
    location = '',
  } = req.body;

  const rows = [
    { name: 'Facebook',        link: facebook },
    { name: 'Instagram',       link: instagram },
    { name: 'TikTok',          link: tiktok },
    { name: 'Business Number', link: businessNumber },
    { name: 'Clinic Number',   link: clinicNumber },
    { name: 'Location',        link: location },
  ];

  try {
    const pool = await poolPromise;

    for (const row of rows) {
      const check = await pool
        .request()
        .input('name', row.name)
        .query(`SELECT Social_MediaID FROM Social_Media WHERE Name = @name`);

      if (check.recordset.length > 0) {
        await pool
          .request()
          .input('name', row.name)
          .input('link', row.link)
          .query(`UPDATE Social_Media SET Link = @link WHERE Name = @name`);
      } else {
        await pool
          .request()
          .input('name', row.name)
          .input('link', row.link)
          .query(`INSERT INTO Social_Media (Name, Link) VALUES (@name, @link)`);
      }
    }

    return res.status(200).json({ message: 'Social links updated successfully' });
  } catch (error) {
    console.error('Error updating social links:', error);
    return res.status(500).json({ message: 'Internal server error updating social links' });
  }
};

const getRoleBackgrounds = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM Role_Backgrounds');
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching role backgrounds:', error);
    return res.status(500).json({ message: 'Internal server error fetching role backgrounds' });
  }
};

const getRoleBackgroundByRole = async (req, res) => {
  const { role } = req.params;
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input('role', role)
      .query('SELECT * FROM Role_Backgrounds WHERE RoleName = @role');

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: `Background for role ${role} not found` });
    }
    return res.status(200).json(result.recordset[0]);
  } catch (error) {
    console.error(`Error fetching role background for ${req.params.role}:`, error);
    return res.status(500).json({ message: 'Internal server error fetching role background' });
  }
};

const updateRoleBackground = async (req, res) => {
  const { role } = req.params;
  const { imagePath } = req.body;

  if (!imagePath) {
    return res.status(400).json({ message: 'Image path is required' });
  }

  try {
    const pool = await poolPromise;
    const check = await pool
      .request()
      .input('role', role)
      .query(`SELECT RoleID FROM Role_Backgrounds WHERE RoleName = @role`);

    if (check.recordset.length > 0) {
      await pool
        .request()
        .input('role', role)
        .input('path', imagePath)
        .query(`UPDATE Role_Backgrounds SET ImagePath = @path WHERE RoleName = @role`);
    } else {
      await pool
        .request()
        .input('role', role)
        .input('path', imagePath)
        .query(`INSERT INTO Role_Backgrounds (RoleName, ImagePath) VALUES (@role, @path)`);
    }

    return res
      .status(200)
      .json({ message: `Background for ${role} updated successfully`, imagePath });
  } catch (error) {
    console.error(`Error updating role background for ${req.params.role}:`, error);
    return res.status(500).json({ message: 'Internal server error updating role background' });
  }
};

// Upload Role Background (Pure storage handler, no DB mutation)
const uploadRoleBackground = async (req, res) => {
  const { role } = req.params;

  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  const host = req.get('host') || 'localhost:3001';
  const protocol = req.protocol || 'http';
  const imagePath = `${protocol}://${host}/uploads/backgrounds/${req.file.filename}`;

  return res
    .status(200)
    .json({ message: `Background for ${role} uploaded successfully`, imagePath });
};

module.exports = {
  getSocialLinks,
  updateSocialLinks,
  getRoleBackgrounds,
  getRoleBackgroundByRole,
  updateRoleBackground,
  uploadRoleBackground,
};
