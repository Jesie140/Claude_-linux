# Bash completion for Claude Code
# Source this file or place it in /etc/bash_completion.d/

_claude_completions() {
  local cur prev commands
  COMPREPLY=()
  cur="${COMP_WORDS[COMP_CWORD]}"
  prev="${COMP_WORDS[COMP_CWORD-1]}"

  commands="info auth config help version"

  case "${prev}" in
    claude)
      COMPREPLY=($(compgen -W "${commands}" -- "${cur}"))
      return 0
      ;;
    auth)
      COMPREPLY=($(compgen -W "login logout status" -- "${cur}"))
      return 0
      ;;
  esac

  COMPREPLY=($(compgen -W "${commands}" -- "${cur}"))
}

complete -F _claude_completions claude
