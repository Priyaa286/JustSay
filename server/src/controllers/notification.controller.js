const notificationService = require('../services/notification.service');
const { sendSuccess } = require('../utils/response');

const getAllNotifications = async (req, res, next) => {
  try {
    const notifications = await notificationService.getAllNotifications();
    return sendSuccess(res, 'Notifications retrieved successfully', notifications, 200);
  } catch (error) {
    next(error);
  }
};

const getCustomerNotifications = async (req, res, next) => {
  try {
    const notifications = await notificationService.getCustomerNotifications(req.params.customerId);
    return sendSuccess(res, 'Customer notifications retrieved successfully', notifications, 200);
  } catch (error) {
    next(error);
  }
};

const getNotificationById = async (req, res, next) => {
  try {
    const notification = await notificationService.getNotificationById(req.params.id);
    return sendSuccess(res, 'Notification retrieved successfully', notification, 200);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllNotifications,
  getCustomerNotifications,
  getNotificationById
};
