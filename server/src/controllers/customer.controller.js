const customerService = require('../services/customer.service');
const { sendSuccess } = require('../utils/response');

const getAllCustomers = async (req, res, next) => {
  try {
    const customers = await customerService.getAllCustomers();
    return sendSuccess(res, 'Customers retrieved successfully', customers);
  } catch (error) {
    next(error);
  }
};

const getCustomerById = async (req, res, next) => {
  try {
    const customer = await customerService.getCustomerById(req.params.id);
    return sendSuccess(res, 'Customer retrieved successfully', customer);
  } catch (error) {
    next(error);
  }
};

const createCustomer = async (req, res, next) => {
  try {
    const customer = await customerService.createCustomer(req.body);
    return sendSuccess(res, 'Customer created successfully', customer, 201);
  } catch (error) {
    next(error);
  }
};

const resolveCustomer = async (req, res, next) => {
  try {
    const { person } = req.query;
    const customer = await customerService.resolveCustomerByName(person);
    return sendSuccess(res, 'Customer resolved successfully', customer);
  } catch (error) {
    next(error);
  }
};

const contactService = require('../services/contact.service');
const prisma = require('../config/prisma');
const { normalizePhoneNumber } = require('../utils/phone');
const notificationService = require('../services/notification.service');

const createCustomerWithTransaction = async (req, res, next) => {
  try {
    const { name, nickname, phoneNumber, whatsappConsentStatus, amount, type, item, quantity, transcript } = req.body || {};
    if (!name || typeof name !== 'string' || !name.trim()) {
      const err = new Error('Customer name is required.');
      err.statusCode = 400;
      throw err;
    }
    if (!['CREDIT', 'PAYMENT'].includes(type)) {
      const err = new Error('Transaction type must be CREDIT or PAYMENT.');
      err.statusCode = 400;
      throw err;
    }
    if (typeof amount !== 'number' || amount <= 0) {
      const err = new Error('Amount must be a positive number (in rupees).');
      err.statusCode = 400;
      throw err;
    }

    const amountPaise = Math.round(amount * 100);
    let phoneData = {};
    if (phoneNumber && typeof phoneNumber === 'string' && phoneNumber.trim()) {
      const norm = normalizePhoneNumber(phoneNumber);
      phoneData = {
        phoneNumber: norm.phoneNumber,
        normalizedPhoneNumber: norm.normalizedPhoneNumber,
        whatsappConsentStatus: whatsappConsentStatus === 'OPTED_IN' ? 'OPTED_IN' : 'NOT_OPTED_IN',
        ...(whatsappConsentStatus === 'OPTED_IN' ? { whatsappConsentAt: new Date(), whatsappConsentSource: 'NEW_CUSTOMER_CONFIRM' } : {})
      };
    }

    const result = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.create({
        data: {
          name: name.trim(),
          nickname: nickname ? nickname.trim() : null,
          balance: 0,
          ...phoneData
        }
      });

      const previousBalancePaise = 0;
      const balanceChange = type === 'CREDIT' ? amountPaise : -amountPaise;

      const updatedCustomer = await tx.customer.update({
        where: { id: customer.id },
        data: { balance: { increment: balanceChange } }
      });

      const transaction = await tx.transaction.create({
        data: {
          customerId: customer.id,
          item: item || null,
          quantity: quantity != null ? String(quantity) : null,
          amount: amountPaise,
          type,
          transcript: transcript || null,
          status: 'CONFIRMED',
          confirmed: true
        }
      });

      const notification = await notificationService.createTransactionNotification(tx, {
        transaction,
        customer: updatedCustomer,
        previousBalancePaise,
        newBalancePaise: updatedCustomer.balance
      });

      return { customer: updatedCustomer, transaction, notification };
    });

    return sendSuccess(res, 'Customer and transaction confirmed atomically', result, 201);
  } catch (error) {
    next(error);
  }
};

const getCustomerContact = async (req, res, next) => {
  try {
    const contact = await contactService.getCustomerContact(req.params.id);
    return sendSuccess(res, 'Customer contact retrieved successfully', contact, 200);
  } catch (error) {
    next(error);
  }
};

const updateCustomerContact = async (req, res, next) => {
  try {
    const updated = await contactService.updateCustomerContact(req.params.id, req.validatedBody);
    return sendSuccess(res, 'Customer contact updated successfully', updated, 200);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllCustomers,
  getCustomerById,
  createCustomer,
  resolveCustomer,
  getCustomerContact,
  updateCustomerContact,
  createCustomerWithTransaction
};
