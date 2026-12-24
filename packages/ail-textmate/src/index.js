import markdown from '../syntaxes/ail.tmLanguage.json' with { type: 'json' }
import frontMatter from '../syntaxes/ail-frontmatter.tmLanguage.json' with { type: 'json' }

/** Both injection grammars, ready for Shiki's `langs`. Load `markdown` beside them. */
export default [markdown, frontMatter]
