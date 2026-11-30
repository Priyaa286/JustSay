const express = require('express');
const restockService = require('../services/restock.service');
const { sendSuccess, sendError } = require('../utils/response');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    return sendSuccess(res, 'Restock item list retrieved', await restockService.listOpenItems());
  } catch (error) {
    next(error);
  }
});

router.post('/:id/done', async (req, res, next) => {
  try {
    const found = await restockService.completeItem(req.params.id);
    if (!found) return sendError(res, 'Restock item not found', 404, 'NOT_FOUND');
    return sendSuccess(res, 'Restock item marked done');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
