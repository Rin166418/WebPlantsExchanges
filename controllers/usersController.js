const model = require('../models/userModel');

exports.getUsers = async (req, res) => {
    res.json(await model.getAllUsers());
};

exports.createUser = async (req, res) => {
    const { name, email } = req.body;
    res.status(201).json(await model.createUser(name, email));
};
