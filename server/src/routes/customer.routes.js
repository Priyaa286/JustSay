const express = require('express');
const customerController = require('../controllers/customer.controller');
const { validateCreateCustomer } = require('../validators/customer.validator');
const { validateUpdateContact } = require('../validators/contact.validator');

const router = express.Router();

router.get('/', customerController.getAllCustomers);
router.get('/resolve', customerController.resolveCustomer);
router.get('/:id/contact', customerController.getCustomerContact);
router.patch('/:id/contact', validateUpdateContact, customerController.updateCustomerContact);
router.get('/:id', customerController.getCustomerById);
router.post('/confirm-with-transaction', customerController.createCustomerWithTransaction);
router.post('/', validateCreateCustomer, customerController.createCustomer);

module.exports = router;
