const express = require('express');
const router = express.Router();
const ProductController = require('../controllers/product.controller');
const { authMiddleware, adminMiddleware } = require('../middlewares/auth');

// Rutas públicas (requieren login)
router.get('/', authMiddleware, ProductController.getAll);
router.get('/:id', authMiddleware, ProductController.getById);

// Rutas protegidas (solo admin)
router.post('/', [authMiddleware, adminMiddleware], ProductController.create);
router.put('/:id', [authMiddleware, adminMiddleware], ProductController.update);
router.delete('/:id', [authMiddleware, adminMiddleware], ProductController.delete);

module.exports = router;