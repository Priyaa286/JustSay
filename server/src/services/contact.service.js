const prisma = require('../config/prisma');
const { normalizePhoneNumber } = require('../utils/phone');

const getCustomerContact = async (customerId) => {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: {
      id: true,
      name: true,
      phoneNumber: true,
      normalizedPhoneNumber: true,
      whatsappConsentStatus: true,
      whatsappConsentAt: true,
      whatsappConsentSource: true,
      whatsappOptedOutAt: true,
      preferredLanguage: true
    }
  });

  if (!customer) {
    const err = new Error(`Customer with ID ${customerId} not found.`);
    err.statusCode = 404;
    throw err;
  }

  return customer;
};

const updateCustomerContact = async (customerId, payload) => {
  const existing = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!existing) {
    const err = new Error(`Customer with ID ${customerId} not found.`);
    err.statusCode = 404;
    throw err;
  }

  const updateData = {};
  let nextNormalizedPhone = existing.normalizedPhoneNumber;

  if (payload.phoneNumber === null) {
    updateData.phoneNumber = null;
    updateData.normalizedPhoneNumber = null;
    nextNormalizedPhone = null;
    if (!payload.whatsappConsentStatus) {
      updateData.whatsappConsentStatus = 'NOT_PROVIDED';
    }
  } else if (typeof payload.phoneNumber === 'string') {
    const normalized = normalizePhoneNumber(payload.phoneNumber);
    // Prevent associating one customer's number with another customer
    const conflict = await prisma.customer.findFirst({
      where: {
        normalizedPhoneNumber: normalized.normalizedPhoneNumber,
        id: { not: customerId }
      }
    });
    if (conflict) {
      const err = new Error(`This phone number is already associated with another customer (${conflict.name}).`);
      err.statusCode = 409;
      err.errorCode = 'PHONE_ALREADY_IN_USE';
      err.isPublic = true;
      throw err;
    }
    updateData.phoneNumber = normalized.phoneNumber;
    updateData.normalizedPhoneNumber = normalized.normalizedPhoneNumber;
    nextNormalizedPhone = normalized.normalizedPhoneNumber;
    if (!payload.whatsappConsentStatus && existing.whatsappConsentStatus === 'NOT_PROVIDED') {
      updateData.whatsappConsentStatus = 'NOT_OPTED_IN';
    }
  }

  if (payload.whatsappConsentStatus) {
    if (payload.whatsappConsentStatus === 'OPTED_IN') {
      if (!nextNormalizedPhone) {
        const err = new Error('Cannot set OPTED_IN without a valid phone number.');
        err.statusCode = 400;
        err.errorCode = 'PHONE_REQUIRED_FOR_OPT_IN';
        err.isPublic = true;
        throw err;
      }
      updateData.whatsappConsentStatus = 'OPTED_IN';
      updateData.whatsappConsentAt = new Date();
      updateData.whatsappConsentSource = payload.whatsappConsentSource || 'SHOPKEEPER_CONFIRMED';
      updateData.whatsappOptedOutAt = null;
    } else if (payload.whatsappConsentStatus === 'OPTED_OUT') {
      updateData.whatsappConsentStatus = 'OPTED_OUT';
      updateData.whatsappOptedOutAt = new Date();
    } else {
      updateData.whatsappConsentStatus = payload.whatsappConsentStatus;
    }
  }

  if (payload.preferredLanguage !== undefined) {
    updateData.preferredLanguage = payload.preferredLanguage;
  }

  return await prisma.customer.update({
    where: { id: customerId },
    data: updateData,
    select: {
      id: true,
      name: true,
      phoneNumber: true,
      normalizedPhoneNumber: true,
      whatsappConsentStatus: true,
      whatsappConsentAt: true,
      whatsappConsentSource: true,
      whatsappOptedOutAt: true,
      preferredLanguage: true
    }
  });
};

module.exports = {
  getCustomerContact,
  updateCustomerContact
};
