---
'cyber-agentkit': minor
---

Add `cyber-agentkit/content-hash`: `hashFile()`, `hashFolder()`, and `hashFileContent()` give a SHA-256 of a file or folder that is the same on any checkout of a commit, whatever line endings git wrote. For a text file with LF endings it is the plain SHA-256. It imports only Node's own modules, so a skill can bundle it.
