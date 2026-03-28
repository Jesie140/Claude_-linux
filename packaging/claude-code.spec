# Arch Linux PKGBUILD for Claude Code

pkgname=claude-code
pkgver=1.0.0
pkgrel=1
pkgdesc="Claude Code - AI-powered coding assistant by Anthropic"
arch=('any')
url="https://github.com/anthropics/claude-code"
license=('MIT')
depends=('nodejs>=18')
optdepends=('libsecret: for keyring-based credential storage')
source=("${pkgname}-${pkgver}.tar.gz")
sha256sums=('SKIP')

package() {
  cd "${srcdir}/${pkgname}-${pkgver}"

  install -dm755 "${pkgdir}/usr/local/lib/${pkgname}"
  cp -r src "${pkgdir}/usr/local/lib/${pkgname}/"
  cp package.json "${pkgdir}/usr/local/lib/${pkgname}/"

  install -Dm755 /dev/stdin "${pkgdir}/usr/local/bin/claude" << 'EOF'
#!/usr/bin/env bash
exec node /usr/local/lib/claude-code/src/cli.js "$@"
EOF

  install -Dm644 shell-integration/claude.bash "${pkgdir}/etc/bash_completion.d/claude"
  install -Dm644 shell-integration/claude.zsh "${pkgdir}/usr/share/zsh/site-functions/_claude"
  install -Dm644 shell-integration/claude.fish "${pkgdir}/usr/share/fish/vendor_completions.d/claude.fish"
  install -Dm644 desktop/claude-code.desktop "${pkgdir}/usr/share/applications/claude-code.desktop"
}
