const express = require('express');
const router = express.Router();
const expensesController = require('../controllers/expenses.controller');

// Expenses CRUD routes
router.get('/', expensesController.getExpenses);
router.post('/', expensesController.createExpense);
router.put('/:id', expensesController.updateExpense);
router.delete('/:id', expensesController.deleteExpense);

// Category routes
router.get('/categories', expensesController.getCategories);
router.post('/categories', expensesController.createCategory);
router.delete('/categories/:id', expensesController.deleteCategory);

// Supplier routes
router.get('/suppliers', expensesController.getSuppliers);
router.post('/suppliers', expensesController.createSupplier);
router.delete('/suppliers/:id', expensesController.deleteSupplier);

// Summary & Aggregated charts route
router.get('/summary', expensesController.getExpensesSummary);

// Reset route (archive all active)
router.post('/reset', expensesController.resetExpenses);

module.exports = router;
