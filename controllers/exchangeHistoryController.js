const exchangeModel = require('../models/exchangeHistoryModel');

const getExchanges = async (req, res) => {
    try {
        const exchanges = await exchangeModel.getAllExchanges();
        res.json(exchanges);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const createExchange = async (req, res) => {
    const { offer_id, from_user_id, to_user_id } = req.body;
    try {
        const newExchange = await exchangeModel.addExchange(offer_id, from_user_id, to_user_id);
        res.status(201).json(newExchange);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = { getExchanges, createExchange };
