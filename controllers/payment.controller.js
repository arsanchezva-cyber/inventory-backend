const PayPalService = require('../services/paypal.service');
const pool = require('../config/database');

class PaymentController {
    // Crear orden de pago con PayPal
    static async createPayPalOrder(req, res) {
        try {
            const { total, orden_id } = req.body;
            
            const paypalOrder = await PayPalService.createOrder(total);
            
            // Guardar referencia de PayPal en la orden
            await pool.query(
                'UPDATE ordenes SET metodo_pago = $1, estado = $2 WHERE id = $3',
                ['paypal_pending', 'paypal_pending', orden_id]
            );
            
            res.json({
                success: true,
                data: {
                    orderId: paypalOrder.orderId,
                    approvalUrl: paypalOrder.approvalUrl
                }
            });
        } catch (error) {
            console.error('Error creating PayPal order:', error);
            res.status(500).json({ success: false, error: 'Error al crear orden de pago' });
        }
    }
    
    // Capturar pago después de aprobación
    static async capturePayPalOrder(req, res) {
        try {
            const { orderId, orden_id } = req.body;
            
            const capture = await PayPalService.captureOrder(orderId);
            
            if (capture.status === 'COMPLETED') {
                // Actualizar orden en base de datos
                await pool.query(
                    'UPDATE ordenes SET estado = $1, metodo_pago = $2 WHERE id = $3',
                    ['pagado', 'paypal', orden_id]
                );
                
                res.json({
                    success: true,
                    message: 'Pago completado exitosamente',
                    data: capture
                });
            } else {
                res.status(400).json({
                    success: false,
                    error: 'El pago no fue completado'
                });
            }
        } catch (error) {
            console.error('Error capturing PayPal order:', error);
            res.status(500).json({ success: false, error: 'Error al procesar el pago' });
        }
    }
    
    // Pago simulado (para pruebas sin PayPal)
    static async simulatePayment(req, res) {
        try {
            const { orden_id, metodo_pago } = req.body;
            
            // Simular procesamiento de pago
            const paymentSuccess = true;
            
            if (paymentSuccess) {
                await pool.query(
                    'UPDATE ordenes SET estado = $1, metodo_pago = $2 WHERE id = $3',
                    ['pagado', metodo_pago || 'tarjeta_simulada', orden_id]
                );
                
                res.json({
                    success: true,
                    message: 'Pago simulado completado exitosamente'
                });
            } else {
                res.status(400).json({
                    success: false,
                    error: 'Error en el pago simulado'
                });
            }
        } catch (error) {
            console.error('Error in simulated payment:', error);
            res.status(500).json({ success: false, error: 'Error al procesar el pago' });
        }
    }
    
    // Webhook para notificaciones de PayPal
    static async paypalWebhook(req, res) {
        try {
            const event = req.body;
            console.log('PayPal Webhook received:', event.event_type);
            
            if (event.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
                const orderId = event.resource.supplementary_data.related_ids.order_id;
                
                // Actualizar orden en base de datos
                await pool.query(
                    'UPDATE ordenes SET estado = $1 WHERE id = $2',
                    ['pagado', orderId]
                );
            }
            
            res.status(200).send('OK');
        } catch (error) {
            console.error('Webhook error:', error);
            res.status(500).send('Error');
        }
    }
}

module.exports = PaymentController;