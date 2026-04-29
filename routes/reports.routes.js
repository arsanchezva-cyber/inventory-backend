const express = require('express');
const router = express.Router();
const ReportController = require('../controllers/report.controller');
const { authMiddleware, adminMiddleware } = require('../middlewares/auth');

router.get('/operational', authMiddleware, ReportController.generateOperationalReport);
router.get('/management', [authMiddleware, adminMiddleware], ReportController.generateManagementReport);

module.exports = router;