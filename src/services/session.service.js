const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

const env = require('../config/env');
const logger = require('../utils/logger');
const { AppError } = require('../utils/errors');

let backupTimer = null;
let lockTimer = null;

const resolveWorkspacePath = (target) => path.resolve(process.cwd(), target);

const sessionPath = () => resolveWorkspacePath(env.sessionDir);
const backupPath = () => resolveWorkspacePath(env.sessionBackupDir);
const lockPath = () => path.join(sessionPath(), '.wa-session.lock');

const ensureDirs = async () => {
  await fs.mkdir(sessionPath(), { recursive: true });
  await fs.mkdir(backupPath(), { recursive: true });
};

const exists = async (target) => {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
};

const listFiles = async (dir) => {
  if (!await exists(dir)) {
    return [];
  }

  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await listFiles(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  return files;
};

const readJsonFile = async (target) => {
  try {
    return JSON.parse(await fs.readFile(target, 'utf8'));
  } catch {
    return null;
  }
};

const isProcessRunning = (pid) => {
  if (!pid || !Number.isInteger(Number(pid))) {
    return false;
  }

  try {
    process.kill(Number(pid), 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
};

const lockAgeMs = (lock) => {
  if (!lock?.updatedAt) {
    return Number.POSITIVE_INFINITY;
  }

  const updatedAt = new Date(lock.updatedAt).getTime();
  if (!Number.isFinite(updatedAt)) {
    return Number.POSITIVE_INFINITY;
  }

  return Date.now() - updatedAt;
};

const getSessionLockInfo = async () => {
  await ensureDirs();

  const lock = await readJsonFile(lockPath());
  if (!lock) {
    return {
      enabled: env.sessionLockEnabled,
      active: false,
      path: lockPath()
    };
  }

  const processRunning = isProcessRunning(lock.pid);
  const stale = lockAgeMs(lock) > env.sessionLockStaleMinutes * 60 * 1000;

  return {
    enabled: env.sessionLockEnabled,
    active: processRunning && !stale,
    stale,
    processRunning,
    path: lockPath(),
    pid: lock.pid || null,
    hostname: lock.hostname || null,
    startedAt: lock.startedAt || null,
    updatedAt: lock.updatedAt || null
  };
};

const writeCurrentLock = async (startedAt = new Date().toISOString()) => {
  const lock = {
    pid: process.pid,
    hostname: os.hostname(),
    startedAt,
    updatedAt: new Date().toISOString()
  };

  await fs.writeFile(lockPath(), JSON.stringify(lock, null, 2));
  return lock;
};

const startLockHeartbeat = (startedAt) => {
  if (lockTimer) {
    clearInterval(lockTimer);
  }

  const intervalMs = Math.max(30_000, Math.min(120_000, env.sessionLockStaleMinutes * 60 * 1000 / 3));
  lockTimer = setInterval(() => {
    writeCurrentLock(startedAt).catch((error) => {
      logger.warn({ error }, 'Failed to refresh WhatsApp session lock');
    });
  }, intervalMs);

  lockTimer.unref();
};

const acquireSessionLock = async () => {
  await ensureDirs();

  if (!env.sessionLockEnabled) {
    return {
      enabled: false,
      active: false,
      path: lockPath()
    };
  }

  const existing = await readJsonFile(lockPath());
  const staleAfterMs = env.sessionLockStaleMinutes * 60 * 1000;

  if (existing?.pid && Number(existing.pid) !== process.pid) {
    const processRunning = isProcessRunning(existing.pid);
    const stale = lockAgeMs(existing) > staleAfterMs;

    if (processRunning && !stale) {
      throw new AppError('WhatsApp session is locked by another running process', 423, {
        lock: {
          pid: existing.pid,
          hostname: existing.hostname || null,
          startedAt: existing.startedAt || null,
          updatedAt: existing.updatedAt || null,
          path: lockPath()
        }
      });
    }

    logger.warn({
      pid: existing.pid,
      stale,
      processRunning
    }, 'Replacing stale WhatsApp session lock');
  }

  const startedAt = existing?.pid === process.pid && existing.startedAt
    ? existing.startedAt
    : new Date().toISOString();
  const lock = await writeCurrentLock(startedAt);
  startLockHeartbeat(lock.startedAt);

  return {
    enabled: true,
    active: true,
    path: lockPath(),
    ...lock
  };
};

const releaseSessionLock = async () => {
  if (lockTimer) {
    clearInterval(lockTimer);
    lockTimer = null;
  }

  if (!env.sessionLockEnabled) {
    return;
  }

  const existing = await readJsonFile(lockPath());
  if (!existing || Number(existing.pid) !== process.pid) {
    return;
  }

  await fs.rm(lockPath(), { force: true });
};

const getSessionStats = async () => {
  await ensureDirs();

  const files = await listFiles(sessionPath());
  const authFiles = files.filter((file) => path.basename(file) !== '.wa-session.lock');
  let totalBytes = 0;
  let latestMtime = null;

  for (const file of authFiles) {
    const stat = await fs.stat(file);
    totalBytes += stat.size;

    if (!latestMtime || stat.mtime > latestMtime) {
      latestMtime = stat.mtime;
    }
  }

  return {
    sessionDir: env.sessionDir,
    absoluteSessionDir: sessionPath(),
    backupDir: env.sessionBackupDir,
    absoluteBackupDir: backupPath(),
    fileCount: authFiles.length,
    totalBytes,
    latestModifiedAt: latestMtime ? latestMtime.toISOString() : null,
    backupEnabled: env.sessionBackupEnabled,
    backupIntervalMinutes: env.sessionBackupIntervalMinutes,
    backupKeep: env.sessionBackupKeep,
    lock: await getSessionLockInfo()
  };
};

const backupName = () => {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  return `sessions-${stamp}`;
};

const listBackups = async () => {
  await ensureDirs();

  const entries = await fs.readdir(backupPath(), { withFileTypes: true });
  const backups = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith('sessions-')) {
      continue;
    }

    const fullPath = path.join(backupPath(), entry.name);
    const files = await listFiles(fullPath);
    let totalBytes = 0;

    for (const file of files) {
      totalBytes += (await fs.stat(file)).size;
    }

    const stat = await fs.stat(fullPath);
    backups.push({
      name: entry.name,
      path: fullPath,
      createdAt: stat.birthtime.toISOString(),
      modifiedAt: stat.mtime.toISOString(),
      fileCount: files.length,
      totalBytes
    });
  }

  backups.sort((a, b) => b.name.localeCompare(a.name));
  return backups;
};

const pruneBackups = async () => {
  const backups = await listBackups();
  const stale = backups.slice(env.sessionBackupKeep);

  for (const backup of stale) {
    await fs.rm(backup.path, { recursive: true, force: true });
    logger.info({ backup: backup.name }, 'Pruned old session backup');
  }
};

const createBackup = async (reason = 'manual') => {
  await ensureDirs();

  const files = await listFiles(sessionPath());
  if (!files.length) {
    throw new AppError('No session files found to backup', 404);
  }

  const destination = path.join(backupPath(), backupName());
  await fs.cp(sessionPath(), destination, {
    recursive: true,
    force: true
  });
  await fs.rm(path.join(destination, '.wa-session.lock'), { force: true });

  await pruneBackups();

  const backups = await listBackups();
  const current = backups.find((backup) => backup.path === destination) || {
    name: path.basename(destination),
    path: destination
  };

  logger.info({ backup: current.name, reason }, 'Session backup created');
  return current;
};

const restoreBackup = async (name) => {
  if (!name || !/^sessions-[a-zA-Z0-9._-]+$/.test(name)) {
    throw new AppError('Valid backup name is required', 400);
  }

  await ensureDirs();

  const source = path.join(backupPath(), name);
  if (!await exists(source)) {
    throw new AppError('Session backup not found', 404);
  }

  const currentFiles = await listFiles(sessionPath());
  if (currentFiles.length) {
    await createBackup('before-restore');
  }

  await fs.rm(sessionPath(), { recursive: true, force: true });
  await fs.mkdir(sessionPath(), { recursive: true });
  await fs.cp(source, sessionPath(), {
    recursive: true,
    force: true
  });
  await fs.rm(lockPath(), { force: true });

  logger.warn({ backup: name }, 'Session backup restored. Restart the app to reconnect with restored session.');

  return {
    restored: true,
    backup: name,
    restartRequired: true
  };
};

const startAutoBackup = () => {
  if (!env.sessionBackupEnabled || backupTimer) {
    return;
  }

  const intervalMs = Math.max(1, env.sessionBackupIntervalMinutes) * 60 * 1000;

  backupTimer = setInterval(() => {
    createBackup('scheduled').catch((error) => {
      if (error.statusCode === 404) {
        logger.debug('Skipped scheduled session backup because session is empty');
        return;
      }

      logger.warn({ error }, 'Scheduled session backup failed');
    });
  }, intervalMs);

  backupTimer.unref();
};

const stopAutoBackup = () => {
  if (!backupTimer) {
    return;
  }

  clearInterval(backupTimer);
  backupTimer = null;
};

module.exports = {
  ensureDirs,
  getSessionLockInfo,
  acquireSessionLock,
  releaseSessionLock,
  getSessionStats,
  listBackups,
  createBackup,
  restoreBackup,
  startAutoBackup,
  stopAutoBackup
};
