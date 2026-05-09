const { Router } = require('express');

const { requireApiKey } = require('../middleware/apiKey.middleware');
const { requireAdminPassword } = require('../middleware/adminAuth.middleware');
const { sendOtp, verifyOtp } = require('../controllers/otp.controller');
const { sendMessage } = require('../controllers/message.controller');
const { getStatus } = require('../controllers/status.controller');
const { getCapabilities, executeAction } = require('../controllers/baileys.controller');
const { showDocs, showBaileysDocs } = require('../controllers/docs.controller');
const {
  showAdminPage,
  login,
  getAdminStatus,
  sendAdminMessage,
  getSessionInfo,
  backupSession,
  restoreSession
} = require('../controllers/admin.controller');
const { sendSuccess } = require('../utils/response');

const router = Router();

router.get('/', showAdminPage);
router.get('/health', (req, res) => {
  return sendSuccess(res, {
    message: 'WhatsApp OTP backend is running'
  });
});
router.get('/docs', showDocs);
router.get('/docs/baileys', showBaileysDocs);

router.post('/admin/api/login', login);
router.get('/admin/api/status', requireAdminPassword, getAdminStatus);
router.post('/admin/api/send-message', requireAdminPassword, sendAdminMessage);
router.get('/admin/api/baileys/capabilities', requireAdminPassword, getCapabilities);
router.post('/admin/api/baileys/action', requireAdminPassword, executeAction);
router.get('/admin/api/session', requireAdminPassword, getSessionInfo);
router.post('/admin/api/session/backup', requireAdminPassword, backupSession);
router.post('/admin/api/session/restore', requireAdminPassword, restoreSession);

router.use(requireApiKey);

router.get('/status', getStatus);
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);
router.post('/send-message', sendMessage);
router.get('/baileys/capabilities', getCapabilities);
router.post('/baileys/action', executeAction);

module.exports = router;
