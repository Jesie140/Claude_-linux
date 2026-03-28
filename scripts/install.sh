#!/usr/bin/env bash
set -euo pipefail

# Claude Code Linux Installer
# Installs Claude Code CLI with proper Linux integration

INSTALL_DIR="${INSTALL_DIR:-/usr/local}"
BIN_DIR="${INSTALL_DIR}/bin"
LIB_DIR="${INSTALL_DIR}/lib/claude-code"
SHELL_INTEGRATION_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/claude-code/shell"
DESKTOP_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
ICON_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor/256x256/apps"
COMPLETION_DIR_BASH="/etc/bash_completion.d"
COMPLETION_DIR_ZSH="${XDG_DATA_HOME:-$HOME/.local/share}/zsh/site-functions"
COMPLETION_DIR_FISH="${XDG_CONFIG_HOME:-$HOME/.config}/fish/completions"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

info()  { echo -e "${BLUE}[INFO]${NC}  $*"; }
ok()    { echo -e "${GREEN}[OK]${NC}    $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC}  $*"; }
error() { echo -e "${RED}[ERROR]${NC} $*" >&2; }

# ── Pre-flight checks ──────────────────────────────────────────────

check_platform() {
  if [[ "$(uname -s)" != "Linux" ]]; then
    error "This installer is for Linux only."
    error "For macOS, use:  brew install claude-code"
    error "For Windows, use: winget install claude-code"
    exit 1
  fi
  ok "Platform: Linux ($(uname -m))"
}

check_node() {
  if ! command -v node &>/dev/null; then
    error "Node.js is not installed. Claude Code requires Node.js >= 18."
    echo ""
    info "Install Node.js using your package manager:"
    if command -v apt-get &>/dev/null; then
      echo "  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -"
      echo "  sudo apt-get install -y nodejs"
    elif command -v dnf &>/dev/null; then
      echo "  sudo dnf install nodejs"
    elif command -v pacman &>/dev/null; then
      echo "  sudo pacman -S nodejs npm"
    elif command -v zypper &>/dev/null; then
      echo "  sudo zypper install nodejs20"
    fi
    exit 1
  fi

  NODE_VERSION=$(node -v | sed 's/v//' | cut -d. -f1)
  if [[ "$NODE_VERSION" -lt 18 ]]; then
    error "Node.js >= 18 is required (found v$(node -v))."
    exit 1
  fi
  ok "Node.js $(node -v)"
}

check_permissions() {
  if [[ "$INSTALL_DIR" == "/usr/local" ]] && [[ $EUID -ne 0 ]]; then
    warn "Installing to ${INSTALL_DIR} requires root privileges."
    warn "Re-run with sudo, or set INSTALL_DIR to a user-writable path:"
    echo "  INSTALL_DIR=\$HOME/.local ./scripts/install.sh"
    exit 1
  fi
}

# ── Installation ────────────────────────────────────────────────────

install_files() {
  info "Installing Claude Code to ${LIB_DIR}..."
  mkdir -p "${LIB_DIR}" "${BIN_DIR}"

  cp -r src/ "${LIB_DIR}/"
  cp package.json "${LIB_DIR}/"

  # Create launcher script
  cat > "${BIN_DIR}/claude" << 'LAUNCHER'
#!/usr/bin/env bash
exec node "/usr/local/lib/claude-code/src/cli.js" "$@"
LAUNCHER
  # Fix the path in the launcher
  sed -i "s|/usr/local/lib/claude-code|${LIB_DIR}|g" "${BIN_DIR}/claude"
  chmod +x "${BIN_DIR}/claude"

  ok "Installed binary to ${BIN_DIR}/claude"
}

install_shell_integration() {
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

  info "Installing shell integrations..."

  # Bash
  if [[ -d "$(dirname "$COMPLETION_DIR_BASH")" ]]; then
    if [[ -w "$COMPLETION_DIR_BASH" ]] || [[ $EUID -eq 0 ]]; then
      cp "${SCRIPT_DIR}/shell-integration/claude.bash" "$COMPLETION_DIR_BASH/claude" 2>/dev/null || true
      ok "Bash completions installed"
    fi
  fi

  # Zsh
  mkdir -p "$COMPLETION_DIR_ZSH"
  cp "${SCRIPT_DIR}/shell-integration/claude.zsh" "$COMPLETION_DIR_ZSH/_claude" 2>/dev/null || true
  ok "Zsh completions installed"

  # Fish
  mkdir -p "$COMPLETION_DIR_FISH"
  cp "${SCRIPT_DIR}/shell-integration/claude.fish" "$COMPLETION_DIR_FISH/claude.fish" 2>/dev/null || true
  ok "Fish completions installed"
}

install_desktop_entry() {
  info "Installing desktop entry..."
  mkdir -p "$DESKTOP_DIR"

  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
  cp "${SCRIPT_DIR}/desktop/claude-code.desktop" "$DESKTOP_DIR/" 2>/dev/null || true

  # Update desktop database if available
  if command -v update-desktop-database &>/dev/null; then
    update-desktop-database "$DESKTOP_DIR" 2>/dev/null || true
  fi

  ok "Desktop entry installed"
}

install_dependencies() {
  info "Checking optional dependencies..."

  if ! command -v secret-tool &>/dev/null; then
    warn "secret-tool not found. API keys will use encrypted file storage."
    warn "For keyring integration, install:"
    if command -v apt-get &>/dev/null; then
      echo "  sudo apt-get install libsecret-tools"
    elif command -v dnf &>/dev/null; then
      echo "  sudo dnf install libsecret"
    elif command -v pacman &>/dev/null; then
      echo "  sudo pacman -S libsecret"
    fi
  else
    ok "secret-tool available for secure credential storage"
  fi
}

# ── Main ────────────────────────────────────────────────────────────

main() {
  echo ""
  echo "╔═══════════════════════════════════════╗"
  echo "║     Claude Code Linux Installer       ║"
  echo "╚═══════════════════════════════════════╝"
  echo ""

  check_platform
  check_node
  check_permissions
  install_files
  install_shell_integration
  install_desktop_entry
  install_dependencies

  echo ""
  ok "Claude Code has been installed successfully!"
  echo ""
  info "Get started:"
  echo "  claude --help        Show available commands"
  echo "  claude auth login    Authenticate with your API key"
  echo "  claude info          Show system information"
  echo ""
}

main "$@"
