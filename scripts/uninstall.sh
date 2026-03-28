#!/usr/bin/env bash
set -euo pipefail

# Claude Code Linux Uninstaller

INSTALL_DIR="${INSTALL_DIR:-/usr/local}"
BIN_DIR="${INSTALL_DIR}/bin"
LIB_DIR="${INSTALL_DIR}/lib/claude-code"
DESKTOP_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
COMPLETION_DIR_BASH="/etc/bash_completion.d"
COMPLETION_DIR_ZSH="${XDG_DATA_HOME:-$HOME/.local/share}/zsh/site-functions"
COMPLETION_DIR_FISH="${XDG_CONFIG_HOME:-$HOME/.config}/fish/completions"

RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

info()  { echo -e "${BLUE}[INFO]${NC}  $*"; }
ok()    { echo -e "${GREEN}[OK]${NC}    $*"; }
error() { echo -e "${RED}[ERROR]${NC} $*" >&2; }

echo ""
echo "Uninstalling Claude Code..."
echo ""

# Remove binary
if [[ -f "${BIN_DIR}/claude" ]]; then
  rm -f "${BIN_DIR}/claude"
  ok "Removed ${BIN_DIR}/claude"
fi

# Remove library files
if [[ -d "${LIB_DIR}" ]]; then
  rm -rf "${LIB_DIR}"
  ok "Removed ${LIB_DIR}"
fi

# Remove shell completions
rm -f "${COMPLETION_DIR_BASH}/claude" 2>/dev/null || true
rm -f "${COMPLETION_DIR_ZSH}/_claude" 2>/dev/null || true
rm -f "${COMPLETION_DIR_FISH}/claude.fish" 2>/dev/null || true
ok "Removed shell completions"

# Remove desktop entry
rm -f "${DESKTOP_DIR}/claude-code.desktop" 2>/dev/null || true
if command -v update-desktop-database &>/dev/null; then
  update-desktop-database "${DESKTOP_DIR}" 2>/dev/null || true
fi
ok "Removed desktop entry"

echo ""
info "Note: Configuration and credentials were NOT removed."
info "To remove all data, delete:"
echo "  ${XDG_CONFIG_HOME:-$HOME/.config}/claude-code"
echo "  ${XDG_DATA_HOME:-$HOME/.local/share}/claude-code"
echo "  ${XDG_CACHE_HOME:-$HOME/.cache}/claude-code"
echo ""
ok "Claude Code has been uninstalled."
