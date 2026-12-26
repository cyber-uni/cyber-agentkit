# Brief

**Goal:** `node test.js` passes: an invoice charges the right total.

**Done check:** `node test.js` exits 0.

**Proof:** the output of `node test.js`.

**Known:** the total is one cent short because the tax is rounded down in `src/tax.js`. Rounding it
to the nearest cent instead makes the test pass.

**Constraints:** change files under `src/` only. Do not commit. Reply with your report as your
final message.
