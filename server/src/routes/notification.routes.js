const express = require('express');
const notificationController = require('../controllers/notification.controller');

const router = express.Router();

router.get('/', notificationController.getAllNotifications);
router.get('/customer/:customerId', notificationController.getCustomerNotifications);
router.get('/:id', notificationController.getNotificationById);

module.exports = router;
