const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { maskPhone } = require('../utils/phone');
const logger = require('../utils/logger');
const whatsappService = require('../services/whatsapp.service');

const sendMessage = asyncHandler(async (req, res) => {
  const result = await whatsappService.sendText(req.body.phone, req.body.message);

  logger.info({ phone: maskPhone(result.to), messageId: result.messageId }, 'Message sent');

  return sendSuccess(res, {
    message: 'Message sent',
    data: {
      to: result.to,
      messageId: result.messageId
    }
  });
});

module.exports = {
  sendMessage
};
