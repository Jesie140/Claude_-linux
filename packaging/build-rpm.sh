#!/usr/bin/env bash
set -euo pipefail

# Build an RPM package for Claude Code (Fedora/RHEL/openSUSE)

VERSION="${VERSION:-1.0.0}"
RELEASE="${RELEASE:-1}"
PKG_NAME="claude-code"

echo "Building ${PKG_NAME}-${VERSION}-${RELEASE}.rpm..."

# Create rpmbuild structure
RPMBUILD_DIR="$(mktemp -d)/rpmbuild"
mkdir -p "${RPMBUILD_DIR}"/{BUILD,RPMS,SOURCES,SPECS,SRPMS}

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Create tarball
TAR_DIR="${RPMBUILD_DIR}/SOURCES/${PKG_NAME}-${VERSION}"
mkdir -p "${TAR_DIR}"
cp -r "${SCRIPT_DIR}/src" "${TAR_DIR}/"
cp "${SCRIPT_DIR}/package.json" "${TAR_DIR}/"
cp -r "${SCRIPT_DIR}/shell-integration" "${TAR_DIR}/"
cp -r "${SCRIPT_DIR}/desktop" "${TAR_DIR}/"

(cd "${RPMBUILD_DIR}/SOURCES" && tar czf "${PKG_NAME}-${VERSION}.tar.gz" "${PKG_NAME}-${VERSION}")

# Create spec file
cat > "${RPMBUILD_DIR}/SPECS/${PKG_NAME}.spec" << EOF
Name:           ${PKG_NAME}
Version:        ${VERSION}
Release:        ${RELEASE}%{?dist}
Summary:        Claude Code - AI-powered coding assistant

License:        MIT
URL:            https://github.com/anthropics/claude-code
Source0:        %{name}-%{version}.tar.gz

Requires:       nodejs >= 18
Recommends:     libsecret

BuildArch:      noarch

%description
Claude Code is a CLI tool by Anthropic that brings AI-powered
coding assistance directly to your terminal. It supports
code generation, debugging, refactoring, and more.

%prep
%setup -q

%install
mkdir -p %{buildroot}/usr/local/lib/%{name}
mkdir -p %{buildroot}/usr/local/bin
mkdir -p %{buildroot}/etc/bash_completion.d
mkdir -p %{buildroot}/usr/share/zsh/site-functions
mkdir -p %{buildroot}/usr/share/applications

cp -r src %{buildroot}/usr/local/lib/%{name}/
cp package.json %{buildroot}/usr/local/lib/%{name}/

# Launcher script
cat > %{buildroot}/usr/local/bin/claude << 'LAUNCHER'
#!/usr/bin/env bash
exec node /usr/local/lib/claude-code/src/cli.js "\$@"
LAUNCHER
chmod 755 %{buildroot}/usr/local/bin/claude

# Shell completions
cp shell-integration/claude.bash %{buildroot}/etc/bash_completion.d/claude
cp shell-integration/claude.zsh %{buildroot}/usr/share/zsh/site-functions/_claude

# Desktop entry
cp desktop/claude-code.desktop %{buildroot}/usr/share/applications/

%files
/usr/local/bin/claude
/usr/local/lib/%{name}/
/etc/bash_completion.d/claude
/usr/share/zsh/site-functions/_claude
/usr/share/applications/claude-code.desktop

%post
if command -v update-desktop-database &>/dev/null; then
  update-desktop-database /usr/share/applications 2>/dev/null || true
fi
echo "Claude Code installed. Run 'claude --help' to get started."
EOF

# Build
rpmbuild --define "_topdir ${RPMBUILD_DIR}" -bb "${RPMBUILD_DIR}/SPECS/${PKG_NAME}.spec"

# Copy result
find "${RPMBUILD_DIR}/RPMS" -name "*.rpm" -exec cp {} "${SCRIPT_DIR}/" \;

echo "RPM package built successfully."

# Cleanup
rm -rf "$(dirname "${RPMBUILD_DIR}")"
