#!/usr/bin/env bash
set -euo pipefail

# Build a .deb package for Claude Code (Debian/Ubuntu)

VERSION="${VERSION:-1.0.0}"
ARCH="${ARCH:-amd64}"
PKG_NAME="claude-code"
BUILD_DIR="$(mktemp -d)"
PKG_DIR="${BUILD_DIR}/${PKG_NAME}_${VERSION}_${ARCH}"

echo "Building ${PKG_NAME}_${VERSION}_${ARCH}.deb..."

# Create directory structure
mkdir -p "${PKG_DIR}/DEBIAN"
mkdir -p "${PKG_DIR}/usr/local/lib/claude-code"
mkdir -p "${PKG_DIR}/usr/local/bin"
mkdir -p "${PKG_DIR}/etc/bash_completion.d"
mkdir -p "${PKG_DIR}/usr/share/zsh/vendor-completions"
mkdir -p "${PKG_DIR}/usr/share/applications"

# Control file
cat > "${PKG_DIR}/DEBIAN/control" << EOF
Package: ${PKG_NAME}
Version: ${VERSION}
Section: devel
Priority: optional
Architecture: ${ARCH}
Depends: nodejs (>= 18)
Recommends: libsecret-tools
Maintainer: Anthropic <support@anthropic.com>
Description: Claude Code - AI-powered coding assistant
 Claude Code is a CLI tool by Anthropic that brings AI-powered
 coding assistance directly to your terminal. It supports
 code generation, debugging, refactoring, and more.
Homepage: https://github.com/anthropics/claude-code
EOF

# Post-install script
cat > "${PKG_DIR}/DEBIAN/postinst" << 'EOF'
#!/bin/bash
set -e
if command -v update-desktop-database &>/dev/null; then
  update-desktop-database /usr/share/applications 2>/dev/null || true
fi
echo "Claude Code installed successfully. Run 'claude --help' to get started."
EOF
chmod 755 "${PKG_DIR}/DEBIAN/postinst"

# Copy files
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cp -r "${SCRIPT_DIR}/src" "${PKG_DIR}/usr/local/lib/claude-code/"
cp "${SCRIPT_DIR}/package.json" "${PKG_DIR}/usr/local/lib/claude-code/"

# Create launcher
cat > "${PKG_DIR}/usr/local/bin/claude" << 'LAUNCHER'
#!/usr/bin/env bash
exec node /usr/local/lib/claude-code/src/cli.js "$@"
LAUNCHER
chmod 755 "${PKG_DIR}/usr/local/bin/claude"

# Shell completions
cp "${SCRIPT_DIR}/shell-integration/claude.bash" "${PKG_DIR}/etc/bash_completion.d/claude"
cp "${SCRIPT_DIR}/shell-integration/claude.zsh" "${PKG_DIR}/usr/share/zsh/vendor-completions/_claude"

# Desktop entry
cp "${SCRIPT_DIR}/desktop/claude-code.desktop" "${PKG_DIR}/usr/share/applications/"

# Build the package
dpkg-deb --build "${PKG_DIR}"
cp "${PKG_DIR}.deb" "${SCRIPT_DIR}/"

echo "Package built: ${PKG_NAME}_${VERSION}_${ARCH}.deb"

# Cleanup
rm -rf "${BUILD_DIR}"
