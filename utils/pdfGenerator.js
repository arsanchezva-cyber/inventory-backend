const PDFDocument = require('pdfkit');
const fs = require('fs');

class PDFGenerator {
    static async generateOperationalReport(products, categories, selectedCategory) {
        return new Promise((resolve, reject) => {
            const doc = new PDFDocument({ margin: 50 });
            const chunks = [];
            
            doc.on('data', chunk => chunks.push(chunk));
            doc.on('end', () => {
                const result = Buffer.concat(chunks);
                resolve(result);
            });
            doc.on('error', (err) => {
                console.error('PDF Generation Error:', err);
                reject(err);
            });
            
            // Header
            doc.fontSize(20).text('Reporte Operacional - Inventario Actual', { align: 'center' });
            doc.moveDown();
            doc.fontSize(12).text(`Fecha: ${new Date().toLocaleDateString('es-ES')}`, { align: 'right' });
            doc.text(`Categoría: ${selectedCategory === 'todas' || !selectedCategory ? 'Todas' : selectedCategory}`);
            doc.moveDown();
            
            // Tabla de productos
            const tableTop = doc.y;
            const headers = ['SKU', 'Nombre', 'Stock', 'Precio Venta', 'Valor Total'];
            const columnWidths = [80, 200, 60, 80, 100];
            
            // Dibujar encabezados
            let currentX = 50;
            doc.font('Helvetica-Bold').fontSize(10);
            headers.forEach((header, i) => {
                doc.text(header, currentX, tableTop, { width: columnWidths[i], align: 'left' });
                currentX += columnWidths[i];
            });
            
            // Dibujar línea
            doc.moveTo(50, tableTop + 20)
               .lineTo(50 + columnWidths.reduce((a, b) => a + b, 0), tableTop + 20)
               .stroke();
            
            // Dibujar datos
            let currentY = tableTop + 30;
            doc.font('Helvetica').fontSize(9);
            
            products.forEach((product, index) => {
                if (currentY > 750) {
                    doc.addPage();
                    currentY = 50;
                }
                
                const precioVenta = parseFloat(product.precio_venta) || 0;
                const stockActual = parseInt(product.stock_actual) || 0;
                const valorTotal = stockActual * precioVenta;
                
                const rowData = [
                    product.sku,
                    product.nombre.substring(0, 30),
                    stockActual.toString(),
                    `$${precioVenta.toFixed(2)}`,
                    `$${valorTotal.toFixed(2)}`
                ];
                
                currentX = 50;
                rowData.forEach((data, i) => {
                    doc.text(data, currentX, currentY, { width: columnWidths[i], align: 'left' });
                    currentX += columnWidths[i];
                });
                
                currentY += 20;
                
                // Línea entre filas
                if (index < products.length - 1) {
                    doc.moveTo(50, currentY - 5)
                       .lineTo(50 + columnWidths.reduce((a, b) => a + b, 0), currentY - 5)
                       .stroke();
                }
            });
            
            // Footer
            const pageCount = doc.bufferedPageRange().count;
            for (let i = 0; i < pageCount; i++) {
                doc.switchToPage(i);
                doc.fontSize(8)
                   .text(
                       `Página ${i + 1} de ${pageCount} - Reporte generado por Sistema de Inventario`,
                       50,
                       doc.page.height - 50,
                       { align: 'center' }
                   );
            }
            
            doc.end();
        });
    }
    
    static async generateManagementReport(data) {
        return new Promise((resolve, reject) => {
            const doc = new PDFDocument({ margin: 50 });
            const chunks = [];
            
            doc.on('data', chunk => chunks.push(chunk));
            doc.on('end', () => {
                const result = Buffer.concat(chunks);
                resolve(result);
            });
            doc.on('error', (err) => {
                console.error('PDF Management Report Error:', err);
                reject(err);
            });
            
            // Título principal
            doc.fontSize(24).text('Reporte de Gestión', { align: 'center' });
            doc.fontSize(14).text('Análisis de Inventario y Bajo Stock', { align: 'center' });
            doc.moveDown();
            doc.fontSize(10).text(`Generado: ${new Date().toLocaleString('es-ES')}`, { align: 'right' });
            doc.moveDown(2);
            
            // Sección de KPIs
            doc.fontSize(16).text('Indicadores Clave (KPIs)', { underline: true });
            doc.moveDown();
            doc.fontSize(11);
            doc.text(`• Total de productos únicos: ${data.kpis.total_products}`);
            doc.text(`• Valor total del inventario: $${data.kpis.total_inventory.toFixed(2)}`);
            doc.text(`• Productos con bajo stock: ${data.kpis.low_stock_count}`);
            doc.text(`• Producto más valioso: ${data.kpis.most_valuable_product.nombre} - $${data.kpis.most_valuable_product.valor.toFixed(2)}`);
            doc.moveDown();
            
            // Top 10 categorías
            doc.fontSize(16).text('Top 10 Categorías con Más Productos', { underline: true });
            doc.moveDown();
            let yStart = doc.y;
            doc.fontSize(10);
            
            data.top_categories.forEach((cat, index) => {
                doc.text(`${index + 1}. ${cat.categoria}: ${cat.count} productos`);
            });
            doc.moveDown();
            
            // Distribución de categorías
            doc.fontSize(16).text('Distribución de Productos por Categoría', { underline: true });
            doc.moveDown();
            
            data.category_distribution.forEach(cat => {
                const total = data.category_distribution.reduce((sum, c) => sum + parseInt(c.count), 0);
                const percentage = (parseInt(cat.count) / total * 100).toFixed(1);
                doc.text(`• ${cat.categoria}: ${cat.count} productos (${percentage}%)`);
            });
            doc.moveDown();
            
            // Productos con bajo stock
            doc.fontSize(16).text('Productos que Requieren Reorden (Bajo Stock)', { underline: true });
            doc.moveDown();
            
            if (data.low_stock_products.length === 0) {
                doc.text('No hay productos con bajo stock en este momento.');
            } else {
                const headers = ['SKU', 'Nombre', 'Stock Actual', 'Stock Mínimo', 'Proveedor'];
                const columnWidths = [80, 180, 60, 60, 150];
                let currentX = 50;
                let currentY = doc.y;
                
                doc.font('Helvetica-Bold').fontSize(9);
                headers.forEach((header, i) => {
                    doc.text(header, currentX, currentY, { width: columnWidths[i], align: 'left' });
                    currentX += columnWidths[i];
                });
                
                doc.moveTo(50, currentY + 15)
                   .lineTo(50 + columnWidths.reduce((a, b) => a + b, 0), currentY + 15)
                   .stroke();
                
                currentY += 25;
                doc.font('Helvetica').fontSize(8);
                
                data.low_stock_products.forEach((product, index) => {
                    if (currentY > 750) {
                        doc.addPage();
                        currentY = 50;
                    }
                    
                    currentX = 50;
                    const precioVenta = parseFloat(product.precio_venta) || 0;
                    const stockActual = parseInt(product.stock_actual) || 0;
                    const stockMinimo = parseInt(product.stock_minimo) || 0;

                    const rowData = [
                        product.sku,
                        product.nombre.substring(0, 25),
                        stockActual.toString(),
                        stockMinimo.toString(),
                        product.proveedor || 'N/A'
                    ];
                    
                    rowData.forEach((data, i) => {
                        doc.text(data, currentX, currentY, { width: columnWidths[i], align: 'left' });
                        currentX += columnWidths[i];
                    });
                    
                    currentY += 20;
                });
            }
            
            // Footer
            const pageCount = doc.bufferedPageRange().count;
            for (let i = 0; i < pageCount; i++) {
                doc.switchToPage(i);
                doc.fontSize(8)
                   .text(
                       `Página ${i + 1} de ${pageCount} - Este reporte es confidencial`,
                       50,
                       doc.page.height - 50,
                       { align: 'center' }
                   );
            }
            
            doc.end();
        });
    }
}

module.exports = PDFGenerator;