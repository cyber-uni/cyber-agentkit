# Help

Show this list, then ask which mode the user wants. Run no script and change no file.

| Mode | Does | Example |
| --- | --- | --- |
| `help` | lists these modes | `/dogfood help` |
| `on` | runs this checkout's plugin in place of the installed copy | `/dogfood on` |
| `off` | brings the installed copy back | `/dogfood off` |
| `status` | says which copy the session loaded, and whether its build is older than the source | `/dogfood status` |
| `sync` | makes an edit to the plugin live | `/dogfood sync` |

A request in words that names no mode, such as which copy this session is running, runs `status`. A bare `/dogfood`
shows this list.
