#!/usr/bin/env node

/**
 * Platform detection and Linux-specific support for Claude Code.
 *
 * Previously only Windows (win32) and macOS (darwin) were supported.
 * This module adds full Linux support including:
 * - Distribution detection (Ubuntu, Fedora, Arch, Debian, etc.)
 * - Package manager detection (apt, dnf, pacman, zypper, etc.)
 * - XDG Base Directory compliance
 * - Desktop environment detection
 * - Keyring/credential storage integration
 */

const os = require('os');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const SUPPORTED_PLATFORMS = ['linux', 'darwin', 'win32'];

function getPlatform() {
  return os.platform();
}

function getArch() {
  return os.arch();
}

function isLinux() {
  return getPlatform() === 'linux';
}

function isMacOS() {
  return getPlatform() === 'darwin';
}

function isWindows() {
  return getPlatform() === 'win32';
}

function isPlatformSupported() {
  return SUPPORTED_PLATFORMS.includes(getPlatform());
}

/**
 * Detect the Linux distribution by reading /etc/os-release.
 * Returns an object with id, name, version, and prettyName.
 */
function getLinuxDistro() {
  if (!isLinux()) return null;

  const osReleasePaths = ['/etc/os-release', '/usr/lib/os-release'];
  let content = null;

  for (const p of osReleasePaths) {
    try {
      content = fs.readFileSync(p, 'utf-8');
      break;
    } catch {
      continue;
    }
  }

  if (!content) {
    return { id: 'unknown', name: 'Unknown Linux', version: '', prettyName: 'Linux' };
  }

  const fields = {};
  for (const line of content.split('\n')) {
    const match = line.match(/^(\w+)=(.*)$/);
    if (match) {
      let value = match[2].trim();
      if (value.startsWith('"') && value.endsWith('"')) {
        value = value.slice(1, -1);
      }
      fields[match[1]] = value;
    }
  }

  return {
    id: fields.ID || 'unknown',
    name: fields.NAME || 'Linux',
    version: fields.VERSION_ID || '',
    prettyName: fields.PRETTY_NAME || fields.NAME || 'Linux',
  };
}

/**
 * Detect the available package manager on the system.
 */
function getPackageManager() {
  if (!isLinux()) return null;

  const managers = [
    { name: 'apt', cmd: 'apt-get' },
    { name: 'dnf', cmd: 'dnf' },
    { name: 'yum', cmd: 'yum' },
    { name: 'pacman', cmd: 'pacman' },
    { name: 'zypper', cmd: 'zypper' },
    { name: 'apk', cmd: 'apk' },
    { name: 'nix', cmd: 'nix-env' },
    { name: 'snap', cmd: 'snap' },
    { name: 'flatpak', cmd: 'flatpak' },
  ];

  for (const mgr of managers) {
    try {
      execSync(`which ${mgr.cmd}`, { stdio: 'ignore' });
      return mgr.name;
    } catch {
      continue;
    }
  }

  return null;
}

/**
 * Get XDG-compliant directories for Linux, falling back to
 * platform-appropriate defaults for macOS and Windows.
 */
function getConfigDir() {
  if (isLinux()) {
    return process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config', 'claude-code');
  }
  if (isMacOS()) {
    return path.join(os.homedir(), 'Library', 'Application Support', 'claude-code');
  }
  // Windows
  return path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'claude-code');
}

function getDataDir() {
  if (isLinux()) {
    return process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share', 'claude-code');
  }
  if (isMacOS()) {
    return path.join(os.homedir(), 'Library', 'Application Support', 'claude-code');
  }
  return path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'claude-code');
}

function getCacheDir() {
  if (isLinux()) {
    return process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache', 'claude-code');
  }
  if (isMacOS()) {
    return path.join(os.homedir(), 'Library', 'Caches', 'claude-code');
  }
  return path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'claude-code', 'Cache');
}

function getStateDir() {
  if (isLinux()) {
    return process.env.XDG_STATE_HOME || path.join(os.homedir(), '.local', 'state', 'claude-code');
  }
  return getDataDir();
}

/**
 * Detect the current desktop environment (Linux-specific).
 */
function getDesktopEnvironment() {
  if (!isLinux()) return null;

  const de = process.env.XDG_CURRENT_DESKTOP || process.env.DESKTOP_SESSION || '';
  const deLower = de.toLowerCase();

  if (deLower.includes('gnome')) return 'gnome';
  if (deLower.includes('kde') || deLower.includes('plasma')) return 'kde';
  if (deLower.includes('xfce')) return 'xfce';
  if (deLower.includes('mate')) return 'mate';
  if (deLower.includes('cinnamon')) return 'cinnamon';
  if (deLower.includes('lxde') || deLower.includes('lxqt')) return 'lxde';
  if (deLower.includes('i3') || deLower.includes('sway')) return 'wm';
  if (de) return de;
  return 'unknown';
}

/**
 * Detect the display server protocol (X11 or Wayland).
 */
function getDisplayServer() {
  if (!isLinux()) return null;

  const waylandDisplay = process.env.WAYLAND_DISPLAY;
  if (waylandDisplay) return 'wayland';

  const display = process.env.DISPLAY;
  if (display) return 'x11';

  return 'tty';
}

/**
 * Detect the available credential/secret storage backend.
 */
function getCredentialBackend() {
  if (!isLinux()) return null;

  const backends = [
    { name: 'secret-tool', cmd: 'secret-tool' },
    { name: 'gnome-keyring', cmd: 'gnome-keyring-daemon' },
    { name: 'kwallet', cmd: 'kwallet-query' },
    { name: 'pass', cmd: 'pass' },
  ];

  for (const backend of backends) {
    try {
      execSync(`which ${backend.cmd}`, { stdio: 'ignore' });
      return backend.name;
    } catch {
      continue;
    }
  }

  return 'file';
}

/**
 * Check if running inside a container or WSL.
 */
function getLinuxEnvironment() {
  if (!isLinux()) return 'native';

  // Check WSL
  try {
    const version = fs.readFileSync('/proc/version', 'utf-8');
    if (version.toLowerCase().includes('microsoft')) return 'wsl';
  } catch {}

  // Check container
  try {
    const cgroup = fs.readFileSync('/proc/1/cgroup', 'utf-8');
    if (cgroup.includes('docker')) return 'docker';
    if (cgroup.includes('lxc')) return 'lxc';
  } catch {}

  if (fs.existsSync('/.dockerenv')) return 'docker';
  if (process.env.container === 'podman') return 'podman';
  if (process.env.SNAP) return 'snap';
  if (process.env.FLATPAK_ID) return 'flatpak';

  return 'native';
}

/**
 * Get a full system info summary.
 */
function getSystemInfo() {
  const info = {
    platform: getPlatform(),
    arch: getArch(),
    supported: isPlatformSupported(),
    nodeVersion: process.version,
    dirs: {
      config: getConfigDir(),
      data: getDataDir(),
      cache: getCacheDir(),
      state: getStateDir(),
    },
  };

  if (isLinux()) {
    info.linux = {
      distro: getLinuxDistro(),
      packageManager: getPackageManager(),
      desktop: getDesktopEnvironment(),
      displayServer: getDisplayServer(),
      credentialBackend: getCredentialBackend(),
      environment: getLinuxEnvironment(),
    };
  }

  return info;
}

/**
 * Ensure all required directories exist.
 */
function ensureDirectories() {
  const dirs = [getConfigDir(), getDataDir(), getCacheDir(), getStateDir()];
  for (const dir of dirs) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

module.exports = {
  getPlatform,
  getArch,
  isLinux,
  isMacOS,
  isWindows,
  isPlatformSupported,
  getLinuxDistro,
  getPackageManager,
  getConfigDir,
  getDataDir,
  getCacheDir,
  getStateDir,
  getDesktopEnvironment,
  getDisplayServer,
  getCredentialBackend,
  getLinuxEnvironment,
  getSystemInfo,
  ensureDirectories,
};
