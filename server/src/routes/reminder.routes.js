const express = require('express');
const reminderService = require('../services/reminder.service');
const { sendSuccess, sendError } = require('../utils/response');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    return sendSuccess(res, 'Reminder list retrieved', await reminderService.listOpenReminders());
  } catch (error) {
    next(error);
  }
});

router.post('/:id/done', async (req, res, next) => {
  try {
    const found = await reminderService.completeReminder(req.params.id);
    if (!found) return sendError(res, 'Reminder not found', 404, 'NOT_FOUND');
    return sendSuccess(res, 'Reminder marked done');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
