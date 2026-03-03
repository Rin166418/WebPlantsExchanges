const express = require('express');
const router = express.Router();
const db = require('../config/db');
const exchangeModel = require('../models/exchangeModel');

// Создать запрос на обмен
router.post('/', async (req, res) => {
    try {
        const { offer_id, to_user_id, to_plant_id } = req.body;
        const exchange = await exchangeModel.createExchangeRequest(offer_id, to_user_id, to_plant_id);
        res.status(201).json(exchange);
    } catch (err) {
        console.error('Error creating exchange:', err);
        res.status(500).json({ error: err.message });
    }
});

// Обновить статус обмена
router.put('/:id', async (req, res) => {
    try {
        const { status } = req.body;
        const exchange = await exchangeModel.updateExchangeStatus(req.params.id, status);
        res.json(exchange);
    } catch (err) {
        console.error('Error updating exchange:', err);
        res.status(500).json({ error: err.message });
    }
});

// Получить историю обменов пользователя
router.get('/user/:userId', async (req, res) => {
    try {
        const exchanges = await exchangeModel.getUserExchanges(req.params.userId);
        res.json(exchanges);
    } catch (err) {
        console.error('Error fetching user exchanges:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
