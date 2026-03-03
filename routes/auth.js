const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
require('dotenv').config();

// Регистрация
router.post('/register', async (req, res) => {
    try {
        const { username, email, password, name, city, bio } = req.body;
        
        // Проверка существования пользователя
        const existingUser = await db.query(
            'SELECT * FROM users WHERE email = $1 OR username = $2',
            [email, username]
        );
        
        if (existingUser.rows.length > 0) {
            return res.status(400).json({ error: 'Пользователь уже существует' });
        }
        
        // Хеширование пароля
        const password_hash = await bcrypt.hash(password, 10);
        
        // Создание пользователя
        const result = await db.query(
            `INSERT INTO users (username, email, password_hash, name, city, bio) 
             VALUES ($1, $2, $3, $4, $5, $6) 
             RETURNING id, username, email, name, city, bio`,
            [username, email, password_hash, name, city, bio]
        );
        
        const user = result.rows[0];
        
        // Создание токена
        const token = jwt.sign(
            { id: user.id, username: user.username, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '30d' }
        );
        
        res.status(201).json({ user, token });
    } catch (err) {
        console.error('Register error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Вход
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        // Поиск пользователя
        const result = await db.query(
            'SELECT * FROM users WHERE email = $1',
            [email]
        );
        
        const user = result.rows[0];
        if (!user) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }
        
        // Проверка пароля
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }
        
        // Обновление времени последнего входа
        await db.query(
            'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
            [user.id]
        );
        
        // Создание токена
        const token = jwt.sign(
            { id: user.id, username: user.username, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '30d' }
        );
        
        // Отправка данных пользователя (без пароля)
        const userData = {
            id: user.id,
            username: user.username,
            email: user.email,
            name: user.name,
            city: user.city,
            bio: user.bio,
            avatar_url: user.avatar_url,
            exchanges_count: user.exchanges_count
        };
        
        res.json({ user: userData, token });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Получение профиля по токену
router.get('/profile', async (req, res) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        
        if (!token) {
            return res.status(401).json({ error: 'Требуется авторизация' });
        }
        
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        const result = await db.query(
            `SELECT id, username, email, name, city, bio, avatar_url, 
                     exchanges_count, joined_date as created_at
             FROM users WHERE id = $1`,
            [decoded.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Profile error:', err);
        res.status(401).json({ error: 'Недействительный токен' });
    }
});
module.exports = router;
