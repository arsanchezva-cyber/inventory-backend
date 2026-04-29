const ProductModel = require('../models/product.model');

class ProductController {
    // Obtener todos los productos
    static async getAll(req, res) {
        try {
            const { search, categoria } = req.query;
            const products = await ProductModel.getAll({ search, categoria });
            res.json({ success: true, data: products });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al obtener productos' });
        }
    }
    
    // Obtener producto por ID
    static async getById(req, res) {
        try {
            const { id } = req.params;
            const product = await ProductModel.getById(id);
            
            if (!product) {
                return res.status(404).json({ success: false, error: 'Producto no encontrado' });
            }
            
            res.json({ success: true, data: product });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al obtener producto' });
        }
    }
    
    // Crear producto
    static async create(req, res) {
        try {
            const { sku, nombre, descripcion, categoria, precio_compra, 
                    precio_venta, stock_actual, stock_minimo, proveedor } = req.body;
            
            // Validar SKU único
            const existingProduct = await ProductModel.getBySku(sku);
            if (existingProduct) {
                return res.status(400).json({ success: false, error: 'El SKU ya existe' });
            }
            
            const newProduct = await ProductModel.create({
                sku, nombre, descripcion, categoria, precio_compra,
                precio_venta, stock_actual, stock_minimo, proveedor
            });
            
            res.status(201).json({ success: true, data: newProduct });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al crear producto' });
        }
    }
    
    // Actualizar producto
    static async update(req, res) {
        try {
            const { id } = req.params;
            const { sku, nombre, descripcion, categoria, precio_compra,
                    precio_venta, stock_actual, stock_minimo, proveedor } = req.body;
            
            const existingProduct = await ProductModel.getById(id);
            if (!existingProduct) {
                return res.status(404).json({ success: false, error: 'Producto no encontrado' });
            }
            
            // Verificar SKU único si cambió
            if (sku !== existingProduct.sku) {
                const skuExists = await ProductModel.getBySku(sku);
                if (skuExists) {
                    return res.status(400).json({ success: false, error: 'El SKU ya existe' });
                }
            }
            
            const updatedProduct = await ProductModel.update(id, {
                sku, nombre, descripcion, categoria, precio_compra,
                precio_venta, stock_actual, stock_minimo, proveedor
            });
            
            res.json({ success: true, data: updatedProduct });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al actualizar producto' });
        }
    }
    
    // Eliminar producto
    static async delete(req, res) {
        try {
            const { id } = req.params;
            
            const deletedProduct = await ProductModel.delete(id);
            if (!deletedProduct) {
                return res.status(404).json({ success: false, error: 'Producto no encontrado' });
            }
            
            res.json({ success: true, message: 'Producto eliminado exitosamente' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al eliminar producto' });
        }
    }
}

module.exports = ProductController;