const express = require('express');
const router = express.Router();
const PaymentController = require('../controllers/payment.controller');
const { authMiddleware } = require('../middlewares/auth');

router.use(authMiddleware);
router.post('/paypal/create', PaymentController.createPayPalOrder);
router.post('/paypal/capture', PaymentController.capturePayPalOrder);
router.post('/simulate', PaymentController.simulatePayment);
router.post('/webhook/paypal', PaymentController.paypalWebhook);

module.exports = router;