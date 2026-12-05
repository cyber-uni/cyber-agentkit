---
"cyber-agentkit": minor
---

`contract:` in a reference's frontmatter is reserved for the contract block, so a reference named `<id>.contract` whose `contract:` is not a mapping, such as `contract: 1`, fails `reference check`. This breaks a reference that used the field for something else. To migrate, rename the old field (for example to `scaffold-contract:`) and update what reads it, then add the `contract:` block with an id, a version, and parties. A reference with any other name is not checked as a contract. The error now says so.
