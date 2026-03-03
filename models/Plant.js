const db = require('../config/db');

class Plant {
    static async findAll(filters = {}) {
        let query = `
            SELECT p.*, u.username as owner_name, u.city as owner_city
            FROM plants p
            JOIN users u ON p.user_id = u.id
            WHERE 1=1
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

        if (filters.user_id) {
            query += ` AND p.user_id = $${paramCount}`;
            values.push(filters.user_id);
            paramCount++;
        }

        if (filters.is_available !== undefined) {
            query += ` AND p.is_available = $${paramCount}`;
            values.push(filters.is_available);
            paramCount++;
        }

        query += ` ORDER BY p.created_at DESC`;

        const result = await db.query(query, values);
        return result.rows;
    }

    static async findById(id) {
        const result = await db.query(
            `SELECT p.*, u.username as owner_name, u.email, u.city, u.rating
             FROM plants p
             JOIN users u ON p.user_id = u.id
             WHERE p.id = $1`,
            [id]
        );
        return result.rows[0];
    }

    static async create(plantData) {
        const {
            user_id, name, scientific_name, description,
            category, region, care_level, light_requirement,
            water_requirement, image_url
        } = plantData;

        const result = await db.query(
            `INSERT INTO plants 
             (user_id, name, scientific_name, description, category, region, 
              care_level, light_requirement, water_requirement, image_url)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING *`,
            [user_id, name, scientific_name, description, category, region,
             care_level, light_requirement, water_requirement, image_url]
        );
        return result.rows[0];
    }

    static async update(id, plantData) {
        const {
            name, scientific_name, description, category, region,
            care_level, light_requirement, water_requirement,
            image_url, is_available
        } = plantData;

        const result = await db.query(
            `UPDATE plants 
             SET name = COALESCE($1, name),
                 scientific_name = COALESCE($2, scientific_name),
                 description = COALESCE($3, description),
                 category = COALESCE($4, category),
                 region = COALESCE($5, region),
                 care_level = COALESCE($6, care_level),
                 light_requirement = COALESCE($7, light_requirement),
                 water_requirement = COALESCE($8, water_requirement),
                 image_url = COALESCE($9, image_url),
                 is_available = COALESCE($10, is_available),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $11
             RETURNING *`,
            [name, scientific_name, description, category, region,
             care_level, light_requirement, water_requirement,
             image_url, is_available, id]
        );
        return result.rows[0];
    }

    static async delete(id) {
        const result = await db.query(
            'DELETE FROM plants WHERE id = $1 RETURNING id',
            [id]
        );
        return result.rows[0];
    }

    static async getUserPlants(userId) {
        const result = await db.query(
            'SELECT * FROM plants WHERE user_id = $1 ORDER BY created_at DESC',
            [userId]
        );
        return result.rows;
    }

    static async addToFavorites(userId, plantId) {
        const result = await db.query(
            'INSERT INTO favorites (user_id, plant_id) VALUES ($1, $2) RETURNING *',
            [userId, plantId]
        );
        return result.rows[0];
    }

    static async removeFromFavorites(userId, plantId) {
        await db.query(
            'DELETE FROM favorites WHERE user_id = $1 AND plant_id = $2',
            [userId, plantId]
        );
    }

    static async getUserFavorites(userId) {
        const result = await db.query(
            `SELECT p.* 
             FROM plants p
             JOIN favorites f ON p.id = f.plant_id
             WHERE f.user_id = $1
             ORDER BY f.created_at DESC`,
            [userId]
        );
        return result.rows;
    }
}

module.exports = Plant;
