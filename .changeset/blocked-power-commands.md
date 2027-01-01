---
"cyber-agentkit": minor
---

Keep every `skill test` run from stopping the machine, whatever its case declares. `shutdown`, `reboot`, `poweroff`, `halt`, the `systemctl` verbs that power off, restart, or suspend, and PowerShell's `Stop-Computer` and `Restart-Computer` are refused in a run, also through `sudo` and with `--sandbox folder-only`, unless the case stubs them. The sandbox also hides the programs themselves. On WSL a run can no longer start Windows programs or read the Windows drives.
