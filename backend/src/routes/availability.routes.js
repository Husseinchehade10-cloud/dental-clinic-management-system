const express = require('express');
const router = express.Router();
const availabilityController = require('../controllers/availability.controller');

// Workplaces
router.get('/workplaces', availabilityController.getWorkplaces);
router.post('/workplaces', availabilityController.createWorkplace);
router.put('/workplaces/:id', availabilityController.updateWorkplace);
router.delete('/workplaces/:id', availabilityController.deleteWorkplace);

// Dates
router.get('/dates', availabilityController.getDates);

// Schedules (Availability)
router.get('/schedules/:workplaceId', availabilityController.getSchedules);
router.post('/schedules/:workplaceId', availabilityController.createSchedule);
router.delete('/schedules/:workplaceId/:dateId/:startTime', availabilityController.deleteSchedule);

module.exports = router;
