const { poolPromise } = require('../config/db');

// GET /expenses - List all expenses with Category and Supplier names
const getExpenses = async (req, res) => {
  const showArchived = req.query.archived === 'true' ? 1 : 0;
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('isArchived', showArchived)
      .query(`
        SELECT 
          e.ExpensesID, 
          e.ItemTitle, 
          e.Note, 
          LEFT(CONVERT(VARCHAR, e.Date, 120), 10) AS Date, 
          e.Value, 
          e.Expenses_CategoryID, 
          e.SupplierID,
          e.IsArchived,
          ec.Name AS CategoryName,
          s.Name AS SupplierName,
          s.PhoneNumber AS SupplierPhoneNumber,
          s.Address AS SupplierAddress
        FROM Expenses e
        LEFT JOIN Expenses_Category ec ON e.Expenses_CategoryID = ec.Expenses_CategoryID
        LEFT JOIN Supplier s ON e.SupplierID = s.SupplierID
        WHERE e.IsArchived = @isArchived
        ORDER BY e.Date DESC, e.ExpensesID DESC
      `);
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching expenses:', error);
    return res.status(500).json({ message: 'Internal server error fetching expenses', error: error.message });
  }
};

// POST /expenses - Create a new expense
const createExpense = async (req, res) => {
  const { ItemTitle, Note, Date, Value, Expenses_CategoryID, SupplierID } = req.body;

  if (!Expenses_CategoryID) {
    return res.status(400).json({ message: 'Expenses_CategoryID is required' });
  }
  if (!SupplierID) {
    return res.status(400).json({ message: 'SupplierID is required' });
  }

  try {
    const pool = await poolPromise;
    if (ItemTitle && ItemTitle.trim()) {
      const dup = await pool.request()
        .input('title', ItemTitle.trim())
        .input('date', Date || new global.Date().toISOString().substring(0, 10))
        .query('SELECT COUNT(*) AS cnt FROM Expenses WHERE ItemTitle = @title AND CAST(Date AS DATE) = CAST(@date AS DATE)');
      if (dup.recordset[0].cnt > 0) {
        return res.status(409).json({
          error: 'Duplicate expense',
          message: 'This expense invoice already exists for this date.',
          messageFr: 'Cette facture de dépense existe déjà pour cette date.'
        });
      }
    }
    await pool.request()
      .input('itemTitle', ItemTitle ? ItemTitle.trim() : null)
      .input('note', Note ? Note.trim() : null)
      .input('date', Date || new global.Date())
      .input('value', Value ? Number(Value) : 0.0)
      .input('categoryId', Expenses_CategoryID)
      .input('supplierId', SupplierID)
      .query(`
        INSERT INTO Expenses (ItemTitle, Note, Date, Value, Expenses_CategoryID, SupplierID)
        VALUES (@itemTitle, @note, @date, @value, @categoryId, @supplierId)
      `);

    return res.status(201).json({ message: 'Expense created successfully' });
  } catch (error) {
    console.error('Error creating expense:', error);
    return res.status(500).json({ message: 'Internal server error creating expense', error: error.message });
  }
};

// PUT /expenses/:id - Update an expense
const updateExpense = async (req, res) => {
  const { id } = req.params;
  const { ItemTitle, Note, Date, Value, Expenses_CategoryID, SupplierID } = req.body;

  try {
    const pool = await poolPromise;
    
    // Check if expense exists
    const check = await pool.request()
      .input('id', id)
      .query(`SELECT ExpensesID FROM Expenses WHERE ExpensesID = @id`);
    
    if (check.recordset.length === 0) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    if (ItemTitle && ItemTitle.trim()) {
      const dup = await pool.request()
        .input('title', ItemTitle.trim())
        .input('date', Date || null)
        .input('id', id)
        .query('SELECT COUNT(*) AS cnt FROM Expenses WHERE ItemTitle = @title AND CAST(Date AS DATE) = CAST(@date AS DATE) AND ExpensesID != @id');
      if (dup.recordset[0].cnt > 0) {
        return res.status(409).json({
          error: 'Duplicate expense',
          message: 'This expense invoice already exists for this date.',
          messageFr: 'Cette facture de dépense existe déjà pour cette date.'
        });
      }
    }

    await pool.request()
      .input('id', id)
      .input('itemTitle', ItemTitle ? ItemTitle.trim() : null)
      .input('note', Note ? Note.trim() : null)
      .input('date', Date || null)
      .input('value', Value ? Number(Value) : 0.0)
      .input('categoryId', Expenses_CategoryID)
      .input('supplierId', SupplierID)
      .query(`
        UPDATE Expenses 
        SET ItemTitle = @itemTitle, Note = @note, Date = @date, Value = @value, Expenses_CategoryID = @categoryId, SupplierID = @supplierId
        WHERE ExpensesID = @id
      `);

    return res.status(200).json({ message: 'Expense updated successfully' });
  } catch (error) {
    console.error('Error updating expense:', error);
    return res.status(500).json({ message: 'Internal server error updating expense', error: error.message });
  }
};

// DELETE /expenses/:id - Delete an expense
const deleteExpense = async (req, res) => {
  const { id } = req.params;

  try {
    const pool = await poolPromise;
    const check = await pool.request()
      .input('id', id)
      .query(`SELECT ExpensesID FROM Expenses WHERE ExpensesID = @id`);

    if (check.recordset.length === 0) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    await pool.request()
      .input('id', id)
      .query(`DELETE FROM Expenses WHERE ExpensesID = @id`);

    return res.status(200).json({ message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Error deleting expense:', error);
    return res.status(500).json({ message: 'Internal server error deleting expense', error: error.message });
  }
};

// GET /expenses/categories - Fetch all categories
const getCategories = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT Expenses_CategoryID, Name 
      FROM Expenses_Category 
      ORDER BY Name ASC
    `);
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching categories:', error);
    return res.status(500).json({ message: 'Internal server error fetching categories', error: error.message });
  }
};

// POST /expenses/categories - Create a category
const createCategory = async (req, res) => {
  const { Name } = req.body;
  if (!Name || !Name.trim()) {
    return res.status(400).json({ message: 'Category Name is required' });
  }

  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('name', Name.trim())
      .query(`
        INSERT INTO Expenses_Category (Name)
        VALUES (@name);
        SELECT SCOPE_IDENTITY() AS NewID;
      `);
    const newId = result.recordset[0]?.NewID;
    return res.status(201).json({ message: 'Category created successfully', Expenses_CategoryID: newId });
  } catch (error) {
    console.error('Error creating category:', error);
    return res.status(500).json({ message: 'Internal server error creating category', error: error.message });
  }
};

// GET /expenses/suppliers - Fetch all suppliers
const getSuppliers = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT SupplierID, Name, PhoneNumber, Address 
      FROM Supplier 
      ORDER BY Name ASC
    `);
    return res.status(200).json(result.recordset);
  } catch (error) {
    console.error('Error fetching suppliers:', error);
    return res.status(500).json({ message: 'Internal server error fetching suppliers', error: error.message });
  }
};

// POST /expenses/suppliers - Create a supplier
const createSupplier = async (req, res) => {
  const { Name, PhoneNumber, Address } = req.body;
  if (!Name || !Name.trim()) {
    return res.status(400).json({ message: 'Supplier Name is required' });
  }

  try {
    const pool = await poolPromise;
    const phoneVal = PhoneNumber ? Number(PhoneNumber) : null;

    const result = await pool.request()
      .input('name', Name.trim())
      .input('phoneNumber', phoneVal)
      .input('address', Address ? Address.trim() : null)
      .query(`
        INSERT INTO Supplier (Name, PhoneNumber, Address)
        VALUES (@name, @phoneNumber, @address);
        SELECT SCOPE_IDENTITY() AS NewID;
      `);
    const newId = result.recordset[0]?.NewID;
    return res.status(201).json({ message: 'Supplier created successfully', SupplierID: newId });
  } catch (error) {
    console.error('Error creating supplier:', error);
    return res.status(500).json({ message: 'Internal server error creating supplier', error: error.message });
  }
};

// GET /expenses/summary - Get summary data for charts & stats (Active only)
const getExpensesSummary = async (req, res) => {
  try {
    const pool = await poolPromise;

    // Total expenses sum
    const totalRes = await pool.request().query(`
      SELECT SUM(Value) AS TotalExpenses FROM Expenses WHERE IsArchived = 0
    `);
    const totalExpenses = totalRes.recordset[0]?.TotalExpenses || 0;

    // Category breakdown
    const categoryRes = await pool.request().query(`
      SELECT ec.Name AS CategoryName, SUM(e.Value) AS TotalValue 
      FROM Expenses e 
      JOIN Expenses_Category ec ON e.Expenses_CategoryID = ec.Expenses_CategoryID 
      WHERE e.IsArchived = 0
      GROUP BY ec.Name
    `);

    // Supplier breakdown
    const supplierRes = await pool.request().query(`
      SELECT s.Name AS SupplierName, SUM(e.Value) AS TotalValue 
      FROM Expenses e 
      JOIN Supplier s ON e.SupplierID = s.SupplierID 
      WHERE e.IsArchived = 0
      GROUP BY s.Name
    `);

    // Monthly breakdown
    const monthlyRes = await pool.request().query(`
      SELECT LEFT(CONVERT(VARCHAR, Date, 120), 7) AS Month, SUM(Value) AS TotalValue 
      FROM Expenses 
      WHERE IsArchived = 0
      GROUP BY LEFT(CONVERT(VARCHAR, Date, 120), 7) 
      ORDER BY Month ASC
    `);

    return res.status(200).json({
      totalExpenses,
      byCategory: categoryRes.recordset,
      bySupplier: supplierRes.recordset,
      byMonth: monthlyRes.recordset
    });
  } catch (error) {
    console.error('Error fetching expenses summary:', error);
    return res.status(500).json({ message: 'Internal server error fetching summary', error: error.message });
  }
};

// POST /expenses/reset - Archive all active expenses
const resetExpenses = async (req, res) => {
  try {
    const pool = await poolPromise;
    await pool.request().query(`
      UPDATE Expenses 
      SET IsArchived = 1 
      WHERE IsArchived = 0
    `);
    return res.status(200).json({ message: 'Expenses reset and moved to archive successfully' });
  } catch (error) {
    console.error('Error resetting expenses:', error);
    return res.status(500).json({ message: 'Error resetting expenses', error: error.message });
  }
};

// DELETE /expenses/categories/:id - Delete a category
const deleteCategory = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('id', id)
      .query(`DELETE FROM Expenses_Category WHERE Expenses_CategoryID = @id`);
    return res.status(200).json({ message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Error deleting category:', error);
    if (error.message.includes('REFERENCE constraint') || error.message.includes('conflict')) {
      return res.status(400).json({ message: 'Cannot delete category as it is currently assigned to existing expenses' });
    }
    return res.status(500).json({ message: 'Error deleting category', error: error.message });
  }
};

// DELETE /expenses/suppliers/:id - Delete a supplier
const deleteSupplier = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('id', id)
      .query(`DELETE FROM Supplier WHERE SupplierID = @id`);
    return res.status(200).json({ message: 'Supplier deleted successfully' });
  } catch (error) {
    console.error('Error deleting supplier:', error);
    if (error.message.includes('REFERENCE constraint') || error.message.includes('conflict')) {
      return res.status(400).json({ message: 'Cannot delete supplier as they are currently assigned to existing expenses' });
    }
    return res.status(500).json({ message: 'Error deleting supplier', error: error.message });
  }
};

module.exports = {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getCategories,
  createCategory,
  deleteCategory,
  getSuppliers,
  createSupplier,
  deleteSupplier,
  getExpensesSummary,
  resetExpenses
};
