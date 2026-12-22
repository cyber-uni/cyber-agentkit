# Opt a file in and give its sections ids

Opt an instruction file in to the language and give its sections ids. The author sees the proposal before anything is
written. Wording inside a section stays as written.

1. Take the file the author names. When they name none, ask which file.
2. Run `init <file>` without `--yes`. It prints the proposal and writes nothing.
   - A file with front matter is proposed `metadata.ail: "1.0"`.
   - A file without front matter is proposed `<!-- ail 1.0 -->` and gains no front matter.
   - Each section that lacks an id is proposed one from its heading.
   - When the file does not yet opt in, each section is also proposed `depends` from the relative links it already has.
3. Show the proposal: the opt-in form, each section's heading and proposed id, and each proposed `depends`. When the
   status is `unchanged`, say a second run would change nothing.
4. Write only when the author asked to write the proposal. Then run `init --yes <file>`, and report whether the file was
   written or left unchanged. Without that ask, leave the file as it is.
5. When the command fails, say why: the file cannot be read, or init is blocked, with the reason it prints. Write nothing.
