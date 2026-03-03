const db = require('../config/db');
const bcrypt = require('bcrypt');

class User {
    static async findByEmail(email) {
        const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
        return result.rows[0];
    }

    static async findById(id) {
        const result = await db.query(
            `SELECT id, username, email, name, avatar_url, bio, city, 
                    exchanges_count, joined_date as created_at
             FROM users WHERE id = $1`,
            [id]
        );
        return result.rows[0];
    }

    static async create(userData) {
        const { username, email, password, name, city, bio } = userData;
        const password_hash = await bcrypt.hash(password, 10);
        
        const result = await db.query(
            `INSERT INTO users (username, email, password_hash, name, city, bio, joined_date)
             VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
             RETURNING id, username, email, name, city, bio, joined_date as created_at`,
            [username, email, password_hash, name, city, bio]
        );
        return result.rows[0];
    }

    static async update(id, userData) {
        const { name, city, bio, avatar_url } = userData;
        const result = await db.query(
            `UPDATE users 
             SET name = COALESCE($1, name),
                 city = COALESCE($2, city),
                 bio = COALESCE($3, bio),
                 avatar_url = COALESCE($4, avatar_url),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $5
             RETURNING id, username, email, name, city, bio, avatar_url`,
            [name, city, bio, avatar_url, id]
        );
        return result.rows[0];
    }

    static async updateLastLogin(id) {
        await db.query(
            'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
            [id]
        );
    }

    static async getUserStats(id) {
        const result = await db.query(
            `SELECT 
                (SELECT COUNT(*) FROM plants WHERE user_id = $1) as plants_count,
                (SELECT COUNT(*) FROM offers WHERE user_id = $1) as offers_count,
                (SELECT COUNT(*) FROM exchange_requests 
                 WHERE from_user_id = $1 OR to_user_id = $1) as exchanges_count,
                (SELECT COUNT(*) FROM favorites WHERE user_id = $1) as favorites_count
             FROM users WHERE id = $1`,
            [id]
        );
        return result.rows[0];
    }
}

module.exports = User;