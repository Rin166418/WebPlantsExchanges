const model = require('../models/offerModel');

exports.getOffers = async (req, res) => {
    res.json(await model.getAllOffers());
};

exports.createOffer = async (req, res) => {
    const { from_user_id, plant_id, desired_plant } = req.body;
    res.status(201).json(
        await model.createOffer(from_user_id, plant_id, desired_plant)
    );
};

exports.confirmOffer = async (req, res) => {
    res.json(await model.confirmOffer(req.params.id));
};
