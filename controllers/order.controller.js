const pool = require('../config/database');

class OrderController {
    // Crear orden desde carrito
    static async createOrder(req, res) {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            
            // Obtener carrito
            const cartQuery = `
                SELECT c.producto_id, c.cantidad, p.precio_venta, p.stock_actual, p.nombre
                FROM carrito_temp c
                JOIN productos p ON c.producto_id = p.id
                WHERE c.usuario_id = $1
            `;
            const cart = await client.query(cartQuery, [req.user.id]);
            
            if (cart.rows.length === 0) {
                return res.status(400).json({ success: false, error: 'Carrito vacío' });
            }
            
            // Verificar stock
            for (const item of cart.rows) {
                if (item.cantidad > item.stock_actual) {
                    await client.query('ROLLBACK');
                    return res.status(400).json({ 
                        success: false, 
                        error: `Stock insuficiente para ${item.nombre}. Disponible: ${item.stock_actual}`
                    });
                }
            }
            
            // Calcular total
            const total = cart.rows.reduce((sum, item) => sum + (item.cantidad * parseFloat(item.precio_venta)), 0);
            
            // Crear orden
            const { direccion_envio, telefono_contacto, metodo_pago } = req.body;
            const orderQuery = `
                INSERT INTO ordenes (usuario_id, total, direccion_envio, telefono_contacto, metodo_pago)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING *
            `;
            const order = await client.query(orderQuery, [req.user.id, total, direccion_envio, telefono_contacto, metodo_pago]);
            
            // Crear detalles de orden y actualizar stock
            for (const item of cart.rows) {
                await client.query(
                    `INSERT INTO orden_detalles (orden_id, producto_id, cantidad, precio_unitario, subtotal)
                     VALUES ($1, $2, $3, $4, $5)`,
                    [order.rows[0].id, item.producto_id, item.cantidad, item.precio_venta, item.cantidad * parseFloat(item.precio_venta)]
                );
                
                await client.query(
                    'UPDATE productos SET stock_actual = stock_actual - $1 WHERE id = $2',
                    [item.cantidad, item.producto_id]
                );
            }
            
            // Vaciar carrito
            await client.query('DELETE FROM carrito_temp WHERE usuario_id = $1', [req.user.id]);
            
            await client.query('COMMIT');
            res.status(201).json({ success: true, data: order.rows[0] });
        } catch (error) {
            await client.query('ROLLBACK');
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al crear orden' });
        } finally {
            client.release();
        }
    }
    
    // Obtener órdenes del usuario
    static async getUserOrders(req, res) {
        try {
            const query = `
                SELECT o.*, 
                       json_agg(json_build_object('producto_id', od.producto_id, 'cantidad', od.cantidad, 'precio_unitario', od.precio_unitario, 'subtotal', od.subtotal)) as detalles
                FROM ordenes o
                LEFT JOIN orden_detalles od ON o.id = od.orden_id
                WHERE o.usuario_id = $1
                GROUP BY o.id
                ORDER BY o.fecha_orden DESC
            `;
            const result = await pool.query(query, [req.user.id]);
            res.json({ success: true, data: result.rows });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al obtener órdenes' });
        }
    }
    
    // Obtener todas las órdenes (solo admin)
    static async getAllOrders(req, res) {
        try {
            const query = `
                SELECT o.*, u.email, u.full_name,
                       json_agg(json_build_object('producto_id', od.producto_id, 'cantidad', od.cantidad, 'precio_unitario', od.precio_unitario, 'subtotal', od.subtotal)) as detalles
                FROM ordenes o
                JOIN usuarios u ON o.usuario_id = u.id
                LEFT JOIN orden_detalles od ON o.id = od.orden_id
                GROUP BY o.id, u.id
                ORDER BY o.fecha_orden DESC
            `;
            const result = await pool.query(query);
            res.json({ success: true, data: result.rows });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al obtener órdenes' });
        }
    }
    
    // Actualizar estado de orden (solo admin)
    static async updateOrderStatus(req, res) {
        try {
            const { id } = req.params;
            const { estado } = req.body;
            
            const result = await pool.query(
                'UPDATE ordenes SET estado = $1 WHERE id = $2 RETURNING *',
                [estado, id]
            );
            
            if (result.rows.length === 0) {
                return res.status(404).json({ success: false, error: 'Orden no encontrada' });
            }
            
            res.json({ success: true, data: result.rows[0] });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al actualizar orden' });
        }
    }
}

module.exports = OrderController;