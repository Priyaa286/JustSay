const express = require('express');
const reminderController = require('../controllers/reminder.controller');
const { validatePrepareReminder, validateUpdateReminder } = require('../validators/reminder.validator');

const router = express.Router();

router.post('/prepare', validatePrepareReminder, reminderController.prepareReminder);
router.get('/', reminderController.getReminders);
router.get('/due', reminderController.getDueReminders);
router.get('/:id', reminderController.getReminderById);
router.patch('/:id', validateUpdateReminder, reminderController.updateReminder);
router.post('/:id/whatsapp-link', reminderController.generateWhatsappLink);
router.post('/:id/cancel', reminderController.cancelReminder);

module.exports = router;
