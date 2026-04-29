const pool = require('../config/database');
const PDFGenerator = require('../utils/pdfGenerator');

class ReportService {
    static async generateOperationalReport(categoria) {
        let query = 'SELECT * FROM productos';
        const values = [];
        
        if (categoria && categoria !== 'todas') {
            query += ' WHERE categoria = $1';
            values.push(categoria);
        }
        
        query += ' ORDER BY nombre';
        
        const result = await pool.query(query, values);
        const products = result.rows.map(p => ({
            ...p,
            precio_venta: parseFloat(p.precio_venta),
            stock_actual: parseInt(p.stock_actual)
        }));
        
        // Obtener categorías para el filtro
        const categories = await pool.query(
            'SELECT DISTINCT categoria FROM productos ORDER BY categoria'
        );
        
        return await PDFGenerator.generateOperationalReport(products, categories.rows, categoria);
    }
    
    static async generateManagementReport() {
        // Obtener KPIs
        const kpis = await pool.query(`
            SELECT 
                COUNT(*) as total_products,
                COALESCE(SUM(stock_actual * precio_compra), 0) as total_inventory,
                COUNT(CASE WHEN stock_actual < stock_minimo THEN 1 END) as low_stock_count
            FROM productos
        `);
        
        // Producto más valioso
        const mostValuable = await pool.query(`
            SELECT nombre, (stock_actual * precio_compra) as valor
            FROM productos
            WHERE stock_actual > 0
            ORDER BY valor DESC
            LIMIT 1
        `);
        
        // Top 10 categorías
        const topCategories = await pool.query(`
            SELECT categoria, COUNT(*) as count
            FROM productos
            GROUP BY categoria
            ORDER BY count DESC
            LIMIT 10
        `);
        
        // Distribución de categorías
        const categoryDist = await pool.query(`
            SELECT categoria, COUNT(*) as count
            FROM productos
            GROUP BY categoria
        `);
        
        // Productos con bajo stock
        const lowStockProducts = await pool.query(`
            SELECT sku, nombre, stock_actual, stock_minimo, proveedor, precio_venta
            FROM productos
            WHERE stock_actual < stock_minimo
            ORDER BY (stock_minimo - stock_actual) DESC
        `);
        
        const reportData = {
            kpis: {
                total_products: parseInt(kpis.rows[0].total_products),
                total_inventory: parseFloat(kpis.rows[0].total_inventory),
                low_stock_count: parseInt(kpis.rows[0].low_stock_count),
                most_valuable_product: mostValuable.rows[0] || { nombre: 'N/A', valor: 0 }
            },
            top_categories: topCategories.rows,
            category_distribution: categoryDist.rows,
            low_stock_products: lowStockProducts.rows.map(p => ({
                ...p,
                precio_venta: parseFloat(p.precio_venta),
                stock_actual: parseInt(p.stock_actual),
                stock_minimo: parseInt(p.stock_minimo)
            }))
        };
        
        return await PDFGenerator.generateManagementReport(reportData);
    }
}

module.exports = ReportService;