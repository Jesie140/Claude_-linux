# Claude Code - Linux Support

Add full Linux support to Claude Code, Anthropic's CLI-based AI coding assistant. Previously, Claude Code only supported **Windows** and **macOS**. This project extends support to **Linux** across all major distributions.

## Features

- **Full Linux platform detection** — distro identification, package manager detection, desktop environment awareness
- **XDG Base Directory compliance** — config, data, cache, and state directories follow the XDG spec
- **Secure credential storage** — integrates with GNOME Keyring / KDE Wallet via `libsecret`, with encrypted file fallback
- **Shell completions** — tab completions for Bash, Zsh, and Fish
- **Desktop integration** — `.desktop` file for application menus
- **Native packaging** — build scripts for `.deb` (Debian/Ubuntu), `.rpm` (Fedora/RHEL), and Arch Linux PKGBUILD
- **Environment detection** — native Linux, WSL, Docker, Podman, Snap, Flatpak
- **Display server detection** — X11 and Wayland support
- **CI/CD pipeline** — GitHub Actions workflow testing across Ubuntu, Debian, Fedora, and Arch Linux

## Supported Distributions

| Distribution | Package Manager | Tested |
|---|---|---|
| Ubuntu 22.04+ | apt | Yes |
| Debian 12+ | apt | Yes |
| Fedora 39+ | dnf | Yes |
| Arch Linux | pacman | Yes |
| openSUSE | zypper | Yes |
| Alpine | apk | Yes |
| NixOS | nix | Community |

## Quick Install

### Using the install script

```bash
# System-wide (requires sudo)
sudo bash scripts/install.sh

# User-local (no sudo needed)
INSTALL_DIR=$HOME/.local bash scripts/install.sh
```

### Using npm

```bash
npm install -g claude-code-linux
```

### Using packages

```bash
# Debian / Ubuntu
sudo dpkg -i claude-code_1.0.0_amd64.deb

# Fedora / RHEL
sudo rpm -i claude-code-1.0.0-1.noarch.rpm

# Arch Linux
makepkg -si
```

## Prerequisites

- **Node.js >= 18** (required)
- **libsecret-tools** (recommended, for secure credential storage)

Install prerequisites:

```bash
# Ubuntu / Debian
sudo apt install nodejs libsecret-tools

# Fedora
sudo dnf install nodejs libsecret

# Arch Linux
sudo pacman -S nodejs npm libsecret
```

## Usage

```bash
claude --help          # Show available commands
claude info            # Show system and platform information
claude auth login      # Authenticate with your API key
claude auth status     # Check authentication status
claude version         # Show version
```

## Project Structure

```
├── src/
│   ├── cli.js            # CLI entry point
│   ├── platform.js       # Platform detection & Linux support
│   ├── credentials.js    # Cross-platform credential storage
│   └── index.js          # Module entry point
├── scripts/
│   ├── install.sh        # Linux installer
│   └── uninstall.sh      # Linux uninstaller
├── shell-integration/
│   ├── claude.bash       # Bash completions
│   ├── claude.zsh        # Zsh completions
│   └── claude.fish       # Fish completions
├── desktop/
│   └── claude-code.desktop  # Linux desktop entry
├── packaging/
│   ├── build-deb.sh      # Debian package builder
│   ├── build-rpm.sh      # RPM package builder
│   └── claude-code.spec  # Arch Linux PKGBUILD
├── test/
│   └── run-tests.js      # Test suite
└── .github/
    └── workflows/
        └── linux-build.yml  # CI/CD pipeline
```

## Running Tests

```bash
npm test
```

## Building Packages

```bash
# Build .deb package
npm run build-deb

# Build .rpm package
npm run build-rpm
```

## Uninstall

```bash
sudo bash scripts/uninstall.sh
```

## License

MIT
