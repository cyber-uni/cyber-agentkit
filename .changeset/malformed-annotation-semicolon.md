---
"cyber-agentkit": minor
---

A `;` inside an annotation value no longer drops the whole annotation. The reader keeps the keys it can read and reports the part it cannot read as a `malformed-annotation` warning with its line, which `instruction check` does not fail on. `format` refuses such a file rather than rewrite it without that part. An item still cannot hold `;`, and quoting stays reserved ([#737](https://github.com/cyber-uni/cyber-agentkit/issues/737)).
