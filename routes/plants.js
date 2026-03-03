const express = require('express');
const db = require('../config/db');
const router = express.Router();

// Получить все растения с фильтрацией
router.get('/', async (req, res) => {
    try {
        let query = `
            SELECT p.*, u.name as owner_name, u.city as owner_city
            FROM plants p
            JOIN users u ON p.user_id = u.id
            WHERE 1=1
        `;
        const values = [];
        let paramCount = 1;

        if (req.query.category) {
            query += ` AND p.category = $${paramCount}`;
            values.push(req.query.category);
            paramCount++;
        }

        if (req.query.region) {
            query += ` AND p.region ILIKE $${paramCount}`;
            values.push(`%${req.query.region}%`);
            paramCount++;
        }

        if (req.query.user_id) {
            query += ` AND p.user_id = $${paramCount}`;
            values.push(req.query.user_id);
            paramCount++;
        }

        query += ` ORDER BY p.created_at DESC`;

        const result = await db.query(query, values);
        res.json(result.rows);
    } catch (err) {
        console.error('Ошибка GET /plants:', err);
        res.status(500).json({ error: err.message });
    }
});

// Получить растения конкретного пользователя
router.get('/user/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        console.log(`🔍 Запрос растений для пользователя ID: ${userId}`);
        
        const result = await db.query(
            'SELECT * FROM plants WHERE user_id = $1 ORDER BY created_at DESC',
            [userId]
        );
        
        console.log(`✅ Найдено растений: ${result.rows.length}`);
        res.json(result.rows);
    } catch (err) {
        console.error('Ошибка GET /plants/user/:userId:', err);
        res.status(500).json({ error: err.message });
    }
});

// Получить растение по ID
router.get('/:id', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT p.*, u.name as owner_name, u.email, u.city, u.rating
             FROM plants p
             JOIN users u ON p.user_id = u.id
             WHERE p.id = $1`,
            [req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Plant not found' });
        }
        
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Ошибка GET /plants/:id:', err);
        res.status(500).json({ error: err.message });
    }
});

// Создать растение
router.post('/', async (req, res) => {
    try {
        const { user_id, name, description, region, category } = req.body;
        
        console.log('📝 Создание растения:', { user_id, name, category, region });
        
        // Проверяем, что user_id передан
        if (!user_id) {
            return res.status(400).json({ error: 'user_id обязателен' });
        }
        
        const result = await db.query(
            `INSERT INTO plants (user_id, name, description, region, category, created_at) 
             VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP) 
             RETURNING *`,
            [user_id, name, description, region, category]
        );
        
        console.log('✅ Растение создано:', result.rows[0]);
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('❌ Ошибка создания растения:', err);
        res.status(500).json({ error: err.message });
    }
});

// Обновить растение
router.put('/:id', async (req, res) => {
    try {
        const { name, description, region, category } = req.body;
        const result = await db.query(
            `UPDATE plants 
             SET name = COALESCE($1, name),
                 description = COALESCE($2, description),
                 region = COALESCE($3, region),
                 category = COALESCE($4, category),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $5
             RETURNING *`,
            [name, description, region, category, req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Plant not found' });
        }
        
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Ошибка PUT /plants/:id:', err);
        res.status(500).json({ error: err.message });
    }
});

// Удалить растение
router.delete('/:id', async (req, res) => {
    try {
        const result = await db.query(
            'DELETE FROM plants WHERE id = $1 RETURNING id',
            [req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Plant not found' });
        }
        
        res.json({ message: 'Plant deleted successfully' });
    } catch (err) {
        console.error('Ошибка DELETE /plants/:id:', err);
        res.status(500).json({ error: err.message });
    }
});

// Удалить растение (ДОБАВЬТЕ ЭТОТ РОУТ В plants.js)
router.delete('/:id', async (req, res) => {
  try {
    const plantId = req.params.id;
    const userId = req.user.id;
    
    console.log(`🗑️ Попытка удалить растение ${plantId} пользователем ${userId}`);
    
    // Проверяем, принадлежит ли растение пользователю
    const plant = await db.query(
      'SELECT * FROM plants WHERE id = $1 AND user_id = $2',
      [plantId, userId]
    );
    
    if (plant.rows.length === 0) {
      return res.status(404).json({ error: 'Растение не найдено или не принадлежит вам' });
    }
    
    // Проверяем, есть ли активные предложения с этим растением
    const activeOffers = await db.query(
      'SELECT * FROM offers WHERE plant_id = $1 AND status = $2',
      [plantId, 'active']
    );
    
    if (activeOffers.rows.length > 0) {
      await db.query(
        `UPDATE offers 
         SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
         WHERE plant_id = $1`,
        [plantId]
      );
    }
    
    // Удаляем растение
    const result = await db.query(
      'DELETE FROM plants WHERE id = $1 RETURNING *',
      [plantId]
    );
    
    console.log('✅ Растение удалено:', result.rows[0]);
    res.json({ message: 'Растение успешно удалено' });
    
  } catch (err) {
    console.error('❌ Ошибка при удалении растения:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
