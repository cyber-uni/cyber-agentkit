# Recorded Neovim run

2026-12-24, Linux, Neovim 0.13.0 (release tarball) with no plugins, the server beside marksman 2026-12-18. A headless
script opened the files, read the highlights and diagnostics through Neovim's API, edited the buffer without saving, and
wrote the output below. Paths are shortened, and the LSP log lines that hold marksman's own start-up messages are left
out.

## Sample

`AGENTS.md`, with one error: the mention `#R9` on its last line.

````markdown
<!-- ail 1.0 -->

# AGENTS.md

## Testing

<!-- ail depends: #commits, notes.md#release -->

(assumed)

- **R1** (tentative) Run the tests before a commit, as [#R2] says.
- **R2** (assumed) Keep them green.

## Commits

See [#R9].
````

`notes.md`:

````markdown
<!-- ail 1.0 -->

# Notes

## Release

Text.
````

`README.md`, which does not opt in:

````markdown
# Readme

A plain file, with no opt-in. **R1** [#R9] (approved)

## A

<!-- ail depends: #nowhere -->
````

## Configuration

````lua
-- ail-language-server (the lines a user copies)
vim.lsp.config('ail', {
  cmd = { 'node', '/path/to/cyber-agentkit/packages/ail-language-server/bin/ail-language-server.mjs', '--stdio' },
  filetypes = { 'markdown' },
  root_markers = { '.git' },
})
vim.lsp.enable('ail')

-- second Markdown server, to show the two run together
vim.lsp.config('marksman', {
  cmd = { '/path/to/marksman', 'server' },
  filetypes = { 'markdown' },
  root_markers = { '.marksman.toml', '.git' },
})
vim.lsp.enable('marksman')
````

## Output

````text
nvim 0.13.0  colorscheme=nil  termguicolors=false background=dark

== open AGENTS.md  (filetype=markdown)
  attached clients: ail, marksman
  treesitter highlighter active: true
  semantic token extmark namespaces: nvim.lsp.semantic_tokens:2=4, nvim.lsp.semantic_tokens:1=28
  raw semanticTokens/full reply from ail: 24 tokens
     1:0   comment                 "<!--"
     1:5   keyword                 "ail"
     1:9   number                  "1.0"
     1:13  comment                 "-->"
     7:0   comment                 "<!--"
     7:5   keyword                 "ail"
     7:9   property                "depends"
     7:16  operator                ":"
     7:18  operator                "#"
     7:19  type                    "commits"
     7:26  operator                ","
     7:28  string                  "notes.md"
     7:36  operator                "#"
     7:37  type                    "release"
     7:45  comment                 "-->"
     9:1   enumMember              "assumed"
    11:4   type       declaration  "R1"
    11:10  enumMember              "tentative"
    11:56  operator                "#"
    11:57  type                    "R2"
    12:4   type       declaration  "R2"
    12:10  enumMember              "assumed"
    16:5   operator                "#"
    16:6   type                    "R9"

-- highlights at positions
  [tag] line 7 col 5 in "<!-- ail depends: #commits, notes.md#release -->"
    get_at_pos: type=keyword modifiers= client=ail
    inspect_pos: semantic   prio=125 @lsp.type.keyword.markdown             -> fg=#e0e2ea bold
    highest-priority group that sets a foreground: @lsp.type.keyword.markdown (semantic)
  [key] line 7 col 9 in "<!-- ail depends: #commits, notes.md#release -->"
    get_at_pos: type=property modifiers= client=ail
    inspect_pos: semantic   prio=125 @lsp.type.property.markdown            -> fg=#a6dbff
    highest-priority group that sets a foreground: @lsp.type.property.markdown (semantic)
  [mention in annotation] line 7 col 19 in "<!-- ail depends: #commits, notes.md#release -->"
    get_at_pos: type=operator modifiers= client=ail
    get_at_pos: type=type modifiers= client=ail
    inspect_pos: semantic   prio=125 @lsp.type.type.markdown                -> fg=#e0e2ea
    highest-priority group that sets a foreground: @lsp.type.type.markdown (semantic)
  [state (section)] line 9 col 1 in "(assumed)"
    get_at_pos: type=enumMember modifiers= client=ail
    inspect_pos: treesitter prio=100 @spell.markdown                        -> (no attributes)
    inspect_pos: semantic   prio=125 @lsp.type.enumMember.markdown          -> fg=#e0e2ea
    highest-priority group that sets a foreground: @lsp.type.enumMember.markdown (semantic)
  [declared id] line 11 col 4 in "- **R1** (tentative) Run the tests before a commit, as [#R2] says."
    get_at_pos: type=type modifiers=declaration client=ail
    inspect_pos: treesitter prio=100 @spell.markdown                        -> (no attributes)
    inspect_pos: treesitter prio=100 @markup.strong.markdown_inline         -> bold
    inspect_pos: semantic   prio=125 @lsp.type.type.markdown                -> fg=#e0e2ea
    inspect_pos: semantic   prio=126 @lsp.mod.declaration.markdown          -> (no attributes)
    inspect_pos: semantic   prio=127 @lsp.typemod.type.declaration.markdown -> (no attributes)
    highest-priority group that sets a foreground: @lsp.type.type.markdown (semantic)
  [state (entry)] line 11 col 10 in "- **R1** (tentative) Run the tests before a commit, as [#R2] says."
    get_at_pos: type=enumMember modifiers= client=ail
    inspect_pos: treesitter prio=100 @spell.markdown                        -> (no attributes)
    inspect_pos: semantic   prio=125 @lsp.type.enumMember.markdown          -> fg=#e0e2ea
    highest-priority group that sets a foreground: @lsp.type.enumMember.markdown (semantic)
  [mention] line 11 col 57 in "- **R1** (tentative) Run the tests before a commit, as [#R2] says."
    get_at_pos: type=operator modifiers= client=ail
    get_at_pos: type=type modifiers= client=ail
    get_at_pos: type=class modifiers= client=marksman
    get_at_pos: type=enumMember modifiers= client=marksman
    inspect_pos: treesitter prio=100 @spell.markdown                        -> (no attributes)
    inspect_pos: treesitter prio=100 @nospell.markdown_inline               -> (no attributes)
    inspect_pos: treesitter prio=100 @markup.link.label.markdown_inline     -> (no attributes)
    inspect_pos: semantic   prio=125 @lsp.type.enumMember.markdown          -> fg=#e0e2ea
    inspect_pos: semantic   prio=125 @lsp.type.class.markdown               -> fg=#e0e2ea
    inspect_pos: semantic   prio=125 @lsp.type.type.markdown                -> fg=#e0e2ea
    highest-priority group that sets a foreground: @lsp.type.type.markdown (semantic)
  [mention (unresolved)] line 16 col 6 in "See [#R9]."
    get_at_pos: type=operator modifiers= client=ail
    get_at_pos: type=type modifiers= client=ail
    get_at_pos: type=class modifiers= client=marksman
    get_at_pos: type=enumMember modifiers= client=marksman
    inspect_pos: treesitter prio=100 @spell.markdown                        -> (no attributes)
    inspect_pos: treesitter prio=100 @nospell.markdown_inline               -> (no attributes)
    inspect_pos: treesitter prio=100 @markup.link.label.markdown_inline     -> (no attributes)
    inspect_pos: semantic   prio=125 @lsp.type.enumMember.markdown          -> fg=#e0e2ea
    inspect_pos: semantic   prio=125 @lsp.type.class.markdown               -> fg=#e0e2ea
    inspect_pos: semantic   prio=125 @lsp.type.type.markdown                -> fg=#e0e2ea
    highest-priority group that sets a foreground: @lsp.type.type.markdown (semantic)

-- before the fix
  diagnostics: 1
    line 16 col 0-10 severity=ERROR source=ail code=unresolved-mention: the mention `#R9` does not resolve: it names a section or an entry its file does not declare; name a section by its heading anchor, such as `#commit-discipline`, or by a bold ID in its heading (the key `id` is no longer read)
  marksman textDocument/documentSymbol: AGENTS.md | Testing | R2 | Commits | R9

-- edit buffer: #R9 -> #R1 (not saved)
  modified: true  on disk: See [#R9].
  buffer last line: See [#R1].
  diagnostics: 0
  attached clients: ail, marksman
  [mention after fix] line 16 col 6 in "See [#R1]."
    get_at_pos: type=operator modifiers= client=ail
    get_at_pos: type=type modifiers= client=ail
    get_at_pos: type=class modifiers= client=marksman
    get_at_pos: type=enumMember modifiers= client=marksman
    inspect_pos: treesitter prio=100 @spell.markdown                        -> (no attributes)
    inspect_pos: treesitter prio=100 @nospell.markdown_inline               -> (no attributes)
    inspect_pos: treesitter prio=100 @markup.link.label.markdown_inline     -> (no attributes)
    inspect_pos: semantic   prio=125 @lsp.type.enumMember.markdown          -> fg=#e0e2ea
    inspect_pos: semantic   prio=125 @lsp.type.class.markdown               -> fg=#e0e2ea
    inspect_pos: semantic   prio=125 @lsp.type.type.markdown                -> fg=#e0e2ea
    highest-priority group that sets a foreground: @lsp.type.type.markdown (semantic)

-- add a heading in the buffer to show marksman still answers for the edited text
  marksman textDocument/documentSymbol: AGENTS.md | Testing | R2 | Commits | R1 | Added Heading

== open README.md  (filetype=markdown)
  attached clients: ail, marksman
  semantic token extmark namespaces: nvim.lsp.semantic_tokens:2=2
  raw semanticTokens/full reply from ail: null
  get_at_pos on [#R9]: { {
    client_id = 2,
    end_col = 41,
    end_line = 2,
    line = 2,
    marked = true,
    modifiers = {},
    start_col = 38,
    type = "class"
  }, {
    client_id = 2,
    end_col = 41,
    end_line = 2,
    line = 2,
    marked = true,
    modifiers = {},
    start_col = 38,
    type = "enumMember"
  } }
  diagnostics: 0
  marksman textDocument/documentSymbol: Readme | R9 | A

-- :hi for the LSP semantic groups (default colorscheme, nothing set by init.lua)
  @lsp.type.comment xxx links to @comment              | resolved: fg=#9b9ea4
  @lsp.type.keyword xxx links to @keyword              | resolved: fg=#e0e2ea bold
  @lsp.type.property xxx links to @property            | resolved: fg=#a6dbff
  @lsp.type.variable xxx links to @variable            | resolved: fg=#e0e2ea
  @lsp.type.string xxx links to @string                | resolved: fg=#b3f6c0
  @lsp.type.number xxx links to @number                | resolved: fg=#e0e2ea
  @lsp.type.operator xxx links to @operator            | resolved: fg=#e0e2ea
  @lsp.type.type xxx links to @type                    | resolved: fg=#e0e2ea
  @lsp.type.enumMember xxx links to @constant          | resolved: fg=#e0e2ea
  Normal fg=#e0e2ea bg=#14161b
````
