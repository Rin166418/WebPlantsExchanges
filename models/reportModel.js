const db = require('../config/db');

const getActiveUsers = async (limit = 10) => {
    const res = await db.query(
        `SELECT u.id, u.name, u.email, u.rating, u.exchanges_count,
                COUNT(o.id) as offers_count,
                COUNT(e.id) as total_exchanges
         FROM users u
         LEFT JOIN offers o ON u.id = o.from_user_id
         LEFT JOIN exchanges e ON u.id = e.from_user_id OR u.id = e.to_user_id
         GROUP BY u.id, u.name, u.email, u.rating, u.exchanges_count
         ORDER BY total_exchanges DESC, rating DESC
         LIMIT $1`,
        [limit]
    );
    return res.rows;
};

const getPopularPlants = async () => {
    const res = await db.query(
        `SELECT p.id, p.name, p.category, p.region,
                COUNT(DISTINCT o.id) as times_offered,
                COUNT(DISTINCT e.id) as times_exchanged,
                COUNT(DISTINCT o.desired_plant) as times_desired
         FROM plants p
         LEFT JOIN offers o ON p.id = o.plant_id
         LEFT JOIN exchanges e ON p.id = e.from_plant_id OR p.id = e.to_plant_id
         GROUP BY p.id, p.name, p.category, p.region
         ORDER BY times_desired DESC, times_exchanged DESC
         LIMIT 20`
    );
    return res.rows;
};

const getExchangeStats = async (period = 'month') => {
    let interval;
    switch(period) {
        case 'week': interval = "INTERVAL '7 days'"; break;
        case 'month': interval = "INTERVAL '30 days'"; break;
        case 'year': interval = "INTERVAL '1 year'"; break;
        default: interval = "INTERVAL '30 days'";
    }

    const res = await db.query(
        `SELECT 
            DATE(created_at) as date,
            COUNT(*) as exchanges_count,
            COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_count,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count
         FROM exchanges
         WHERE created_at >= NOW() - $1::interval
         GROUP BY DATE(created_at)
         ORDER BY date DESC`,
        [interval]
    );
    return res.rows;
};

module.exports = {
    getActiveUsers,
    getPopularPlants,
    getExchangeStats
};
