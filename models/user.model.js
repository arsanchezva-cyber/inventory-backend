const pool = require('../config/database');
const bcrypt = require('bcryptjs');

class UserModel {
    static async findByEmail(email) {
        const result = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
        return result.rows[0];
    }
    
    static async create(userData) {
        const { email, password, full_name, role = 'user' } = userData;
        const hashedPassword = await bcrypt.hash(password, 12);
        
        const query = `
            INSERT INTO usuarios (email, password_hash, full_name, role)
            VALUES ($1, $2, $3, $4)
            RETURNING id, email, full_name, role, created_at
        `;
        const result = await pool.query(query, [email, hashedPassword, full_name, role]);
        return result.rows[0];
    }
    
    static async updateLastLogin(id) {
        await pool.query('UPDATE usuarios SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [id]);
    }
    
    static async getAll() {
        const result = await pool.query('SELECT id, email, full_name, role, created_at, last_login FROM usuarios ORDER BY id');
        return result.rows;
    }
}

module.exports = UserModel;