---
"cyber-agentkit": patch
---

`instruction merge` no longer repeats a dependency. Merging `configure` into `setup` turned `depends: #setup, #configure` into `depends: #setup, #setup`; it now writes `depends: #setup`, also in the files named with `--also` and in front matter. `instruction move` and `instruction split` do the same when their change makes a list name one target twice. Mentions in the text stay.
