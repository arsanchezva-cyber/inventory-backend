const paypal = require('@paypal/checkout-server-sdk');

// Configurar el entorno de PayPal
function environment() {
    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
    
    if (process.env.PAYPAL_MODE === 'live') {
        return new paypal.core.LiveEnvironment(clientId, clientSecret);
    }
    return new paypal.core.SandboxEnvironment(clientId, clientSecret);
}

function client() {
    return new paypal.core.PayPalHttpClient(environment());
}

class PayPalService {
    // Crear orden de pago
    static async createOrder(total, currency = 'USD') {
        const request = new paypal.orders.OrdersCreateRequest();
        request.prefer('return=representation');
        request.requestBody({
            intent: 'CAPTURE',
            purchase_units: [{
                amount: {
                    currency_code: currency,
                    value: total.toFixed(2)
                }
            }],
            application_context: {
                return_url: `${process.env.FRONTEND_URL || 'http://localhost:4200'}/order-success`,
                cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:4200'}/cart`
            }
        });
        
        try {
            const response = await client().execute(request);
            const orderId = response.result.id;
            const approvalUrl = response.result.links.find(link => link.rel === 'approve').href;
            return { orderId, approvalUrl };
        } catch (error) {
            console.error('Error creating PayPal order:', error);
            throw error;
        }
    }
    
    // Capturar el pago
    static async captureOrder(orderId) {
        const request = new paypal.orders.OrdersCaptureRequest(orderId);
        request.requestBody({});
        
        try {
            const response = await client().execute(request);
            return response.result;
        } catch (error) {
            console.error('Error capturing PayPal order:', error);
            throw error;
        }
    }
    
    // Verificar estado de orden
    static async getOrder(orderId) {
        const request = new paypal.orders.OrdersGetRequest(orderId);
        
        try {
            const response = await client().execute(request);
            return response.result;
        } catch (error) {
            console.error('Error getting PayPal order:', error);
            throw error;
        }
    }
}

module.exports = PayPalService;