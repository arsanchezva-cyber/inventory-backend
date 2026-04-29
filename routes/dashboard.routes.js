const express = require('express');
const router = express.Router();
const DashboardController = require('../controllers/dashboard.controller');

router.get('/kpis', DashboardController.getKPIs);
router.get('/charts', DashboardController.getChartData);

module.exports = router;