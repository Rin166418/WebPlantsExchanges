const db = require('../config/db');

const searchOffers = async (filters) => {
    let query = `
        SELECT o.*, 
               u.name as user_name, u.city, u.rating,
               p.name as plant_name, p.description, p.region, 
               p.category, p.care_level, p.image_url
        FROM offers o
        JOIN users u ON o.user_id = u.id
        JOIN plants p ON o.plant_id = p.id
        WHERE o.status = 'active'
    `;
    
    const values = [];
    let paramCount = 1;

    if (filters.category) {
        query += ` AND p.category = $${paramCount}`;
        values.push(filters.category);
        paramCount++;
    }

    if (filters.region) {
        query += ` AND p.region ILIKE $${paramCount}`;
        values.push(`%${filters.region}%`);
        paramCount++;
    }

    if (filters.care_level) {
        query += ` AND p.care_level = $${paramCount}`;
        values.push(filters.care_level);
        paramCount++;
    }

    if (filters.city) {
        query += ` AND u.city ILIKE $${paramCount}`;
        values.push(`%${filters.city}%`);
        paramCount++;
    }

    if (filters.desired_plant) {
        query += ` AND o.desired_plant_name ILIKE $${paramCount}`;
        values.push(`%${filters.desired_plant}%`);
        paramCount++;
    }

    query += ` ORDER BY o.created_at DESC`;

    const res = await db.query(query, values);
    return res.rows;
};

const findMatchingOffers = async (user_plant_id) => {
    const res = await db.query(
        `SELECT o.*, 
                u.name as user_name, u.rating,
                p.name as plant_name, p.category, p.region
         FROM offers o
         JOIN users u ON o.user_id = u.id
         JOIN plants p ON o.plant_id = p.id
         WHERE o.status = 'active' 
         AND o.desired_plant_name = (SELECT name FROM plants WHERE id = $1)`,
        [user_plant_id]
    );
    return res.rows;
};

module.exports = {
    searchOffers,
    findMatchingOffers
};
