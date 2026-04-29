const pool = require('../config/database');

class CartController {
    // Agregar producto al carrito
    static async addToCart(req, res) {
        try {
            const { producto_id, cantidad } = req.body;
            const usuario_id = req.user.id;
            
            // Verificar stock disponible
            const product = await pool.query('SELECT stock_actual, precio_venta, nombre FROM productos WHERE id = $1', [producto_id]);
            if (product.rows.length === 0) {
                return res.status(404).json({ success: false, error: 'Producto no encontrado' });
            }
            
            if (product.rows[0].stock_actual < cantidad) {
                return res.status(400).json({ 
                    success: false, 
                    error: `Stock insuficiente. Solo quedan ${product.rows[0].stock_actual} unidades de ${product.rows[0].nombre}`
                });
            }
            
            // Verificar si ya existe en el carrito
            const existing = await pool.query(
                'SELECT * FROM carrito_temp WHERE usuario_id = $1 AND producto_id = $2',
                [usuario_id, producto_id]
            );
            
            if (existing.rows.length > 0) {
                const nuevaCantidad = existing.rows[0].cantidad + cantidad;
                if (nuevaCantidad > product.rows[0].stock_actual) {
                    return res.status(400).json({ success: false, error: 'No puedes agregar más unidades de las disponibles' });
                }
                await pool.query(
                    'UPDATE carrito_temp SET cantidad = $1 WHERE id = $2',
                    [nuevaCantidad, existing.rows[0].id]
                );
            } else {
                await pool.query(
                    'INSERT INTO carrito_temp (usuario_id, producto_id, cantidad) VALUES ($1, $2, $3)',
                    [usuario_id, producto_id, cantidad]
                );
            }
            
            res.json({ success: true, message: 'Producto agregado al carrito' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al agregar al carrito' });
        }
    }
    
    // Obtener carrito del usuario
    static async getCart(req, res) {
        try {
            const query = `
                SELECT c.id, c.cantidad, p.id as producto_id, p.sku, p.nombre, 
                       p.precio_venta, p.imagen_url, p.stock_actual,
                       (c.cantidad * p.precio_venta) as subtotal
                FROM carrito_temp c
                JOIN productos p ON c.producto_id = p.id
                WHERE c.usuario_id = $1
                ORDER BY c.fecha_agregado DESC
            `;
            const result = await pool.query(query, [req.user.id]);
            
            const total = result.rows.reduce((sum, item) => sum + parseFloat(item.subtotal), 0);
            
            res.json({
                success: true,
                data: { items: result.rows, total }
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al obtener carrito' });
        }
    }
    
    // Actualizar cantidad
    static async updateQuantity(req, res) {
        try {
            const { cart_id, cantidad } = req.body;
            
            const cartItem = await pool.query(
                'SELECT producto_id FROM carrito_temp WHERE id = $1 AND usuario_id = $2',
                [cart_id, req.user.id]
            );
            if (cartItem.rows.length === 0) {
                return res.status(404).json({ success: false, error: 'Item no encontrado' });
            }
            
            const product = await pool.query('SELECT stock_actual FROM productos WHERE id = $1', [cartItem.rows[0].producto_id]);
            if (cantidad > product.rows[0].stock_actual) {
                return res.status(400).json({ success: false, error: 'Stock insuficiente' });
            }
            
            await pool.query('UPDATE carrito_temp SET cantidad = $1 WHERE id = $2', [cantidad, cart_id]);
            res.json({ success: true, message: 'Cantidad actualizada' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al actualizar cantidad' });
        }
    }
    
    // Eliminar del carrito
    static async removeFromCart(req, res) {
        try {
            const { cart_id } = req.params;
            await pool.query('DELETE FROM carrito_temp WHERE id = $1 AND usuario_id = $2', [cart_id, req.user.id]);
            res.json({ success: true, message: 'Producto eliminado del carrito' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al eliminar del carrito' });
        }
    }
    
    // Vaciar carrito
    static async clearCart(req, res) {
        try {
            await pool.query('DELETE FROM carrito_temp WHERE usuario_id = $1', [req.user.id]);
            res.json({ success: true, message: 'Carrito vaciado' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al vaciar carrito' });
        }
    }
}

module.exports = CartController;