/**
 * Free WhatsApp Click-to-Chat URL generator.
 * Never sends messages automatically and never uses paid WhatsApp Cloud APIs.
 */
const generateWhatsappClickToChatUrl = ({ normalizedPhoneNumber, messageText }) => {
  if (!normalizedPhoneNumber || !/^[1-9]\d{9,14}$/.test(normalizedPhoneNumber)) {
    const err = new Error('Valid normalized international phone number is required.');
    err.statusCode = 400;
    err.errorCode = 'INVALID_PHONE_NUMBER';
    err.isPublic = true;
    throw err;
  }
  if (!messageText || typeof messageText !== 'string' || messageText.trim().length === 0) {
    const err = new Error('Reminder message text is required.');
    err.statusCode = 400;
    err.errorCode = 'MESSAGE_REQUIRED';
    err.isPublic = true;
    throw err;
  }

  return `https://wa.me/${normalizedPhoneNumber}?text=${encodeURIComponent(messageText.trim())}`;
};

module.exports = {
  generateWhatsappClickToChatUrl
};
