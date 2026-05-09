const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const whatsappService = require('../services/whatsapp.service');

const getStatus = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Status fetched',
    data: whatsappService.getStatus()
  });
});

module.exports = {
  getStatus
};
