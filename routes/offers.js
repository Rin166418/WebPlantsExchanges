const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

// GET /api/offers — получить все предложения с фильтрацией
// GET /api/offers — получить все предложения с фильтрацией
router.get('/', async (req, res) => {
  try {
    console.log('🔥 GET /api/offers запрос получен');
    console.log('📊 Параметры фильтрации:', req.query);
    
    // Базовый запрос - добавляем условие status != 'completed'
    let query = `
      SELECT o.*, 
             u.name as user_name,
             u.city as user_city,
             p.name as plant_name,
             p.description as plant_description,
             p.region as plant_region,
             p.category as plant_category,
             p.image_url as plant_image
      FROM offers o
      JOIN users u ON o.user_id = u.id
      JOIN plants p ON o.plant_id = p.id
      WHERE o.status IN ('active', 'available')  -- Только активные
    `;
    
    
    const values = [];
    let paramCount = 1;
    
    // Фильтр по категории растения
    if (req.query.category && req.query.category !== '') {
      query += ` AND p.category = $${paramCount}`;
      values.push(req.query.category);
      paramCount++;
    }
    
    // Фильтр по региону
    if (req.query.region && req.query.region !== '') {
      query += ` AND p.region ILIKE $${paramCount}`;
      values.push(`%${req.query.region}%`);
      paramCount++;
    }
    
    // Фильтр по желаемому растению
    if (req.query.desired_plant && req.query.desired_plant !== '') {
      query += ` AND o.desired_plant_name ILIKE $${paramCount}`;
      values.push(`%${req.query.desired_plant}%`);
      paramCount++;
    }
    
    // Сортировка
    query += ` ORDER BY o.created_at DESC`;
    
    console.log('📝 SQL запрос:', query);
    console.log('📦 Параметры:', values);
    
    const result = await db.query(query, values);
    
    console.log(`✅ Найдено ${result.rows.length} предложений`);
    res.json(result.rows);
    
  } catch (err) {
    console.error('❌ Ошибка в GET /offers:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/offers/my — получить мои предложения
router.get('/my', async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'Требуется авторизация' });
    }
    
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;
    
    const result = await db.query(`
      SELECT o.*, 
             p.name as plant_name,
             p.image_url as plant_image
      FROM offers o
      JOIN plants p ON o.plant_id = p.id
      WHERE o.user_id = $1
      ORDER BY o.created_at DESC
    `, [userId]);
    
    res.json(result.rows);
  } catch (err) {
    console.error('❌ Ошибка в GET /offers/my:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/offers/debug — отладочная информация
router.get('/debug', async (req, res) => {
  try {
    const dbInfo = await db.query('SELECT current_database() as db_name');
    const tables = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    
    const offersCount = await db.query('SELECT COUNT(*) FROM offers');
    const usersCount = await db.query('SELECT COUNT(*) FROM users');
    const plantsCount = await db.query('SELECT COUNT(*) FROM plants');
    
    res.json({
      database: dbInfo.rows[0].db_name,
      tables: tables.rows.map(r => r.table_name),
      counts: {
        offers: offersCount.rows[0].count,
        users: usersCount.rows[0].count,
        plants: plantsCount.rows[0].count
      },
      status: '✅ Сервер работает'
    });
  } catch (err) {
    console.error('❌ Ошибка в GET /offers/debug:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/offers — добавить новое предложение (ТОЛЬКО ДЛЯ АВТОРИЗОВАННЫХ)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id; // теперь работает
    const { plant_id, desired_plant_name, description } = req.body;
    
    console.log('📝 Создание предложения:', { userId, plant_id, desired_plant_name });
    
    const result = await db.query(`
      INSERT INTO offers (user_id, plant_id, desired_plant_name, description, status)
      VALUES ($1, $2, $3, $4, 'active')
      RETURNING *
    `, [userId, plant_id, desired_plant_name, description]);
    
    console.log('✅ Предложение создано:', result.rows[0].id);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('❌ Ошибка в POST /offers:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/offers/user/:userId — получить предложения конкретного пользователя
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const result = await db.query(`
      SELECT o.*, 
             p.name as plant_name,
             p.image_url as plant_image
      FROM offers o
      JOIN plants p ON o.plant_id = p.id
      WHERE o.user_id = $1
      ORDER BY o.created_at DESC
    `, [userId]);
    
    res.json(result.rows);
  } catch (err) {
    console.error('❌ Ошибка в GET /offers/user/:userId:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/offers/:id — удалить предложение (ТОЛЬКО ДЛЯ АВТОРИЗОВАННЫХ)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const offerId = req.params.id;
    const userId = req.user.id; // теперь req.user определен
    
    console.log(`🗑️ Попытка удалить предложение ${offerId} пользователем ${userId}`);
    
    // Проверяем, принадлежит ли предложение пользователю
    const offer = await db.query(
      'SELECT * FROM offers WHERE id = $1 AND user_id = $2',
      [offerId, userId]
    );
    
    if (offer.rows.length === 0) {
      return res.status(404).json({ error: 'Предложение не найдено или не принадлежит вам' });
    }
    
    // Проверяем, есть ли активные заявки на это предложение
    const activeRequests = await db.query(
      'SELECT * FROM exchange_requests WHERE offer_id = $1 AND status = $2',
      [offerId, 'pending']
    );
    
    if (activeRequests.rows.length > 0) {
      // Если есть активные заявки, отклоняем их
      await db.query(
        `UPDATE exchange_requests 
         SET status = 'rejected', updated_at = CURRENT_TIMESTAMP
         WHERE offer_id = $1 AND status = 'pending'`,
        [offerId]
      );
    }
    
    // Удаляем предложение
    const result = await db.query(
      'DELETE FROM offers WHERE id = $1 RETURNING *',
      [offerId]
    );
    
    console.log('✅ Предложение удалено:', result.rows[0]);
    res.json({ 
      message: 'Предложение успешно удалено'
    });
    
  } catch (err) {
    console.error('❌ Ошибка при удалении предложения:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
