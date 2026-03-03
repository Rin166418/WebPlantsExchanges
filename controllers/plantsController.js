const model = require('../models/plantModel');

exports.getPlants = async (req, res) => {
    res.json(await model.getAllPlants());
};

exports.createPlant = async (req, res) => {
    const { user_id, name, description, region } = req.body;
    res.status(201).json(
        await model.createPlant(user_id, name, description, region)
    );
};
