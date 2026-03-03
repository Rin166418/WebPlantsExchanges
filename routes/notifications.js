const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Получить все уведомления пользователя
router.get('/', async (req, res) => {
    try {
        const userId = req.user.id;
        const result = await db.query(
            `SELECT * FROM notifications 
             WHERE user_id = $1 
             ORDER BY created_at DESC`,
            [userId]
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Error fetching notifications:', err);
        res.status(500).json({ error: err.message });
    }
});

// Получить количество непрочитанных уведомлений
router.get('/unread/count', async (req, res) => {
    try {
        const userId = req.user.id;
        const result = await db.query(
            `SELECT COUNT(*) as count 
             FROM notifications 
             WHERE user_id = $1 AND is_read = false`,
            [userId]
        );
        res.json({ count: parseInt(result.rows[0].count) });
    } catch (err) {
        console.error('Error counting notifications:', err);
        res.status(500).json({ error: err.message });
    }
});

// Отметить уведомление как прочитанное
router.put('/:id/read', async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        
        const result = await db.query(
            `UPDATE notifications 
             SET is_read = true 
             WHERE id = $1 AND user_id = $2 
             RETURNING *`,
            [id, userId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Уведомление не найдено' });
        }
        
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Error marking notification as read:', err);
        res.status(500).json({ error: err.message });
    }
});

// Отметить все уведомления как прочитанные
router.put('/read-all', async (req, res) => {
    try {
        const userId = req.user.id;
        await db.query(
            `UPDATE notifications 
             SET is_read = true 
             WHERE user_id = $1 AND is_read = false`,
            [userId]
        );
        res.json({ message: 'Все уведомления отмечены как прочитанные' });
    } catch (err) {
        console.error('Error marking all as read:', err);
        res.status(500).json({ error: err.message });
    }
});

// Удалить уведомление
router.delete('/:id', async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        
        const result = await db.query(
            'DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING id',
            [id, userId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Уведомление не найдено' });
        }
        
        res.json({ message: 'Уведомление удалено' });
    } catch (err) {
        console.error('Error deleting notification:', err);
        res.status(500).json({ error: err.message });
    }
});

// Создать уведомление (вспомогательная функция для других роутов)
async function createNotification(userId, type, title, message, data = {}) {
    try {
        await db.query(
            `INSERT INTO notifications (user_id, type, title, message, data) 
             VALUES ($1, $2, $3, $4, $5)`,
            [userId, type, title, message, JSON.stringify(data)]
        );
    } catch (err) {
        console.error('Error creating notification:', err);
    }
}

module.exports = router;
module.exports.createNotification = createNotification;
