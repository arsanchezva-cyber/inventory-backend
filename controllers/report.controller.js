const ReportService = require('../services/report.service');

class ReportController {
    // Generar reporte operacional
    static async generateOperationalReport(req, res) {
        try {
            const { categoria } = req.query;
            const pdfBuffer = await ReportService.generateOperationalReport(categoria);
            
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', 'attachment; filename=reporte_operacional.pdf');
            res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
            res.send(pdfBuffer);
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al generar reporte' });
        }
    }
    
    // Generar reporte de gestión
    static async generateManagementReport(req, res) {
        try {
            const { categoria } = req.query;
            const pdfBuffer = await ReportService.generateManagementReport(categoria);
            
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', 'attachment; filename=reporte_gestion.pdf');
            res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
            res.send(pdfBuffer);
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al generar reporte' });
        }
    }
}

module.exports = ReportController;