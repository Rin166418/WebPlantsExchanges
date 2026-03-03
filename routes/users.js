const express = require('express');
const db = require('../config/db');
const router = express.Router();

// Получить всех пользователей
router.get('/', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT id, name, email, exchanges_count, 
                   joined_date, city, bio, avatar_url
            FROM users 
            ORDER BY exchanges_count DESC
        `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Получить пользователя по ID
router.get('/:id', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT id, name, email, exchanges_count, 
                   joined_date, city, bio, avatar_url
            FROM users 
            WHERE id = $1
        `, [req.params.id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/users/:id/stats - получить статистику пользователя
router.get('/:id/stats', async (req, res) => {
    try {
        const { id } = req.params;
        
        const result = await db.query(`
            SELECT 
                (SELECT COUNT(*) FROM plants WHERE user_id = $1) as plants_count,
                (SELECT COUNT(*) FROM offers WHERE user_id = $1) as offers_count,
                (SELECT COUNT(*) FROM exchange_requests 
                 WHERE from_user_id = $1 OR to_user_id = $1) as exchanges_count,
                (SELECT COUNT(*) FROM favorites WHERE user_id = $1) as favorites_count
        `, [id]);
        
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Ошибка получения статистики:', err);
        res.status(500).json({ error: err.message });
    }
});

// Создать пользователя
router.post('/', async (req, res) => {
    try {
        const { name, email, city, bio } = req.body;
        const result = await db.query(
            `INSERT INTO users (name, email, city, bio, joined_date) 
             VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP) 
             RETURNING id, name, email, city, bio, joined_date`,
            [name, email, city, bio]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Обновить пользователя
router.put('/:id', async (req, res) => {
    try {
        const { name, city, bio, avatar_url } = req.body;
        const result = await db.query(
            `UPDATE users 
             SET name = COALESCE($1, name),
                 city = COALESCE($2, city),
                 bio = COALESCE($3, bio),
                 avatar_url = COALESCE($4, avatar_url)
             WHERE id = $5
             RETURNING id, name, email, city, bio, avatar_url`,
            [name, city, bio, avatar_url, req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Получить растения пользователя
router.get('/:id/plants', async (req, res) => {
    try {
        const result = await db.query(
            'SELECT * FROM plants WHERE user_id = $1 ORDER BY created_at DESC',
            [req.params.id]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Получить предложения пользователя
router.get('/:id/offers', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT o.*, p.name as plant_name, p.image_url
             FROM offers o
             JOIN plants p ON o.plant_id = p.id
             WHERE o.user_id = $1
             ORDER BY o.created_at DESC`,
            [req.params.id]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;