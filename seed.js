const pool = require('./config/database');
const bcrypt = require('bcryptjs');

async function seed() {
    try {
        console.log('Iniciando seeding de la base de datos...');

        // 1. Crear tablas si no existen
        await pool.query(`
            CREATE TABLE IF NOT EXISTS usuarios (
                id SERIAL PRIMARY KEY,
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                full_name VARCHAR(255) NOT NULL,
                role VARCHAR(50) DEFAULT 'user',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_login TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS productos (
                id SERIAL PRIMARY KEY,
                sku VARCHAR(50) UNIQUE NOT NULL,
                nombre VARCHAR(255) NOT NULL,
                descripcion TEXT,
                categoria VARCHAR(100),
                precio_compra DECIMAL(10,2) NOT NULL,
                precio_venta DECIMAL(10,2) NOT NULL,
                stock_actual INTEGER DEFAULT 0,
                stock_minimo INTEGER DEFAULT 5,
                proveedor VARCHAR(255),
                imagen_url VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS carrito_temp (
                id SERIAL PRIMARY KEY,
                usuario_id INTEGER REFERENCES usuarios(id),
                producto_id INTEGER REFERENCES productos(id),
                cantidad INTEGER NOT NULL,
                fecha_agregado TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS ordenes (
                id SERIAL PRIMARY KEY,
                usuario_id INTEGER REFERENCES usuarios(id),
                total DECIMAL(10,2) NOT NULL,
                estado VARCHAR(50) DEFAULT 'pendiente',
                direccion_envio TEXT,
                telefono_contacto VARCHAR(20),
                metodo_pago VARCHAR(50),
                fecha_orden TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS orden_detalles (
                id SERIAL PRIMARY KEY,
                orden_id INTEGER REFERENCES ordenes(id),
                producto_id INTEGER REFERENCES productos(id),
                cantidad INTEGER NOT NULL,
                precio_unitario DECIMAL(10,2) NOT NULL,
                subtotal DECIMAL(10,2) NOT NULL
            );
        `);
        console.log('Tablas verificadas/creadas.');

        // 2. Crear usuarios de prueba
        const adminPassword = await bcrypt.hash('admin', 12);
        const userPassword = await bcrypt.hash('usuario', 12);

        await pool.query(`
            INSERT INTO usuarios (email, password_hash, full_name, role)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
        `, ['admin@carrito.com', adminPassword, 'Administrador del Sistema', 'admin']);

        await pool.query(`
            INSERT INTO usuarios (email, password_hash, full_name, role)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
        `, ['usuario@test.com', userPassword, 'Usuario de Prueba', 'user']);

        console.log('Usuarios de prueba creados (si no existían).');

        // 3. Crear productos de prueba
        const products = [
            ['LAP-001', 'Laptop Pro 15', 'Laptop potente para trabajo pesado', 'Electrónica', 800, 1200, 15, 5, 'TechSupply'],
            ['MOU-002', 'Mouse Inalámbrico', 'Mouse ergonómico 2.4GHz', 'Accesorios', 15, 35, 50, 10, 'Perifericos S.A.'],
            ['MON-003', 'Monitor 27" 4K', 'Monitor alta resolución para diseño', 'Electrónica', 250, 450, 8, 3, 'TechSupply'],
            ['KEY-004', 'Teclado Mecánico RGB', 'Teclado con switches blue', 'Accesorios', 45, 85, 20, 5, 'Perifericos S.A.'],
            ['HEA-005', 'Audífonos Noise Cancelling', 'Audífonos bluetooth con cancelación de ruido', 'Electrónica', 120, 250, 12, 4, 'AudioMax']
        ];

        for (const p of products) {
            await pool.query(`
                INSERT INTO productos (sku, nombre, descripcion, categoria, precio_compra, precio_venta, stock_actual, stock_minimo, proveedor)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                ON CONFLICT (sku) DO NOTHING
            `, p);
        }

        console.log('Productos de prueba creados (si no existían).');
        console.log('Seeding completado exitosamente.');
        process.exit(0);
    } catch (error) {
        console.error('Error durante el seeding:', error);
        process.exit(1);
    }
}

seed();