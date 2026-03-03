const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Создать запрос на обмен
router.post('/', async (req, res) => {
  try {
    const { offer_id, message } = req.body;
    const from_user_id = req.user.id;
    
    console.log('📝 POST /exchange-requests - создание запроса');
    console.log('   from_user:', from_user_id, 'offer:', offer_id);
    
    // Получаем информацию о предложении
    const offer = await db.query(
      'SELECT * FROM offers WHERE id = $1',
      [offer_id]
    );
    
    if (offer.rows.length === 0) {
      return res.status(404).json({ error: 'Предложение не найдено' });
    }
    
    const offer_data = offer.rows[0];
    const to_user_id = offer_data.user_id;
    
    // Создаем запрос на обмен
    const result = await db.query(
      `INSERT INTO exchange_requests 
       (offer_id, from_user_id, to_user_id, message, status)
       VALUES ($1, $2, $3, $4, 'pending')
       RETURNING *`,
      [offer_id, from_user_id, to_user_id, message]
    );
    
    console.log('✅ Запрос создан со статусом:', result.rows[0].status);
    
    // Создаем уведомление для получателя
    await db.query(
      `INSERT INTO notifications (user_id, type, title, message, data)
       VALUES ($1, $2, $3, $4, $5)`,
      [to_user_id, 'exchange_request', 'Новый запрос на обмен', 
       `Пользователь хочет обменяться с вами`, JSON.stringify({ request_id: result.rows[0].id })]
    );
    
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('❌ Error creating exchange request:', err);
    res.status(500).json({ error: err.message });
  }
});

// Получить мои входящие заявки (только pending)
router.get('/incoming', async (req, res) => {
  try {
    const userId = req.user.id;
    console.log('📥 GET /exchange-requests/incoming (pending) для пользователя:', userId);
    
    const result = await db.query(
      `SELECT er.*, 
              u.name as from_user_name,
              o.desired_plant_name,
              p.name as plant_name,
              p.image_url as plant_image
       FROM exchange_requests er
       JOIN users u ON er.from_user_id = u.id
       JOIN offers o ON er.offer_id = o.id
       JOIN plants p ON o.plant_id = p.id
       WHERE er.to_user_id = $1 AND er.status = 'pending'
       ORDER BY er.created_at DESC`,
      [userId]
    );
    
    console.log(`   Найдено ${result.rows.length} входящих заявок`);
    res.json(result.rows);
  } catch (err) {
    console.error('❌ Error fetching incoming requests:', err);
    res.status(500).json({ error: err.message });
  }
});

// Получить историю (ВСЕ заявки пользователя)
router.get('/history', async (req, res) => {
  try {
    const userId = req.user.id;
    console.log('📋 GET /exchange-requests/history для пользователя:', userId);
    
    const result = await db.query(
      `SELECT er.*, 
              u1.name as from_user_name,
              u2.name as to_user_name,
              o.desired_plant_name,
              p.name as plant_name,
              p.image_url as plant_image
       FROM exchange_requests er
       JOIN users u1 ON er.from_user_id = u1.id
       JOIN users u2 ON er.to_user_id = u2.id
       JOIN offers o ON er.offer_id = o.id
       JOIN plants p ON o.plant_id = p.id
       WHERE er.from_user_id = $1 OR er.to_user_id = $1
       ORDER BY er.updated_at DESC`,
      [userId]
    );
    
    console.log(`   Найдено ${result.rows.length} записей в истории`);
    console.log('   Статусы:', result.rows.map(r => r.status)); // Добавьте эту строку
    
    res.json(result.rows);
  } catch (err) {
    console.error('❌ Error fetching history:', err);
    res.status(500).json({ error: err.message });
  }
});

// Получить мои исходящие заявки (ВСЕ)
router.get('/outgoing', async (req, res) => {
  try {
    const userId = req.user.id;
    console.log('📤 GET /exchange-requests/outgoing для пользователя:', userId);
    
    const result = await db.query(
      `SELECT er.*, 
              u.name as to_user_name,
              o.desired_plant_name,
              p.name as plant_name
       FROM exchange_requests er
       JOIN users u ON er.to_user_id = u.id
       JOIN offers o ON er.offer_id = o.id
       JOIN plants p ON o.plant_id = p.id
       WHERE er.from_user_id = $1
       ORDER BY er.created_at DESC`,
      [userId]
    );
    
    console.log(`   Найдено ${result.rows.length} исходящих заявок`);
    res.json(result.rows);
  } catch (err) {
    console.error('❌ Error fetching outgoing requests:', err);
    res.status(500).json({ error: err.message });
  }
});

// Принять заявку
router.put('/:id/accept', async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    
    console.log('🟢 PUT /exchange-requests/' + id + '/accept');
    console.log('   userId:', userId);
    
    // Проверяем, что заявка адресована этому пользователю
    const request = await db.query(
      'SELECT * FROM exchange_requests WHERE id = $1 AND to_user_id = $2',
      [id, userId]
    );
    
    if (request.rows.length === 0) {
      console.log('❌ Заявка не найдена');
      return res.status(404).json({ error: 'Заявка не найдена' });
    }
    
    console.log('   Заявка до обновления:', request.rows[0]);
    
    // Получаем информацию о предложении
    const offer = await db.query(
      'SELECT * FROM offers WHERE id = $1',
      [request.rows[0].offer_id]
    );
    
    if (offer.rows.length > 0) {
      const offerData = offer.rows[0];
      
      // 1. Помечаем предложение как завершенное
      await db.query(
        `UPDATE offers 
         SET status = 'completed', updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [offerData.id]
      );
      
      // 2. Помечаем растение как недоступное
      await db.query(
        `UPDATE plants 
         SET is_available = false, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [offerData.plant_id]
      );
      
      console.log('   Предложение помечено как completed, растение - как недоступное');
    }
    
    // Обновляем статус заявки
    const result = await db.query(
      `UPDATE exchange_requests 
       SET status = 'accepted', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 RETURNING *`,
      [id]
    );
    
    console.log('✅ Заявка после обновления:', result.rows[0]);
    
    // Создаем уведомление для отправителя
    await db.query(
      `INSERT INTO notifications (user_id, type, title, message, data)
       VALUES ($1, $2, $3, $4, $5)`,
      [request.rows[0].from_user_id, 'exchange_accepted', 'Заявка принята', 
       'Ваша заявка на обмен была принята', JSON.stringify({ request_id: id })]
    );
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error('❌ Error accepting request:', err);
    res.status(500).json({ error: err.message });
  }
});

// Отклонить заявку
router.put('/:id/reject', async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    
    console.log('🔴 PUT /exchange-requests/' + id + '/reject');
    
    const result = await db.query(
      `UPDATE exchange_requests 
       SET status = 'rejected', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND to_user_id = $2 RETURNING *`,
      [id, userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Заявка не найдена' });
    }
    
    console.log('✅ Заявка отклонена:', result.rows[0]);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('❌ Error rejecting request:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;