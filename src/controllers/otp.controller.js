const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { normalizeIndonesianPhone, maskPhone } = require('../utils/phone');
const logger = require('../utils/logger');
const otpService = require('../services/otp.service');
const whatsappService = require('../services/whatsapp.service');

const sendOtp = asyncHandler(async (req, res) => {
  const phone = normalizeIndonesianPhone(req.body.phone);
  const otp = otpService.createOtp(phone);
  const text = `Kode OTP Anda: ${otp}. Berlaku 5 menit.`;

  try {
    await whatsappService.sendText(phone, text);
  } catch (error) {
    otpService.deleteOtp(phone);
    throw error;
  }

  logger.info({ phone: maskPhone(phone) }, 'OTP sent');

  return sendSuccess(res, {
    message: 'OTP sent',
    data: {
      otp: 'hidden'
    }
  });
});

const verifyOtp = asyncHandler(async (req, res) => {
  const phone = normalizeIndonesianPhone(req.body.phone);

  otpService.verifyOtp(phone, req.body.otp);
  logger.info({ phone: maskPhone(phone) }, 'OTP verified');

  return sendSuccess(res, {
    message: 'OTP verified',
    data: {
      verified: true
    }
  });
});

module.exports = {
  sendOtp,
  verifyOtp
};
