const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const baileysToolboxService = require('../services/baileysToolbox.service');

const getCapabilities = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Baileys capabilities fetched',
    data: baileysToolboxService.getCapabilities()
  });
});

const executeAction = asyncHandler(async (req, res) => {
  const result = await baileysToolboxService.execute(req.body.action, req.body.params || {});

  return sendSuccess(res, {
    message: 'Baileys action executed',
    data: {
      action: req.body.action,
      result
    }
  });
});

module.exports = {
  getCapabilities,
  executeAction
};
