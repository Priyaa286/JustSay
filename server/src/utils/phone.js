/**
 * Normalizes Indian and international phone numbers for WhatsApp Click-to-Chat (digits only, no '+').
 * Defaults 10-digit Indian mobile numbers to country code 91.
 */
const normalizePhoneNumber = (rawPhone) => {
  if (!rawPhone || typeof rawPhone !== 'string') {
    const err = new Error('Phone number must be a non-empty string.');
    err.statusCode = 400;
    err.errorCode = 'INVALID_PHONE_NUMBER';
    err.isPublic = true;
    throw err;
  }

  const trimmed = rawPhone.trim();
  let digits = trimmed.replace(/[\s\-().+]/g, '');

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Indian 11-digit with leading 0 (e.g. 09876543210)
  if (/^0[6-9]\d{9}$/.test(digits)) {
    digits = '91' + digits.slice(1);
  } else if (/^[6-9]\d{9}$/.test(digits)) {
    // Standard 10-digit Indian mobile number
    digits = '91' + digits;
  }

  // Validate international E.164 digit length (10-15 digits, cannot start with 0)
  if (!/^[1-9]\d{9,14}$/.test(digits)) {
    const err = new Error('Invalid phone number format. Provide a valid 10-digit Indian or international number.');
    err.statusCode = 400;
    err.errorCode = 'INVALID_PHONE_NUMBER';
    err.isPublic = true;
    throw err;
  }

  return {
    phoneNumber: trimmed,
    normalizedPhoneNumber: digits
  };
};

module.exports = {
  normalizePhoneNumber
};
