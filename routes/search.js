const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

// Поиск предложений, совместимых с растениями пользователя
router.get('/compatible', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    console.log('🔍 Поиск совместимых предложений для пользователя:', userId);
    
    // Получаем все растения пользователя
    const userPlants = await db.query(
      `SELECT p.* 
       FROM plants p
       WHERE p.user_id = $1 AND p.is_available = true`,
      [userId]
    );
    
    if (userPlants.rows.length === 0) {
      console.log('   У пользователя нет доступных растений');
      return res.json({ 
        message: 'У вас нет доступных растений для обмена',
        matches: [] 
      });
    }
    
    console.log(`   Найдено растений пользователя: ${userPlants.rows.length}`);
    console.log('   Растения:', userPlants.rows.map(p => ({ id: p.id, name: p.name })));
    
    // Для каждого растения пользователя ищем совместимые предложения
    const compatibleOffers = [];
    
    for (const plant of userPlants.rows) {
      console.log(`   🔍 Ищем для растения: "${plant.name}"`);
      
      // Ищем предложения, где хотят получить то, что есть у пользователя
      const offers = await db.query(
        `SELECT o.*, 
                u.name as owner_name,
                u.city as owner_city,
                p.name as offered_plant_name,
                p.category as offered_plant_category,
                p.region as offered_plant_region,
                p.description as offered_plant_description
         FROM offers o
         JOIN users u ON o.user_id = u.id
         JOIN plants p ON o.plant_id = p.id
         WHERE o.status IN ('active', 'available')  -- ← ИСПРАВЛЕНО: ищем оба статуса
           AND o.user_id != $1
           AND o.desired_plant_name ILIKE $2
         ORDER BY o.created_at DESC`,
        [userId, `%${plant.name}%`]
      );
      
      console.log(`      Найдено ${offers.rows.length} совместимых предложений`);
      
      if (offers.rows.length > 0) {
        compatibleOffers.push({
          userPlant: plant,
          compatibleOffers: offers.rows
        });
        
        // Логируем найденные предложения
        offers.rows.forEach(offer => {
          console.log(`         - Предложение #${offer.id} от ${offer.owner_name} хочет ${offer.desired_plant_name}`);
        });
      }
    }
    
    console.log(`   Всего найдено совместимых предложений: ${compatibleOffers.length}`);
    
    res.json({
      userPlantsCount: userPlants.rows.length,
      matches: compatibleOffers
    });
    
  } catch (err) {
    console.error('❌ Ошибка при поиске совместимых предложений:', err);
    res.status(500).json({ error: err.message });
  }
});

// Поиск по ключевому слову
router.get('/search', async (req, res) => {
  try {
    const { q, category, region } = req.query;
    
    let query = `
      SELECT o.*, 
             u.name as owner_name,
             u.city as owner_city,
             p.name as plant_name,
             p.category as plant_category,
             p.region as plant_region
      FROM offers o
      JOIN users u ON o.user_id = u.id
      JOIN plants p ON o.plant_id = p.id
      WHERE o.status IN ('active', 'available')  -- ← ИСПРАВЛЕНО
    `;
    
    const values = [];
    let paramCount = 1;
    
    if (q && q !== '') {
      query += ` AND (p.name ILIKE $${paramCount} 
                      OR o.desired_plant_name ILIKE $${paramCount}
                      OR p.category ILIKE $${paramCount}
                      OR u.name ILIKE $${paramCount})`;
      values.push(`%${q}%`);
      paramCount++;
    }
    
    if (category && category !== '') {
      query += ` AND p.category = $${paramCount}`;
      values.push(category);
      paramCount++;
    }
    
    if (region && region !== '') {
      query += ` AND p.region ILIKE $${paramCount}`;
      values.push(`%${region}%`);
      paramCount++;
    }
    
    query += ` ORDER BY o.created_at DESC`;
    
    const result = await db.query(query, values);
    res.json(result.rows);
    
  } catch (err) {
    console.error('❌ Ошибка при поиске:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;