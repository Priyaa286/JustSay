const reminderService = require('../services/reminder.service');
const { sendSuccess } = require('../utils/response');

const prepareReminder = async (req, res, next) => {
  try {
    const result = await reminderService.prepareReminder(req.validatedBody);
    return sendSuccess(res, 'Reminder prepared successfully', result, 201);
  } catch (error) {
    next(error);
  }
};

const getReminders = async (req, res, next) => {
  try {
    const reminders = await reminderService.getReminders();
    return sendSuccess(res, 'Reminders retrieved successfully', reminders, 200);
  } catch (error) {
    next(error);
  }
};

const getDueReminders = async (req, res, next) => {
  try {
    const reminders = await reminderService.getDueReminders();
    return sendSuccess(res, 'Due reminders retrieved successfully', reminders, 200);
  } catch (error) {
    next(error);
  }
};

const getReminderById = async (req, res, next) => {
  try {
    const reminder = await reminderService.getReminderById(req.params.id);
    return sendSuccess(res, 'Reminder retrieved successfully', reminder, 200);
  } catch (error) {
    next(error);
  }
};

const updateReminder = async (req, res, next) => {
  try {
    const updated = await reminderService.updateReminder(req.params.id, req.validatedBody);
    return sendSuccess(res, 'Reminder updated successfully', updated, 200);
  } catch (error) {
    next(error);
  }
};

const cancelReminder = async (req, res, next) => {
  try {
    const cancelled = await reminderService.cancelReminder(req.params.id);
    return sendSuccess(res, 'Reminder cancelled successfully', cancelled, 200);
  } catch (error) {
    next(error);
  }
};

const generateWhatsappLink = async (req, res, next) => {
  try {
    const result = await reminderService.generateReminderWhatsappLink(req.params.id);
    return sendSuccess(res, 'WhatsApp Click-to-Chat link generated', result, 200);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  prepareReminder,
  getReminders,
  getDueReminders,
  getReminderById,
  updateReminder,
  cancelReminder,
  generateWhatsappLink
};
