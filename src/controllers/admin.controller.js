const QRCode = require('qrcode');

const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../utils/errors');
const { sendSuccess } = require('../utils/response');
const { timingSafeEqualText } = require('../middleware/adminAuth.middleware');
const whatsappService = require('../services/whatsapp.service');
const sessionService = require('../services/session.service');
const { renderAdminPage } = require('../views/admin.view');

const showAdminPage = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(renderAdminPage());
};

const login = asyncHandler(async (req, res) => {
  if (!req.body?.password || !timingSafeEqualText(req.body.password, env.adminPassword)) {
    throw new AppError('Invalid admin password', 401);
  }

  return sendSuccess(res, {
    message: 'Admin authenticated'
  });
});

const getAdminStatus = asyncHandler(async (req, res) => {
  const status = whatsappService.getStatus();
  const latestQr = whatsappService.getLatestQr();
  let qrImage = null;

  if (latestQr) {
    qrImage = await QRCode.toDataURL(latestQr, {
      margin: 1,
      width: 320
    });
  }

  return sendSuccess(res, {
    message: 'Admin status fetched',
    data: {
      ...status,
      qrImage
    }
  });
});

const sendAdminMessage = asyncHandler(async (req, res) => {
  const result = await whatsappService.sendText(req.body.phone, req.body.message);

  return sendSuccess(res, {
    message: 'Message sent',
    data: {
      to: result.to,
      messageId: result.messageId
    }
  });
});

const getSessionInfo = asyncHandler(async (req, res) => {
  const [stats, backups] = await Promise.all([
    sessionService.getSessionStats(),
    sessionService.listBackups()
  ]);

  return sendSuccess(res, {
    message: 'Session info fetched',
    data: {
      stats,
      backups
    }
  });
});

const backupSession = asyncHandler(async (req, res) => {
  const backup = await sessionService.createBackup('manual');

  return sendSuccess(res, {
    message: 'Session backup created',
    data: {
      backup
    }
  });
});

const restoreSession = asyncHandler(async (req, res) => {
  const result = await sessionService.restoreBackup(req.body.name);

  return sendSuccess(res, {
    message: 'Session backup restored. Restart app from hPanel.',
    data: result
  });
});

module.exports = {
  showAdminPage,
  login,
  getAdminStatus,
  sendAdminMessage,
  getSessionInfo,
  backupSession,
  restoreSession
};
