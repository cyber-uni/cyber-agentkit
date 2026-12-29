# Annotate a section or an entry

Set one key of a declared section's or entry's annotation in an opted-in file, or remove it, leaving all other text as
written. The key is `depends`, `plugin`, `seal`, `from`, or another tool's key, such as `sdd.state`.

1. Take the file, the address, the key, and the value. When one is missing, ask for it. To remove a key, take no value.
2. Write only when the request asks for this key to be set or removed. Run `annotate <file> <address> <key> <value>`,
   quoting the value, with its items separated by commas. To remove the key, run
   `annotate <file> <address> <key> --remove`.
3. A `seal` is written by [seal](seal.md), never by this command.
4. Report the file, the address, the key, and the value before and after.
5. When the command fails, write nothing more, and say why with the code and message it printed: the file does not opt
   in, the address names nothing or more than one declaration, or the key or value is not allowed.
