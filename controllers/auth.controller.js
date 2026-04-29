const UserModel = require('../models/user.model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

class AuthController {
    static async register(req, res) {
        try {
            const { email, password, full_name, role } = req.body;
            
            // Verificar si el usuario ya existe
            const existingUser = await UserModel.findByEmail(email);
            if (existingUser) {
                return res.status(400).json({ success: false, error: 'El email ya está registrado' });
            }
            
            const newUser = await UserModel.create({ email, password, full_name, role });
            
            // Generar token
            const token = jwt.sign(
                { id: newUser.id, email: newUser.email, role: newUser.role },
                process.env.JWT_SECRET,
                { expiresIn: process.env.JWT_EXPIRES_IN }
            );
            
            res.status(201).json({
                success: true,
                data: { user: newUser, token }
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al registrar usuario' });
        }
    }
    
    static async login(req, res) {
        try {
            const { email, password } = req.body;
            
            const user = await UserModel.findByEmail(email);
            if (!user) {
                return res.status(401).json({ success: false, error: 'Credenciales inválidas' });
            }
            
            const isValidPassword = await bcrypt.compare(password, user.password_hash);
            if (!isValidPassword) {
                return res.status(401).json({ success: false, error: 'Credenciales inválidas' });
            }
            
            // Actualizar último login
            await UserModel.updateLastLogin(user.id);
            
            // Generar token
            const token = jwt.sign(
                { id: user.id, email: user.email, role: user.role },
                process.env.JWT_SECRET,
                { expiresIn: process.env.JWT_EXPIRES_IN }
            );
            
            res.json({
                success: true,
                data: {
                    user: {
                        id: user.id,
                        email: user.email,
                        full_name: user.full_name,
                        role: user.role
                    },
                    token
                }
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ success: false, error: 'Error al iniciar sesión' });
        }
    }
}

module.exports = AuthController;