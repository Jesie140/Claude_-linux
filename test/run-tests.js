#!/usr/bin/env node

/**
 * Test suite for Claude Code Linux support.
 */

const assert = require('assert');
const path = require('path');
const os = require('os');

const platform = require('../src/platform');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.log(`  ✗ ${name}`);
    console.log(`    ${err.message}`);
    failed++;
  }
}

// ── Platform detection ─────────────────────────────────────────────

console.log('\nPlatform Detection:');

test('getPlatform returns a string', () => {
  assert.strictEqual(typeof platform.getPlatform(), 'string');
});

test('getArch returns a string', () => {
  assert.strictEqual(typeof platform.getArch(), 'string');
});

test('isPlatformSupported returns true on supported platforms', () => {
  assert.strictEqual(platform.isPlatformSupported(), true);
});

test('exactly one of isLinux/isMacOS/isWindows is true', () => {
  const results = [platform.isLinux(), platform.isMacOS(), platform.isWindows()];
  const trueCount = results.filter(Boolean).length;
  assert.strictEqual(trueCount, 1, `Expected exactly 1 true, got ${trueCount}`);
});

// ── Directory paths ────────────────────────────────────────────────

console.log('\nDirectory Paths:');

test('getConfigDir returns a non-empty string', () => {
  const dir = platform.getConfigDir();
  assert.strictEqual(typeof dir, 'string');
  assert.ok(dir.length > 0);
});

test('getDataDir returns a non-empty string', () => {
  const dir = platform.getDataDir();
  assert.strictEqual(typeof dir, 'string');
  assert.ok(dir.length > 0);
});

test('getCacheDir returns a non-empty string', () => {
  const dir = platform.getCacheDir();
  assert.strictEqual(typeof dir, 'string');
  assert.ok(dir.length > 0);
});

test('getStateDir returns a non-empty string', () => {
  const dir = platform.getStateDir();
  assert.strictEqual(typeof dir, 'string');
  assert.ok(dir.length > 0);
});

if (platform.isLinux()) {
  test('Linux config dir follows XDG spec', () => {
    const dir = platform.getConfigDir();
    assert.ok(
      dir.includes('.config') || dir.includes('XDG'),
      'Config dir should follow XDG'
    );
  });

  test('Linux cache dir follows XDG spec', () => {
    const dir = platform.getCacheDir();
    assert.ok(dir.includes('.cache'), 'Cache dir should follow XDG');
  });
}

// ── Linux-specific ─────────────────────────────────────────────────

if (platform.isLinux()) {
  console.log('\nLinux-Specific:');

  test('getLinuxDistro returns an object with required fields', () => {
    const distro = platform.getLinuxDistro();
    assert.ok(distro !== null);
    assert.ok('id' in distro);
    assert.ok('name' in distro);
    assert.ok('prettyName' in distro);
  });

  test('getPackageManager returns a string or null', () => {
    const pm = platform.getPackageManager();
    assert.ok(pm === null || typeof pm === 'string');
  });

  test('getDesktopEnvironment returns a string', () => {
    const de = platform.getDesktopEnvironment();
    assert.strictEqual(typeof de, 'string');
  });

  test('getDisplayServer returns a string', () => {
    const ds = platform.getDisplayServer();
    assert.strictEqual(typeof ds, 'string');
  });

  test('getLinuxEnvironment returns a string', () => {
    const env = platform.getLinuxEnvironment();
    assert.strictEqual(typeof env, 'string');
    assert.ok(
      ['native', 'wsl', 'docker', 'lxc', 'podman', 'snap', 'flatpak'].includes(env),
      `Unexpected environment: ${env}`
    );
  });

  test('getCredentialBackend returns a string', () => {
    const backend = platform.getCredentialBackend();
    assert.strictEqual(typeof backend, 'string');
  });
}

// ── System info ────────────────────────────────────────────────────

console.log('\nSystem Info:');

test('getSystemInfo returns a complete object', () => {
  const info = platform.getSystemInfo();
  assert.ok('platform' in info);
  assert.ok('arch' in info);
  assert.ok('supported' in info);
  assert.ok('dirs' in info);
  assert.ok('config' in info.dirs);
  assert.ok('data' in info.dirs);
  assert.ok('cache' in info.dirs);
});

test('ensureDirectories does not throw', () => {
  // Should create directories without error
  platform.ensureDirectories();
});

// ── Results ────────────────────────────────────────────────────────

console.log(`\nResults: ${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
