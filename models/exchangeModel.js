const db = require('../config/db');

const createExchangeRequest = async (offer_id, from_user_id, to_user_id, from_plant_id, to_plant_id, message) => {
    const res = await db.query(
        `INSERT INTO exchange_requests 
         (offer_id, from_user_id, to_user_id, from_plant_id, to_plant_id, message, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending')
         RETURNING *`,
        [offer_id, from_user_id, to_user_id, from_plant_id, to_plant_id, message]
    );
    return res.rows[0];
};

const updateExchangeStatus = async (id, status, response_message = null) => {
    const res = await db.query(
        `UPDATE exchange_requests 
         SET status = $1, 
             updated_at = CURRENT_TIMESTAMP,
             completed_at = CASE WHEN $1 = 'completed' THEN CURRENT_TIMESTAMP ELSE NULL END,
             response_message = COALESCE($2, response_message)
         WHERE id = $3 
         RETURNING *`,
        [status, response_message, id]
    );
    
    // Если обмен завершен, создаем запись в истории
    if (status === 'completed' && res.rows[0]) {
        const exchange = res.rows[0];
        await db.query(
            `INSERT INTO exchanges 
             (request_id, from_user_id, to_user_id, from_plant_id, to_plant_id)
             VALUES ($1, $2, $3, $4, $5)`,
            [exchange.id, exchange.from_user_id, exchange.to_user_id, 
             exchange.from_plant_id, exchange.to_plant_id]
        );
        
        // Увеличиваем счетчик обменов у пользователей
        await db.query(
            'UPDATE users SET exchanges_count = exchanges_count + 1 WHERE id = $1 OR id = $2',
            [exchange.from_user_id, exchange.to_user_id]
        );
    }
    
    return res.rows[0];
};

const getUserExchanges = async (user_id) => {
    const res = await db.query(
        `SELECT er.*, 
                u1.name as from_user_name, u1.avatar_url as from_user_avatar,
                u2.name as to_user_name, u2.avatar_url as to_user_avatar,
                p1.name as from_plant_name, p1.image_url as from_plant_image,
                p2.name as to_plant_name, p2.image_url as to_plant_image,
                o.desired_plant_name
         FROM exchange_requests er
         JOIN users u1 ON er.from_user_id = u1.id
         JOIN users u2 ON er.to_user_id = u2.id
         LEFT JOIN plants p1 ON er.from_plant_id = p1.id
         LEFT JOIN plants p2 ON er.to_plant_id = p2.id
         LEFT JOIN offers o ON er.offer_id = o.id
         WHERE er.from_user_id = $1 OR er.to_user_id = $1
         ORDER BY er.created_at DESC`,
        [user_id]
    );
    return res.rows;
};

module.exports = {
    createExchangeRequest,
    updateExchangeStatus,
    getUserExchanges
};
