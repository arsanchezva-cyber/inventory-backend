const pool = require('../config/database');

class ProductModel {
    // Obtener todos los productos con búsqueda
    static async getAll(filters = {}) {
        let query = 'SELECT * FROM productos';
        const values = [];
        let paramCount = 1;
        
        if (filters.search) {
            query += ` WHERE sku ILIKE $${paramCount} 
                      OR nombre ILIKE $${paramCount} 
                      OR categoria ILIKE $${paramCount}`;
            values.push(`%${filters.search}%`);
            paramCount++;
        }
        
        if (filters.categoria) {
            query += paramCount === 1 ? ' WHERE' : ' AND';
            query += ` categoria = $${paramCount}`;
            values.push(filters.categoria);
            paramCount++;
        }
        
        query += ' ORDER BY id DESC';
        
        const result = await pool.query(query, values);
        return result.rows;
    }
    
    // Obtener producto por ID
    static async getById(id) {
        const result = await pool.query('SELECT * FROM productos WHERE id = $1', [id]);
        return result.rows[0];
    }
    
    // Obtener producto por SKU
    static async getBySku(sku) {
        const result = await pool.query('SELECT * FROM productos WHERE sku = $1', [sku]);
        return result.rows[0];
    }
    
    // Crear producto
    static async create(data) {
        const query = `
            INSERT INTO productos (
                sku, nombre, descripcion, categoria, precio_compra, 
                precio_venta, stock_actual, stock_minimo, proveedor
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *
        `;
        const values = [
            data.sku, data.nombre, data.descripcion, data.categoria,
            data.precio_compra, data.precio_venta, data.stock_actual,
            data.stock_minimo, data.proveedor
        ];
        
        const result = await pool.query(query, values);
        return result.rows[0];
    }
    
    // Actualizar producto
    static async update(id, data) {
        const query = `
            UPDATE productos SET
                sku = $1, nombre = $2, descripcion = $3, categoria = $4,
                precio_compra = $5, precio_venta = $6, stock_actual = $7,
                stock_minimo = $8, proveedor = $9,
                fecha_ultima_actualizacion = CURRENT_TIMESTAMP
            WHERE id = $10
            RETURNING *
        `;
        const values = [
            data.sku, data.nombre, data.descripcion, data.categoria,
            data.precio_compra, data.precio_venta, data.stock_actual,
            data.stock_minimo, data.proveedor, id
        ];
        
        const result = await pool.query(query, values);
        return result.rows[0];
    }
    
    // Eliminar producto
    static async delete(id) {
        const result = await pool.query('DELETE FROM productos WHERE id = $1 RETURNING *', [id]);
        return result.rows[0];
    }
}

module.exports = ProductModel;