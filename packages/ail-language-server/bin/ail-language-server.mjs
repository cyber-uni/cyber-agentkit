#!/usr/bin/env node
// Speaks LSP over stdin and stdout. Editors often pass `--stdio`, which is what it does with or without it.
import { startServer } from '../dist/server.js'

startServer(process.stdin, process.stdout)
