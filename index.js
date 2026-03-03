const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { authenticateToken } = require('./middleware/auth');

// Роуты
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const plantRoutes = require('./routes/plants');
const offerRoutes = require('./routes/offers');
const exchangeRoutes = require('./routes/exchanges');
const exchangeRequestsRoutes = require('./routes/exchange-requests');
const notificationRoutes = require('./routes/notifications');
const reportRoutes = require('./routes/reports');
const searchRoutes = require('./routes/search');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Статические файлы клиента
app.use(express.static(path.join(__dirname, 'client')));

// Логирование всех запросов
app.use((req, res, next) => {
    console.log(`📡 ${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// Тестовый маршрут для проверки API
app.get('/api/test', (req, res) => {
    res.json({ 
        message: '✅ API работает!',
        time: new Date().toISOString(),
        endpoints: [
            '/api/auth/register',
            '/api/auth/login',
            '/api/auth/profile',
            '/api/offers',
            '/api/offers/debug',
            '/api/plants',
            '/api/users',
            '/api/exchange-requests'
        ]
    });
});

// Публичные маршруты
app.use('/api/auth', authRoutes);

// Защищенные маршруты
app.use('/api/users', authenticateToken, userRoutes);
// Публичные маршруты (GET запросы)
app.use('/api/offers', offerRoutes); // Для GET запросов

// Защищенные маршруты (POST, PUT, DELETE)
app.use('/api/offers', authenticateToken, offerRoutes); // Это НЕПРАВИЛЬНО, так нельзя
app.use('/api/plants', plantRoutes); // GET запросы открыты
app.use('/api/exchanges', authenticateToken, exchangeRoutes);
app.use('/api/exchange-requests', authenticateToken, exchangeRequestsRoutes);
app.use('/api/notifications', authenticateToken, notificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/search', searchRoutes);

// Главная страница
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'client', 'index.html'));
});

// Обработка 404
app.use((req, res) => {
    res.status(404).json({ error: 'Маршрут не найден' });
});

// Обработка ошибок
app.use((err, req, res, next) => {
    console.error('❌ Ошибка сервера:', err.stack);
    res.status(500).json({ error: 'Что-то пошло не так!' });
});

app.listen(PORT, () => {
    console.log(`\n🚀 Сервер запущен на http://localhost:${PORT}`);
    console.log(`📚 API доступно по адресу http://localhost:${PORT}/api/test`);
    console.log(`🌱 Главная страница: http://localhost:${PORT}\n`);
});
