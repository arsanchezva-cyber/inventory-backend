const express = require('express');
const router = express.Router();
const OrderController = require('../controllers/order.controller');
const { authMiddleware, adminMiddleware } = require('../middlewares/auth');

router.use(authMiddleware);
router.post('/create', OrderController.createOrder);
router.get('/my-orders', OrderController.getUserOrders);
router.get('/all', adminMiddleware, OrderController.getAllOrders);
router.put('/:id/status', adminMiddleware, OrderController.updateOrderStatus);

module.exports = router;