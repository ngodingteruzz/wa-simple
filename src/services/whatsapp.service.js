const path = require('node:path');
const fs = require('node:fs/promises');

const env = require('../config/env');
const { AppError } = require('../utils/errors');
const logger = require('../utils/logger');
const { normalizeIndonesianPhone } = require('../utils/phone');
const sessionService = require('./session.service');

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
    this.nextReconnectAt = null;
    this.lastOpenAt = null;
    this.lastDisconnectAt = null;
    this.connectStartedAt = null;
    this.unstableDisconnects = 0;
    this.connectionHistory = [];
    this.stableTimer = null;
    this.isConnecting = false;
    this.manualStop = false;
    this.sessionLock = null;
    this.currentConnectionOpened = false;
  }

  async connect() {
    if (this.isConnecting || this.manualStop) {
      return;
    }

    this.isConnecting = true;
    this.connectStartedAt = Date.now();
    this.currentConnectionOpened = false;
    this.status = this.status === 'reconnecting' ? 'reconnecting' : 'connecting';

    try {
      this.sessionLock = await sessionService.acquireSessionLock();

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
      const isLockError = error instanceof AppError && error.statusCode === 423;
      this.status = isLockError ? 'locked' : 'error';
      this.sessionLock = isLockError ? error.details?.lock || null : this.sessionLock;
      this.lastDisconnectAt = Date.now();
      this.lastDisconnectReason = {
        message: error.message,
        at: new Date().toISOString(),
        hint: isLockError
          ? 'Ada proses Node.js lain yang masih memakai folder session yang sama. Stop proses lama dari hPanel sebelum restart.'
          : 'Gagal inisialisasi koneksi WhatsApp. Cek logs untuk detail error.',
        details: error.details || null
      };
      this.recordConnectionEvent(this.status, this.lastDisconnectReason);
      logger.error({ error }, 'WhatsApp connection initialization failed');

      this.scheduleReconnect(
        isLockError ? env.reconnectCooldownMs : undefined,
        isLockError ? 'locked' : 'reconnecting'
      );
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
      this.recordConnectionEvent('qr', { at: new Date().toISOString() });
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
      this.lastOpenAt = Date.now();
      this.lastDisconnectAt = null;
      this.currentConnectionOpened = true;
      this.clearReconnectTimer();
      this.clearStableTimer();
      this.scheduleStableReset();
      this.recordConnectionEvent('open', {
        at: new Date(this.lastOpenAt).toISOString(),
        user: this.user
      });
      logger.info({ user: this.user }, 'WhatsApp connected');
    }

    if (connection === 'close') {
      this.clearStableTimer();

      if (this.manualStop) {
        this.sock = null;
        this.user = null;
        this.qrAvailable = false;
        this.latestQr = null;
        this.status = 'stopped';
        return;
      }

      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const message = lastDisconnect?.error?.message || 'Connection closed';
      const disconnectName = this.getDisconnectName(statusCode);
      const loggedOut = statusCode === this.DisconnectReason?.loggedOut;
      const connectionReplaced = statusCode === this.DisconnectReason?.connectionReplaced;
      const referenceAt = this.currentConnectionOpened ? this.lastOpenAt : this.connectStartedAt;
      const uptimeMs = referenceAt ? Date.now() - referenceAt : null;
      const unstable = !loggedOut
        && uptimeMs !== null
        && uptimeMs < env.reconnectStableAfterMs;

      this.sock = null;
      this.user = null;
      this.qrAvailable = false;
      this.latestQr = null;
      this.lastDisconnectAt = Date.now();
      this.status = loggedOut ? 'logged_out' : connectionReplaced ? 'connection_replaced' : 'close';

      if (unstable) {
        this.unstableDisconnects += 1;
      } else {
        this.unstableDisconnects = 0;
        this.reconnectAttempts = 0;
      }

      this.lastDisconnectReason = {
        statusCode,
        name: disconnectName,
        message,
        at: new Date(this.lastDisconnectAt).toISOString(),
        uptimeMs,
        unstable,
        unstableDisconnects: this.unstableDisconnects,
        hint: this.getDisconnectHint(statusCode)
      };
      this.recordConnectionEvent('close', this.lastDisconnectReason);

      logger.warn({
        statusCode,
        disconnectName,
        message,
        loggedOut,
        connectionReplaced,
        unstable,
        unstableDisconnects: this.unstableDisconnects
      }, 'WhatsApp disconnected');

      if (loggedOut) {
        logger.warn('WhatsApp session is logged out. Delete the session folder and restart to scan a new QR.');
        return;
      }

      if (connectionReplaced && !env.reconnectOnConnectionReplaced) {
        logger.warn('WhatsApp connection was replaced. Reconnect is paused to avoid a reconnect loop. Stop duplicate processes, then restart the app.');
        return;
      }

      if (this.unstableDisconnects >= env.reconnectUnstableThreshold) {
        this.scheduleReconnect(env.reconnectCooldownMs, 'cooldown');
        return;
      }

      this.scheduleReconnect();
    }
  }

  scheduleReconnect(delayOverrideMs, nextStatus = 'reconnecting') {
    if (this.manualStop) {
      return;
    }

    if (this.reconnectTimer) {
      return;
    }

    this.status = nextStatus;

    const delay = Number.isFinite(delayOverrideMs)
      ? delayOverrideMs
      : Math.min(
        env.reconnectBaseDelayMs * (2 ** this.reconnectAttempts),
        env.reconnectMaxDelayMs
      );

    this.reconnectAttempts += 1;
    this.nextReconnectAt = new Date(Date.now() + delay).toISOString();
    logger.info({
      delay,
      attempt: this.reconnectAttempts,
      status: nextStatus,
      nextReconnectAt: this.nextReconnectAt
    }, 'Scheduling WhatsApp reconnect');

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.nextReconnectAt = null;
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
    this.nextReconnectAt = null;
  }

  clearStableTimer() {
    if (!this.stableTimer) {
      return;
    }

    clearTimeout(this.stableTimer);
    this.stableTimer = null;
  }

  scheduleStableReset() {
    this.stableTimer = setTimeout(() => {
      if (this.status !== 'open') {
        return;
      }

      this.reconnectAttempts = 0;
      this.unstableDisconnects = 0;
      logger.info('WhatsApp connection is stable');
    }, env.reconnectStableAfterMs);

    this.stableTimer.unref();
  }

  getDisconnectName(statusCode) {
    if (statusCode === undefined || statusCode === null) {
      return 'unknown';
    }

    const match = Object.entries(this.DisconnectReason || {})
      .find(([, value]) => value === statusCode);

    return match ? match[0] : String(statusCode);
  }

  getDisconnectHint(statusCode) {
    const name = this.getDisconnectName(statusCode);

    const hints = {
      badSession: 'Session rusak atau tidak valid. Backup dulu bila perlu, lalu hapus folder sessions dan scan QR ulang.',
      connectionClosed: 'Koneksi tertutup. Bot akan reconnect otomatis dengan backoff.',
      connectionLost: 'Koneksi internet/server putus. Bot akan reconnect otomatis.',
      connectionReplaced: 'Session dipakai koneksi lain. Biasanya ada dua proses Node.js aktif dengan folder sessions yang sama.',
      timedOut: 'Koneksi WhatsApp timeout. Bot akan reconnect otomatis.',
      loggedOut: 'WhatsApp logout dari perangkat tertaut. Hapus folder sessions dan scan QR ulang.',
      restartRequired: 'Baileys meminta restart koneksi. Bot akan reconnect otomatis.',
      multideviceMismatch: 'Mode/device session tidak cocok. Hapus folder sessions dan scan QR ulang.',
      forbidden: 'WhatsApp menolak session ini. Cek nomor, device link, dan session.',
      unavailableService: 'Layanan WhatsApp sementara tidak tersedia.'
    };

    return hints[name] || 'Cek logs untuk detail disconnect Baileys.';
  }

  recordConnectionEvent(type, details = {}) {
    this.connectionHistory.unshift({
      type,
      at: new Date().toISOString(),
      ...details
    });

    this.connectionHistory = this.connectionHistory.slice(0, 20);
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
      unstableDisconnects: this.unstableDisconnects,
      nextReconnectAt: this.nextReconnectAt,
      lastOpenAt: this.lastOpenAt ? new Date(this.lastOpenAt).toISOString() : null,
      lastDisconnectAt: this.lastDisconnectAt ? new Date(this.lastDisconnectAt).toISOString() : null,
      process: {
        pid: process.pid,
        uptimeSeconds: Math.round(process.uptime())
      },
      sessionLock: this.sessionLock,
      lastDisconnectReason: this.lastDisconnectReason,
      connectionHistory: this.connectionHistory
    };
  }

  getLatestQr() {
    return this.latestQr;
  }

  stop() {
    this.manualStop = true;
    this.clearReconnectTimer();
    this.clearStableTimer();

    if (this.sock) {
      this.sock.end(new Error('Server shutdown')).catch((error) => {
        logger.warn({ error }, 'Failed to close WhatsApp socket cleanly');
      });
      this.sock = null;
    }

    this.status = 'stopped';
    sessionService.releaseSessionLock().catch((error) => {
      logger.warn({ error }, 'Failed to release WhatsApp session lock');
    });
  }
}

module.exports = new WhatsAppService();
