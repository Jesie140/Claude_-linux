#!/usr/bin/env node

/**
 * Cross-platform credential storage for Claude Code.
 *
 * Linux:   Uses secret-tool (libsecret/GNOME Keyring), falls back to encrypted file
 * macOS:   Uses macOS Keychain via 'security' CLI
 * Windows: Uses Windows Credential Manager via 'cmdkey'
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const platform = require('./platform');

const SERVICE_NAME = 'claude-code';
const ACCOUNT_NAME = 'api-key';

// --- Linux: libsecret via secret-tool ---

function linuxHasSecretTool() {
  try {
    execSync('which secret-tool', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function linuxStoreSecret(key) {
  execSync(
    `echo -n "${key}" | secret-tool store --label="Claude Code API Key" service ${SERVICE_NAME} account ${ACCOUNT_NAME}`,
    { stdio: 'ignore' }
  );
}

function linuxGetSecret() {
  try {
    const result = execSync(
      `secret-tool lookup service ${SERVICE_NAME} account ${ACCOUNT_NAME}`,
      { encoding: 'utf-8' }
    );
    return result.trim() || null;
  } catch {
    return null;
  }
}

function linuxDeleteSecret() {
  try {
    execSync(
      `secret-tool clear service ${SERVICE_NAME} account ${ACCOUNT_NAME}`,
      { stdio: 'ignore' }
    );
  } catch {
    // Ignore if not found
  }
}

// --- macOS: Keychain ---

function macStoreSecret(key) {
  execSync(
    `security add-generic-password -U -s "${SERVICE_NAME}" -a "${ACCOUNT_NAME}" -w "${key}"`,
    { stdio: 'ignore' }
  );
}

function macGetSecret() {
  try {
    const result = execSync(
      `security find-generic-password -s "${SERVICE_NAME}" -a "${ACCOUNT_NAME}" -w`,
      { encoding: 'utf-8' }
    );
    return result.trim() || null;
  } catch {
    return null;
  }
}

function macDeleteSecret() {
  try {
    execSync(
      `security delete-generic-password -s "${SERVICE_NAME}" -a "${ACCOUNT_NAME}"`,
      { stdio: 'ignore' }
    );
  } catch {}
}

// --- Windows: Credential Manager ---

function winStoreSecret(key) {
  execSync(
    `cmdkey /generic:${SERVICE_NAME} /user:${ACCOUNT_NAME} /pass:${key}`,
    { stdio: 'ignore' }
  );
}

function winGetSecret() {
  try {
    const result = execSync(`cmdkey /list:${SERVICE_NAME}`, { encoding: 'utf-8' });
    return result.includes(SERVICE_NAME) ? '[stored]' : null;
  } catch {
    return null;
  }
}

function winDeleteSecret() {
  try {
    execSync(`cmdkey /delete:${SERVICE_NAME}`, { stdio: 'ignore' });
  } catch {}
}

// --- File-based fallback (encrypted with machine-specific key) ---

function getFileStorePath() {
  return path.join(platform.getDataDir(), 'credentials.enc');
}

function getMachineKey() {
  // Derive a key from machine-specific information
  const machineId = (() => {
    try {
      return fs.readFileSync('/etc/machine-id', 'utf-8').trim();
    } catch {
      try {
        return fs.readFileSync('/var/lib/dbus/machine-id', 'utf-8').trim();
      } catch {
        return require('os').hostname() + require('os').userInfo().username;
      }
    }
  })();

  return crypto.createHash('sha256').update(machineId + SERVICE_NAME).digest();
}

function fileStoreSecret(key) {
  const machineKey = getMachineKey();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', machineKey, iv);
  let encrypted = cipher.update(key, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const storePath = getFileStorePath();
  fs.mkdirSync(path.dirname(storePath), { recursive: true });
  fs.writeFileSync(storePath, JSON.stringify({ iv: iv.toString('hex'), data: encrypted }), {
    mode: 0o600,
  });
}

function fileGetSecret() {
  try {
    const storePath = getFileStorePath();
    const content = JSON.parse(fs.readFileSync(storePath, 'utf-8'));
    const machineKey = getMachineKey();
    const iv = Buffer.from(content.iv, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', machineKey, iv);
    let decrypted = decipher.update(content.data, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch {
    return null;
  }
}

function fileDeleteSecret() {
  try {
    fs.unlinkSync(getFileStorePath());
  } catch {}
}

// --- Public API ---

async function storeApiKey(apiKey) {
  if (platform.isLinux()) {
    if (linuxHasSecretTool()) {
      linuxStoreSecret(apiKey);
    } else {
      console.warn('Warning: secret-tool not found. Using encrypted file storage.');
      console.warn('Install libsecret-tools for keyring-based storage.');
      fileStoreSecret(apiKey);
    }
  } else if (platform.isMacOS()) {
    macStoreSecret(apiKey);
  } else if (platform.isWindows()) {
    winStoreSecret(apiKey);
  } else {
    fileStoreSecret(apiKey);
  }
}

async function getApiKey() {
  // Check environment variable first
  if (process.env.ANTHROPIC_API_KEY) {
    return process.env.ANTHROPIC_API_KEY;
  }

  if (platform.isLinux()) {
    if (linuxHasSecretTool()) {
      return linuxGetSecret();
    }
    return fileGetSecret();
  } else if (platform.isMacOS()) {
    return macGetSecret();
  } else if (platform.isWindows()) {
    return winGetSecret();
  }
  return fileGetSecret();
}

async function deleteApiKey() {
  if (platform.isLinux()) {
    if (linuxHasSecretTool()) {
      linuxDeleteSecret();
    }
    fileDeleteSecret();
  } else if (platform.isMacOS()) {
    macDeleteSecret();
  } else if (platform.isWindows()) {
    winDeleteSecret();
  } else {
    fileDeleteSecret();
  }
}

module.exports = {
  storeApiKey,
  getApiKey,
  deleteApiKey,
};
