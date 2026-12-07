const DrugStock = require('../models/DrugStock');

async function list(req, res) {
  const stocks = await DrugStock.find().sort({ drugName: 1, expiryDate: 1 }).lean();
  res.json({ stocks });
}

async function create(req, res) {
  const stock = await DrugStock.create(req.body);
  res.status(201).json({ stock });
}

module.exports = { list, create };
