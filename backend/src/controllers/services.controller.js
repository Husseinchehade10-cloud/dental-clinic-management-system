const { poolPromise } = require('../config/db');
const { getIO } = require('../config/socket');

// --- SERVICE CATEGORIES CRUD ---
const getServiceCategories = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT CategoryID, Name, IconPath 
      FROM Category 
      ORDER BY Name ASC
    `);
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching categories:', error);
    return res.status(500).json({ message: 'Error fetching service categories', error: error.message });
  }
};

const createServiceCategory = async (req, res) => {
  const { Name, IconPath } = req.body;
  if (!Name || !Name.trim()) {
    return res.status(400).json({ message: 'Category Name is required' });
  }
  try {
    const pool = await poolPromise;
    const dup = await pool.request()
      .input('name', Name.trim())
      .query('SELECT COUNT(*) AS cnt FROM Category WHERE Name = @name');
    if (dup.recordset[0].cnt > 0) {
      return res.status(409).json({
        error: 'Duplicate category',
        message: 'A category with this name already exists.',
        messageFr: 'Une catégorie avec ce nom existe déjà.'
      });
    }
    const result = await pool.request()
      .input('name', Name.trim())
      .input('iconPath', IconPath ? IconPath.trim() : null)
      .query(`
        INSERT INTO Category (Name, IconPath)
        OUTPUT INSERTED.CategoryID, INSERTED.Name, INSERTED.IconPath
        VALUES (@name, @iconPath)
      `);
    getIO()?.emit('services:changed', {});
    return res.status(201).json(result.recordset[0]);
  } catch (error) {
    console.error('Error creating category:', error);
    return res.status(500).json({ message: 'Error creating category', error: error.message });
  }
};

const updateCategory = async (req, res) => {
  const { id } = req.params;
  const { Name, IconPath } = req.body;
  if (!Name || !Name.trim()) {
    return res.status(400).json({ message: 'Category Name is required' });
  }
  try {
    const pool = await poolPromise;
    const dup = await pool.request()
      .input('name', Name.trim())
      .input('id', id)
      .query('SELECT COUNT(*) AS cnt FROM Category WHERE Name = @name AND CategoryID != @id');
    if (dup.recordset[0].cnt > 0) {
      return res.status(409).json({
        error: 'Duplicate category',
        message: 'A category with this name already exists.',
        messageFr: 'Une catégorie avec ce nom existe déjà.'
      });
    }
    await pool.request()
      .input('id', id)
      .input('name', Name.trim())
      .input('iconPath', IconPath !== undefined ? IconPath : null)
      .query('UPDATE Category SET Name = @name, IconPath = @iconPath WHERE CategoryID = @id');
    getIO()?.emit('services:changed', {});
    return res.status(200).json({ message: 'Category updated successfully' });
  } catch (error) {
    console.error('Error updating category:', error);
    return res.status(500).json({ message: 'Error updating category', error: error.message });
  }
};

const deleteServiceCategory = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    
    // Check if services belong to category
    const servicesCheck = await pool.request()
      .input('id', id)
      .query('SELECT COUNT(*) as count FROM Services WHERE CategoryID = @id');
    
    if (servicesCheck.recordset[0].count > 0) {
      return res.status(400).json({ message: 'Cannot delete category containing active services' });
    }

    await pool.request()
      .input('id', id)
      .query('DELETE FROM Category WHERE CategoryID = @id');
      
    getIO()?.emit('services:changed', {});
    return res.status(200).json({ message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Error deleting category:', error);
    return res.status(500).json({ message: 'Error deleting category', error: error.message });
  }
};


// --- SERVICES CRUD ---
const getServices = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT 
        s.ServicesID,
        s.Code,
        s.Name,
        s.Description,
        s.Icon,
        s.IconPath,
        s.Price,
        s.CategoryID,
        c.Name AS CategoryName,
        c.IconPath AS CategoryIconPath
      FROM Services s
      LEFT JOIN Category c ON s.CategoryID = c.CategoryID
      ORDER BY s.Name ASC
    `);
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching services:', error);
    return res.status(500).json({ message: 'Error fetching services', error: error.message });
  }
};

const createService = async (req, res) => {
  const { Name, Code, Price, Icon, IconPath, CategoryID } = req.body;
  if (!Name || !Name.trim() || !CategoryID) {
    return res.status(400).json({ message: 'Name and CategoryID are required fields' });
  }
  try {
    const pool = await poolPromise;
    const dup = await pool.request()
      .input('name', Name.trim())
      .query('SELECT COUNT(*) AS cnt FROM Services WHERE Name = @name');
    if (dup.recordset[0].cnt > 0) {
      return res.status(409).json({
        error: 'Duplicate service',
        message: 'A service with this name already exists.',
        messageFr: 'Un service avec ce nom existe déjà.'
      });
    }
    const result = await pool.request()
      .input('name', Name.trim())
      .input('code', Code ? Code.trim() : null)
      .input('price', Price ? Number(Price) : 0.0)
      .input('icon', Icon ? Icon.trim() : 'Stethoscope')
      .input('iconPath', IconPath ? IconPath.trim() : null)
      .input('categoryId', CategoryID)
      .query(`
        INSERT INTO Services (Name, Code, Price, Icon, IconPath, CategoryID)
        OUTPUT INSERTED.ServicesID
        VALUES (@name, @code, @price, @icon, @iconPath, @categoryId)
      `);
    getIO()?.emit('services:changed', {});
    return res.status(201).json({ message: 'Service created successfully', ServicesID: result.recordset[0].ServicesID });
  } catch (error) {
    console.error('Error creating service:', error);
    return res.status(500).json({ message: 'Error creating service', error: error.message });
  }
};

const updateService = async (req, res) => {
  const { id } = req.params;
  const { Name, Code, Price, Icon, IconPath, CategoryID } = req.body;
  if (!Name || !Name.trim() || !CategoryID) {
    return res.status(400).json({ message: 'Name and CategoryID are required fields' });
  }
  try {
    const pool = await poolPromise;
    const dup = await pool.request()
      .input('name', Name.trim())
      .input('id', id)
      .query('SELECT COUNT(*) AS cnt FROM Services WHERE Name = @name AND ServicesID != @id');
    if (dup.recordset[0].cnt > 0) {
      return res.status(409).json({
        error: 'Duplicate service',
        message: 'A service with this name already exists.',
        messageFr: 'Un service avec ce nom existe déjà.'
      });
    }
    await pool.request()
      .input('id', id)
      .input('name', Name.trim())
      .input('code', Code ? Code.trim() : null)
      .input('price', Price ? Number(Price) : 0.0)
      .input('icon', Icon ? Icon.trim() : 'Stethoscope')
      .input('iconPath', IconPath ? IconPath.trim() : null)
      .input('categoryId', CategoryID)
      .query(`
        UPDATE Services
        SET Name = @name, Code = @code, Price = @price, Icon = @icon, IconPath = @iconPath, CategoryID = @categoryId
        WHERE ServicesID = @id
      `);
    getIO()?.emit('services:changed', {});
    return res.status(200).json({ message: 'Service updated successfully' });
  } catch (error) {
    console.error('Error updating service:', error);
    return res.status(500).json({ message: 'Error updating service', error: error.message });
  }
};

const deleteService = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    
    // Check if diagnosis/appointment logs are linked
    const linkedCheck = await pool.request()
      .input('id', id)
      .query('SELECT COUNT(*) as count FROM Diagnosis WHERE ServicesID = @id');
      
    if (linkedCheck.recordset[0].count > 0) {
      return res.status(400).json({ message: 'Cannot delete service linked to patient diagnoses records' });
    }

    await pool.request()
      .input('id', id)
      .query('DELETE FROM Services WHERE ServicesID = @id');
      
    getIO()?.emit('services:changed', {});
    return res.status(200).json({ message: 'Service deleted successfully' });
  } catch (error) {
    console.error('Error deleting service:', error);
    return res.status(500).json({ message: 'Error deleting service', error: error.message });
  }
};


// --- DIAGNOSES CRUD ---
const getDiagnoses = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT Status_Of_DiagnosisID AS DiagnosisID, Code, Name, Description, Icon, IconPath 
      FROM Status_Of_Diagnosis 
      ORDER BY Name ASC
    `);
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching diagnoses catalog:', error);
    return res.status(500).json({ message: 'Error fetching diagnoses catalog', error: error.message });
  }
};

const createDiagnosis = async (req, res) => {
  const { Name, Code, Description, Icon, IconPath } = req.body;
  if (!Name || !Name.trim()) {
    return res.status(400).json({ message: 'Diagnosis Name is required' });
  }
  try {
    const pool = await poolPromise;
    const dup = await pool.request()
      .input('name', Name.trim())
      .query('SELECT COUNT(*) AS cnt FROM Status_Of_Diagnosis WHERE Name = @name');
    if (dup.recordset[0].cnt > 0) {
      return res.status(409).json({
        error: 'Duplicate diagnosis',
        message: 'A diagnosis with this name already exists.',
        messageFr: 'Un diagnostic avec ce nom existe déjà.'
      });
    }
    const result = await pool.request()
      .input('name', Name.trim())
      .input('code', Code ? Code.trim() : null)
      .input('description', Description ? Description.trim() : null)
      .input('icon', Icon ? Icon.trim() : 'HeartPulse')
      .input('iconPath', IconPath ? IconPath.trim() : null)
      .query(`
        INSERT INTO Status_Of_Diagnosis (Name, Code, Description, Icon, IconPath)
        OUTPUT INSERTED.Status_Of_DiagnosisID AS DiagnosisID
        VALUES (@name, @code, @description, @icon, @iconPath)
      `);
    getIO()?.emit('services:changed', {});
    return res.status(201).json({ message: 'Diagnosis created successfully', DiagnosisID: result.recordset[0].DiagnosisID });
  } catch (error) {
    console.error('Error creating diagnosis:', error);
    return res.status(500).json({ message: 'Error creating diagnosis', error: error.message });
  }
};

const updateDiagnosis = async (req, res) => {
  const { id } = req.params;
  const { Name, Code, Description, Icon, IconPath } = req.body;
  if (!Name || !Name.trim()) {
    return res.status(400).json({ message: 'Diagnosis Name is required' });
  }
  try {
    const pool = await poolPromise;
    const dup = await pool.request()
      .input('name', Name.trim())
      .input('id', id)
      .query('SELECT COUNT(*) AS cnt FROM Status_Of_Diagnosis WHERE Name = @name AND Status_Of_DiagnosisID != @id');
    if (dup.recordset[0].cnt > 0) {
      return res.status(409).json({
        error: 'Duplicate diagnosis',
        message: 'A diagnosis with this name already exists.',
        messageFr: 'Un diagnostic avec ce nom existe déjà.'
      });
    }
    await pool.request()
      .input('id', id)
      .input('name', Name.trim())
      .input('code', Code ? Code.trim() : null)
      .input('description', Description ? Description.trim() : null)
      .input('icon', Icon ? Icon.trim() : 'HeartPulse')
      .input('iconPath', IconPath ? IconPath.trim() : null)
      .query(`
        UPDATE Status_Of_Diagnosis
        SET Name = @name, Code = @code, Description = @description, Icon = @icon, IconPath = @iconPath
        WHERE Status_Of_DiagnosisID = @id
      `);
    getIO()?.emit('services:changed', {});
    return res.status(200).json({ message: 'Diagnosis updated successfully' });
  } catch (error) {
    console.error('Error updating diagnosis:', error);
    return res.status(500).json({ message: 'Error updating diagnosis', error: error.message });
  }
};

const deleteDiagnosis = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('id', id)
      .query('DELETE FROM Status_Of_Diagnosis WHERE Status_Of_DiagnosisID = @id');
    getIO()?.emit('services:changed', {});
    return res.status(200).json({ message: 'Diagnosis deleted successfully' });
  } catch (error) {
    console.error('Error deleting diagnosis:', error);
    return res.status(500).json({ message: 'Error deleting diagnosis', error: error.message });
  }
};

// --- ICON UPLOAD & LIBRARY HANDLERS ---
const getCustomIconsLibrary = async (req, res) => {
  const { type } = req.query; // 'Service', 'Diagnosis', 'Category'
  if (!type) {
    return res.status(400).json({ message: 'IconType query parameter (type) is required' });
  }
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('type', type)
      .query(`
        SELECT IconID, Name, IconPath, IconType 
        FROM Custom_Icons 
        WHERE IconType = @type
        ORDER BY Name ASC
      `);
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching icons library:', error);
    return res.status(500).json({ message: 'Error fetching custom icons library', error: error.message });
  }
};

const uploadServiceIconFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    const iconPath = `/uploads/icons/services/${req.file.filename}`;
    const pool = await poolPromise;
    
    // Auto insert into Custom_Icons library
    await pool.request()
      .input('name', req.file.originalname.split('.')[0] || 'Uploaded Service Icon')
      .input('path', iconPath)
      .input('type', 'Service')
      .query(`
        INSERT INTO Custom_Icons (Name, IconPath, IconType)
        VALUES (@name, @path, @type)
      `);

    return res.status(200).json({ iconPath });
  } catch (error) {
    console.error('Failed to save service icon:', error);
    return res.status(500).json({ message: 'Failed to upload icon', error: error.message });
  }
};

const uploadDiagIconFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    const iconPath = `/uploads/icons/diagnoses/${req.file.filename}`;
    const pool = await poolPromise;

    // Auto insert into Custom_Icons library
    await pool.request()
      .input('name', req.file.originalname.split('.')[0] || 'Uploaded Diagnosis Icon')
      .input('path', iconPath)
      .input('type', 'Diagnosis')
      .query(`
        INSERT INTO Custom_Icons (Name, IconPath, IconType)
        VALUES (@name, @path, @type)
      `);

    return res.status(200).json({ iconPath });
  } catch (error) {
    console.error('Failed to save diagnosis icon:', error);
    return res.status(500).json({ message: 'Failed to upload icon', error: error.message });
  }
};

const uploadCategoryIconFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    const iconPath = `/uploads/icons/categories/${req.file.filename}`;
    const pool = await poolPromise;

    // Auto insert into Custom_Icons library as Category type
    await pool.request()
      .input('name', req.file.originalname.split('.')[0] || 'Uploaded Category Icon')
      .input('path', iconPath)
      .input('type', 'Category')
      .query(`
        INSERT INTO Custom_Icons (Name, IconPath, IconType)
        VALUES (@name, @path, @type)
      `);

    return res.status(200).json({ iconPath });
  } catch (error) {
    console.error('Failed to save category icon:', error);
    return res.status(500).json({ message: 'Failed to upload category icon', error: error.message });
  }
};

module.exports = {
  getServiceCategories,
  createServiceCategory,
  updateCategory,
  deleteServiceCategory,
  getServices,
  createService,
  updateService,
  deleteService,
  getDiagnoses,
  createDiagnosis,
  updateDiagnosis,
  deleteDiagnosis,
  getCustomIconsLibrary,
  uploadServiceIconFile,
  uploadDiagIconFile,
  uploadCategoryIconFile
};
