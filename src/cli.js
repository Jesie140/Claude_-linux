#!/usr/bin/env node

/**
 * Claude Code CLI entry point with Linux support.
 */

const platform = require('./platform');
const credentials = require('./credentials');

const VERSION = '1.0.0';

function printBanner() {
  console.log(`
  ╔═══════════════════════════════════════╗
  ║         Claude Code CLI v${VERSION}        ║
  ║      Now with Linux support! 🐧       ║
  ╚═══════════════════════════════════════╝
  `);
}

function printSystemInfo() {
  const info = platform.getSystemInfo();
  console.log('System Information:');
  console.log(`  Platform:     ${info.platform} (${info.arch})`);
  console.log(`  Node.js:      ${info.nodeVersion}`);
  console.log(`  Config dir:   ${info.dirs.config}`);
  console.log(`  Data dir:     ${info.dirs.data}`);
  console.log(`  Cache dir:    ${info.dirs.cache}`);

  if (info.linux) {
    console.log('\nLinux Details:');
    console.log(`  Distribution: ${info.linux.distro.prettyName}`);
    console.log(`  Package Mgr:  ${info.linux.packageManager || 'none detected'}`);
    console.log(`  Desktop:      ${info.linux.desktop || 'none'}`);
    console.log(`  Display:      ${info.linux.displayServer || 'none'}`);
    console.log(`  Credentials:  ${info.linux.credentialBackend || 'file-based'}`);
    console.log(`  Environment:  ${info.linux.environment}`);
  }
}

function printUsage() {
  console.log(`
Usage: claude [command] [options]

Commands:
  info          Show system and platform information
  auth login    Authenticate with Anthropic API
  auth logout   Remove stored credentials
  auth status   Show authentication status
  config        Show configuration
  help          Show this help message
  version       Show version

Options:
  --help, -h    Show help
  --version, -v Show version
  `);
}

async function handleAuth(subcommand) {
  switch (subcommand) {
    case 'login': {
      const readline = require('readline');
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      const apiKey = await new Promise((resolve) => {
        rl.question('Enter your Anthropic API key: ', (answer) => {
          rl.close();
          resolve(answer.trim());
        });
      });
      if (!apiKey) {
        console.error('Error: API key cannot be empty.');
        process.exit(1);
      }
      await credentials.storeApiKey(apiKey);
      console.log('API key stored successfully.');
      break;
    }
    case 'logout':
      await credentials.deleteApiKey();
      console.log('Credentials removed.');
      break;
    case 'status': {
      const key = await credentials.getApiKey();
      if (key) {
        console.log(`Authenticated (key ending in ...${key.slice(-4)})`);
      } else {
        console.log('Not authenticated. Run: claude auth login');
      }
      break;
    }
    default:
      console.error(`Unknown auth command: ${subcommand}`);
      printUsage();
      process.exit(1);
  }
}

async function main() {
  if (!platform.isPlatformSupported()) {
    console.error(`Error: Unsupported platform "${platform.getPlatform()}".`);
    console.error('Claude Code supports Linux, macOS, and Windows.');
    process.exit(1);
  }

  // Ensure directories exist
  platform.ensureDirectories();

  const args = process.argv.slice(2);
  const command = args[0];

  switch (command) {
    case 'info':
      printBanner();
      printSystemInfo();
      break;
    case 'auth':
      await handleAuth(args[1]);
      break;
    case 'config':
      console.log(`Configuration directory: ${platform.getConfigDir()}`);
      break;
    case 'version':
    case '--version':
    case '-v':
      console.log(`claude-code v${VERSION}`);
      break;
    case 'help':
    case '--help':
    case '-h':
    case undefined:
      printBanner();
      printUsage();
      break;
    default:
      console.error(`Unknown command: ${command}`);
      printUsage();
      process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
