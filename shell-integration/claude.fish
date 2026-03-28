# Fish completion for Claude Code

# Main commands
complete -c claude -n '__fish_use_subcommand' -a info    -d 'Show system and platform information'
complete -c claude -n '__fish_use_subcommand' -a auth    -d 'Manage authentication'
complete -c claude -n '__fish_use_subcommand' -a config  -d 'Show configuration'
complete -c claude -n '__fish_use_subcommand' -a help    -d 'Show help message'
complete -c claude -n '__fish_use_subcommand' -a version -d 'Show version'

# Auth subcommands
complete -c claude -n '__fish_seen_subcommand_from auth' -a login  -d 'Authenticate with Anthropic API'
complete -c claude -n '__fish_seen_subcommand_from auth' -a logout -d 'Remove stored credentials'
complete -c claude -n '__fish_seen_subcommand_from auth' -a status -d 'Show authentication status'

# Global options
complete -c claude -l help    -s h -d 'Show help'
complete -c claude -l version -s v -d 'Show version'
