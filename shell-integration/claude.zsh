#compdef claude

# Zsh completion for Claude Code

_claude() {
  local -a commands
  commands=(
    'info:Show system and platform information'
    'auth:Manage authentication'
    'config:Show configuration'
    'help:Show help message'
    'version:Show version'
  )

  local -a auth_commands
  auth_commands=(
    'login:Authenticate with Anthropic API'
    'logout:Remove stored credentials'
    'status:Show authentication status'
  )

  _arguments -C \
    '1:command:->command' \
    '*::arg:->args'

  case "$state" in
    command)
      _describe -t commands 'claude commands' commands
      ;;
    args)
      case "${words[1]}" in
        auth)
          _describe -t auth_commands 'auth commands' auth_commands
          ;;
      esac
      ;;
  esac
}

_claude "$@"
