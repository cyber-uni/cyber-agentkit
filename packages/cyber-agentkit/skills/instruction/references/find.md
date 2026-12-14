# Find a section by address

Print the section of an opted-in instruction file that an address names. An address is an id, an id path such as
`skills/references`, or a trailing part of one. The section is found by its id, so it is
found even after its heading was reworded. It reads the file and changes none.

1. Take the file and the address the author names. When the author names the section by its heading only, say that `find`
   needs an address, and ask for it.
2. Run `find <file> <address>`. It prints the section's text, with the subsections under it.
3. Show the text. When the id is declared twice under one parent, the section of the first declaration is printed.
4. When the command fails, tell the three failures apart: the file does not opt in, so it has no sections with ids; no
   section of the file matches the address; or `section-ambiguous`, where the address matches sections under different
   parents. For the last, list the candidate id paths it prints and ask the author to lengthen the address to one of
   them. Name the file and the address, and print no text as the section.
