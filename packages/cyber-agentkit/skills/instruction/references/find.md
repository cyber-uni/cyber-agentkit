# Find a section by id

Print the section of an opted-in instruction file that declares an id. The section is found by its id, so it is
found even after its heading was reworded. It reads the file and changes none.

1. Take the file and the id the author names. When the author names the section by its heading only, say that `find`
   needs the id, and ask for it.
2. Run `find <file> <id>`. It prints the section's text, with the subsections under it.
3. Show the text. When the id is declared twice, the section of the first declaration is printed.
4. When the command fails, tell the two failures apart: the file does not opt in, so it has no sections with ids, or
   no section of the file declares the id. Name the file and the id, and print no text as the section.
