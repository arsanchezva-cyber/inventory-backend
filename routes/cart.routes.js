const express = require('express');
const router = express.Router();
const CartController = require('../controllers/cart.controller');
const { authMiddleware } = require('../middlewares/auth');

router.use(authMiddleware);
router.get('/', CartController.getCart);
router.post('/add', CartController.addToCart);
router.put('/update', CartController.updateQuantity);
router.delete('/remove/:cart_id', CartController.removeFromCart);
router.delete('/clear', CartController.clearCart);

module.exports = router;