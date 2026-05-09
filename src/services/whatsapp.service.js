const path = require('node:path');
const fs = require('node:fs/promises');

const env = require('../config/env');
const { AppError } = require('../utils/errors');
const logger = require('../utils/logger');
const { normalizeIndonesianPhone } = require('../utils/phone');

let baileysModulePromise = null;

const loadBaileys = async () => {
  if (!baileysModulePromise) {
    baileysModulePromise = import('@whiskeysockets/baileys');
  }

  return baileysModulePromise;
};

class WhatsAppService {
  constructor() {
    this.sock = null;
    this.status = 'idle';
    this.qrAvailable = false;
    this.latestQr = null;
    this.user = null;
    this.lastDisconnectReason = null;
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.isConnecting = false;
  }

  async connect() {
    if (this.isConnecting) {
      return;
    }

    this.isConnecting = true;
    this.status = this.status === 'reconnecting' ? 'reconnecting' : 'connecting';

    try {
      const {
        default: makeWASocket,
        Browsers,
        DisconnectReason,
        fetchLatestBaileysVersion,
        useMultiFileAuthState
      } = await loadBaileys();

      this.DisconnectReason = DisconnectReason;

      const sessionPath = path.resolve(process.cwd(), env.sessionDir);
      await fs.mkdir(sessionPath, { recursive: true });

      const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
      const versionResult = await fetchLatestBaileysVersion();

      if (versionResult.error) {
        logger.warn({ error: versionResult.error }, 'Failed to fetch latest WhatsApp Web version, using Baileys default');
      } else {
        logger.info({ version: versionResult.version, isLatest: versionResult.isLatest }, 'Using WhatsApp Web version');
      }

      const socketOptions = {
        auth: state,
        browser: Browsers.ubuntu(env.whatsappBrowserName),
        logger: logger.baileys,
        markOnlineOnConnect: false,
        printQRInTerminal: true,
        syncFullHistory: false
      };

      if (Array.isArray(versionResult.version)) {
        socketOptions.version = versionResult.version;
      }

      this.sock = makeWASocket(socketOptions);

      this.sock.ev.on('creds.update', saveCreds);
      this.sock.ev.on('connection.update', (update) => this.handleConnectionUpdate(update));
    } catch (error) {
      this.status = 'error';
      this.lastDisconnectReason = error.message;
      logger.error({ error }, 'WhatsApp connection initialization failed');
      this.scheduleReconnect();
    } finally {
      this.isConnecting = false;
    }
  }

  handleConnectionUpdate(update) {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      this.qrAvailable = true;
      this.latestQr = qr;
      this.status = 'qr';
      logger.info('WhatsApp QR is ready. Scan it from WhatsApp Linked Devices.');
    }

    if (connection === 'connecting') {
      this.status = this.status === 'qr' ? 'qr' : 'connecting';
    }

    if (connection === 'open') {
      this.status = 'open';
      this.qrAvailable = false;
      this.latestQr = null;
      this.user = this.sock ? this.sock.user : null;
      this.lastDisconnectReason = null;
      this.reconnectAttempts = 0;
      this.clearReconnectTimer();
      logger.info({ user: this.user }, 'WhatsApp connected');
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const message = lastDisconnect?.error?.message || 'Connection closed';
      const loggedOut = statusCode === this.DisconnectReason?.loggedOut;

      this.sock = null;
      this.user = null;
      this.qrAvailable = false;
      this.latestQr = null;
      this.status = loggedOut ? 'logged_out' : 'close';
      this.lastDisconnectReason = { statusCode, message };

      logger.warn({ statusCode, message, loggedOut }, 'WhatsApp disconnected');

      if (!loggedOut) {
        this.scheduleReconnect();
      } else {
        logger.warn('WhatsApp session is logged out. Delete the session folder and restart to scan a new QR.');
      }
    }
  }

  scheduleReconnect() {
    if (this.reconnectTimer) {
      return;
    }

    this.status = 'reconnecting';

    const delay = Math.min(
      env.reconnectBaseDelayMs * (2 ** this.reconnectAttempts),
      env.reconnectMaxDelayMs
    );

    this.reconnectAttempts += 1;
    logger.info({ delay, attempt: this.reconnectAttempts }, 'Scheduling WhatsApp reconnect');

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect().catch((error) => {
        logger.error({ error }, 'WhatsApp reconnect failed');
        this.scheduleReconnect();
      });
    }, delay);

    this.reconnectTimer.unref();
  }

  clearReconnectTimer() {
    if (!this.reconnectTimer) {
      return;
    }

    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }

  ensureConnected() {
    if (!this.sock || this.status !== 'open') {
      throw new AppError('WhatsApp is not connected. Scan QR or wait for reconnect.', 503, {
        status: this.status
      });
    }
  }

  getSocket({ requireConnected = true } = {}) {
    if (requireConnected) {
      this.ensureConnected();
    } else if (!this.sock) {
      throw new AppError('WhatsApp socket is not initialized yet.', 503, {
        status: this.status
      });
    }

    return this.sock;
  }

  async sendText(phone, message) {
    this.ensureConnected();

    if (!message || typeof message !== 'string' || !message.trim()) {
      throw new AppError('message is required', 400);
    }

    const normalizedPhone = normalizeIndonesianPhone(phone);
    const [waUser] = await this.sock.onWhatsApp(normalizedPhone);

    if (!waUser || !waUser.exists) {
      throw new AppError('Phone number is not registered on WhatsApp', 404);
    }

    const result = await this.sock.sendMessage(waUser.jid, {
      text: message.trim()
    });

    return {
      to: normalizedPhone,
      jid: waUser.jid,
      messageId: result?.key?.id || null
    };
  }

  async sendAnyMessage(jid, content, options = {}) {
    this.ensureConnected();

    if (!jid || typeof jid !== 'string') {
      throw new AppError('jid is required', 400);
    }

    if (!content || typeof content !== 'object') {
      throw new AppError('content object is required', 400);
    }

    const result = await this.sock.sendMessage(jid, content, options);

    return {
      jid,
      messageId: result?.key?.id || null,
      message: result || null
    };
  }

  getStatus() {
    return {
      status: this.status,
      connected: this.status === 'open',
      qrAvailable: this.qrAvailable,
      user: this.user,
      reconnectAttempts: this.reconnectAttempts,
      lastDisconnectReason: this.lastDisconnectReason
    };
  }

  getLatestQr() {
    return this.latestQr;
  }

  stop() {
    this.clearReconnectTimer();

    if (this.sock) {
      this.sock.end(new Error('Server shutdown')).catch((error) => {
        logger.warn({ error }, 'Failed to close WhatsApp socket cleanly');
      });
      this.sock = null;
    }

    this.status = 'stopped';
  }
}

module.exports = new WhatsAppService();
