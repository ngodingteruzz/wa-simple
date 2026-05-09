const { Router } = require('express');

const { requireApiKey } = require('../middleware/apiKey.middleware');
const { sendOtp, verifyOtp } = require('../controllers/otp.controller');
const { sendMessage } = require('../controllers/message.controller');
const { getStatus } = require('../controllers/status.controller');
const { sendSuccess } = require('../utils/response');

const router = Router();

router.get('/', (req, res) => {
  return sendSuccess(res, {
    message: 'WhatsApp OTP backend is running'
  });
});

router.use(requireApiKey);

router.get('/status', getStatus);
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);
router.post('/send-message', sendMessage);

module.exports = router;
