const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Общая статистика
router.get('/stats', async (req, res) => {
  try {
    console.log('📊 Запрос общей статистики');
    
    const users = await db.query('SELECT COUNT(*) FROM users');
    const plants = await db.query('SELECT COUNT(*) FROM plants');
    const activeOffers = await db.query("SELECT COUNT(*) FROM offers WHERE status IN ('active', 'available')");
    const completedExchanges = await db.query("SELECT COUNT(*) FROM exchange_requests WHERE status = 'accepted'");
    const pendingExchanges = await db.query("SELECT COUNT(*) FROM exchange_requests WHERE status = 'pending'");
    
    // Топ-5 городов
    const topCities = await db.query(
      `SELECT city, COUNT(*) as user_count 
       FROM users 
       WHERE city IS NOT NULL AND city != '' 
       GROUP BY city 
       ORDER BY user_count DESC 
       LIMIT 5`
    );
    
    res.json({
      total_users: parseInt(users.rows[0].count) || 0,
      total_plants: parseInt(plants.rows[0].count) || 0,
      active_offers: parseInt(activeOffers.rows[0].count) || 0,
      completed_exchanges: parseInt(completedExchanges.rows[0].count) || 0,
      pending_exchanges: parseInt(pendingExchanges.rows[0].count) || 0,
      topCities: topCities.rows
    });
    
  } catch (err) {
    console.error('❌ Ошибка:', err);
    res.status(500).json({ error: err.message });
  }
});

// Самые активные пользователи
router.get('/active-users', async (req, res) => {
  try {
    const limit = req.query.limit || 10;
    
    console.log(`👥 Запрос активных пользователей (limit: ${limit})`);
    
    const result = await db.query(
      `SELECT 
          u.id,
          u.name,
          u.city,
          COUNT(DISTINCT p.id) as plants_count,
          COUNT(DISTINCT o.id) as offers_count,
          COUNT(DISTINCT er.id) as exchanges_count
       FROM users u
       LEFT JOIN plants p ON u.id = p.user_id
       LEFT JOIN offers o ON u.id = o.user_id
       LEFT JOIN exchange_requests er ON 
          (u.id = er.from_user_id OR u.id = er.to_user_id) 
          AND er.status = 'accepted'
       GROUP BY u.id, u.name, u.city
       ORDER BY offers_count DESC, exchanges_count DESC, plants_count DESC
       LIMIT $1`,
      [limit]
    );
    
    console.log(`   Найдено пользователей: ${result.rows.length}`);
    res.json(result.rows);
    
  } catch (err) {
    console.error('❌ Ошибка:', err);
    res.status(500).json({ error: err.message });
  }
});

// Самые популярные растения
router.get('/popular-plants', async (req, res) => {
  try {
    const limit = req.query.limit || 10;
    
    console.log(`🌿 Запрос популярных растений (limit: ${limit})`);
    
    const result = await db.query(
      `SELECT 
          p.id,
          p.name,
          p.category,
          p.region,
          COUNT(DISTINCT o.id) as offers_count,
          COUNT(DISTINCT 
            CASE WHEN er.status = 'accepted' THEN er.id END) as exchanges_count,
          COUNT(DISTINCT o2.id) as desired_count
       FROM plants p
       LEFT JOIN offers o ON p.id = o.plant_id
       LEFT JOIN exchange_requests er ON 
          (p.id = er.from_plant_id OR p.id = er.to_plant_id)
          AND er.status = 'accepted'
       LEFT JOIN offers o2 ON o2.desired_plant_name ILIKE '%' || p.name || '%'
       GROUP BY p.id, p.name, p.category, p.region
       ORDER BY offers_count DESC, desired_count DESC
       LIMIT $1`,
      [limit]
    );
    
    console.log(`   Найдено растений: ${result.rows.length}`);
    res.json(result.rows);
    
  } catch (err) {
    console.error('❌ Ошибка:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;