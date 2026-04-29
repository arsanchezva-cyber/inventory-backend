const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'tu_contraseña',
    database: process.env.DB_NAME || 'inventory_db',
});

async function createUsers() {
    try {
        // Generar hash para contraseña "admin"
        const adminPassword = 'admin';
        const adminHash = await bcrypt.hash(adminPassword, 12);
        console.log('Hash para admin:', adminHash);
        
        // Generar hash para contraseña "usuario"
        const userPassword = 'usuario';
        const userHash = await bcrypt.hash(userPassword, 12);
        console.log('Hash para usuario:', userHash);
        
        // Insertar o actualizar usuario admin
        await pool.query(`
            INSERT INTO usuarios (email, password_hash, full_name, role) 
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (email) 
            DO UPDATE SET 
                password_hash = EXCLUDED.password_hash,
                full_name = EXCLUDED.full_name,
                role = EXCLUDED.role
        `, ['admin@carrito.com', adminHash, 'Administrador', 'admin']);
        
        // Insertar o actualizar usuario normal
        await pool.query(`
            INSERT INTO usuarios (email, password_hash, full_name, role) 
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (email) 
            DO UPDATE SET 
                password_hash = EXCLUDED.password_hash,
                full_name = EXCLUDED.full_name,
                role = EXCLUDED.role
        `, ['usuario@test.com', userHash, 'Usuario Test', 'user']);
        
        console.log('\n✅ Usuarios creados/actualizados exitosamente!');
        console.log('===========================================');
        console.log('🔑 Credenciales:');
        console.log('📧 Admin: admin@carrito.com');
        console.log('🔐 Contraseña: admin');
        console.log('-------------------------------------------');
        console.log('📧 Usuario: usuario@test.com');
        console.log('🔐 Contraseña: usuario');
        console.log('===========================================\n');
        
        // Verificar que los usuarios se crearon correctamente
        const result = await pool.query('SELECT email, role FROM usuarios');
        console.log('Usuarios en la base de datos:');
        result.rows.forEach(user => {
            console.log(`  - ${user.email} (${user.role})`);
        });
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await pool.end();
    }
}

createUsers();