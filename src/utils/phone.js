const { AppError } = require('./errors');

const normalizeIndonesianPhone = (phone) => {
  if (phone === undefined || phone === null) {
    throw new AppError('phone is required', 400);
  }

  let normalized = String(phone).trim();
  normalized = normalized.replace(/[+\s().-]/g, '');

  if (normalized.startsWith('08')) {
    normalized = `62${normalized.slice(1)}`;
  } else if (normalized.startsWith('8')) {
    normalized = `62${normalized}`;
  }

  if (!/^628\d{8,13}$/.test(normalized)) {
    throw new AppError('phone must be a valid Indonesian mobile number', 400);
  }

  return normalized;
};

const maskPhone = (phone) => {
  if (!phone || phone.length < 8) {
    return phone;
  }

  return `${phone.slice(0, 5)}****${phone.slice(-3)}`;
};

module.exports = {
  normalizeIndonesianPhone,
  maskPhone
};
