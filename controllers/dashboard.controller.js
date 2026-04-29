const pool = require('../config/database');

class DashboardController {
    // Obtener KPIs
    static async getKPIs(req, res) {
        try {
            // Total de productos únicos
            const totalProducts = await pool.query('SELECT COUNT(*) as count FROM productos');
            
            // Valor total del inventario
            const totalInventory = await pool.query(
                'SELECT SUM(stock_actual * precio_compra) as total FROM productos'
            );
            
            // Productos con bajo stock
            const lowStock = await pool.query(
                'SELECT COUNT(*) as count FROM productos WHERE stock_actual < stock_minimo'
            );
            
            // Producto más valioso
            const mostValuable = await pool.query(
                `SELECT nombre, (stock_actual * precio_compra) as valor_total 
                 FROM productos 
                 WHERE stock_actual > 0 
                 ORDER BY valor_total DESC 
                 LIMIT 1`
            );
            
            res.json({
                success: true,
                data: {
                    total_products: parseInt(totalProducts.rows[0].count),
                    total_inventory_value: parseFloat(totalInventory.rows[0].total || 0),
                    low_stock_count: parseInt(lowStock.rows[0].count),
                    most_valuable_product: mostValuable.rows[0] || null
                }
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al obtener KPIs' });
        }
    }
    
    // Obtener datos para gráficos
    static async getChartData(req, res) {
        try {
            // Top 10 categorías con más productos
            const topCategories = await pool.query(
                `SELECT categoria, COUNT(*) as count 
                 FROM productos 
                 GROUP BY categoria 
                 ORDER BY count DESC 
                 LIMIT 10`
            );
            
            // Distribución por categorías (para gráfico de pastel)
            const categoryDistribution = await pool.query(
                `SELECT categoria, COUNT(*) as count 
                 FROM productos 
                 GROUP BY categoria`
            );
            
            // Productos con bajo stock
            const lowStockProducts = await pool.query(
                `SELECT id, sku, nombre, stock_actual, stock_minimo, 
                        (stock_minimo - stock_actual) as necesita
                 FROM productos 
                 WHERE stock_actual < stock_minimo 
                 ORDER BY necesita DESC`
            );
            
            res.json({
                success: true,
                data: {
                    top_categories: topCategories.rows,
                    category_distribution: categoryDistribution.rows,
                    low_stock_products: lowStockProducts.rows
                }
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al obtener datos de gráficos' });
        }
    }
}

module.exports = DashboardController;