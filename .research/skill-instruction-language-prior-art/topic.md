# Skill instruction language prior art (December 2026)

## Question

How do Structured Prompt Language (SPL), Agentic Context Description Language (ACDL), Formal-LLM, and FASTRIC define their languages — surface syntax, formal apparatus, semantics, and what stays natural language — and which of those definition choices transfer to an optional dialect over Agent Skills Markdown?

## Scope

In scope:

- How each language is defined (grammar, schema, type system, intermediate representation, or prose-plus-examples).
- Which constructs are formal and which stay natural language.
- Static checks, executability, and any overlay-versus-replacement relationship to existing documents.
- Definition choices that map to stable section identity, explicit read or dependency edges, structured acceptance criteria, and hashing only the depended-on parts of a skill.

Out of scope:

- Reproducing benchmark tables except where a number explains why a definition choice exists.
- Implementing the dialect, writing an ADR, or changing `docs/skill-instruction-language.md`.
- Other agent-language papers, unless one of these four cites a formalism it actually uses.

The consuming design is the opt-in overlay in `docs/skill-instruction-language.md`: YAML frontmatter plus Markdown body, `skill-lang` version, stable `##` sections, a `depends` / reads edge, criterion IDs, an intermediate model validated by JSON Schema, used by `skill check` and by `skill test` input hashing.

## Source angles

- SPL primary paper (arXiv:2602.21257) and any grammar, schema, or code it releases.
- ACDL primary paper (arXiv:2605.01920) and any grammar, schema, or code it releases.
- Formal-LLM primary paper (arXiv:2402.00798) and any grammar, schema, or code it releases.
- FASTRIC primary paper (arXiv:2512.18940) and any grammar, schema, or code it releases.

A second pass is required only where a released implementation contradicts the paper, or where the four definitions conflict on a choice this design would copy.

## Findings

### Formal-LLM (filed)

The formal object is a plan: a word of tool or action symbols accepted by a context-free grammar or an equivalent pushdown automaton (FLLM-01, FLLM-02, FLLM-04). The model never emits that word. A controller offers only legal transitions and asks for an integer (FLLM-03, FLLM-05). There is no meta-grammar, schema, or document overlay. The companion repository hardcodes each task as Python tables and does not ship the CFG-to-PDA translator the paper describes (FLLM-08).

### FASTRIC (filed)

FASTRIC is a prompt convention, not a parsed language (FAST-01, FAST-02). Seven element names (Final States, Agents, States, Triggers, Roles, Initial State, Constraints) are mapped in prose onto a finite-state machine, and the written form is ordinary Markdown plus English (“I will jump to Step 1”, “ONLY”, “## Critical Rules”) at four formality levels (FAST-03, FAST-04). The model is the parser. Conformance is a manual comparison of a chat trace with a canonical machine drawn outside the prompt (FAST-05, FAST-06). The supplement is traces and a plotting notebook, not a grammar (FAST-08).

### ACDL (filed)

ACDL describes the message array an agentic controller sends at one time step: role order, sources, and conditions, independently of wording (ACDL-01). The paper calls it formal and says a parser exists, but Appendix D defines it by prose, tables, and examples, with no grammar or schema (ACDL-02, ACDL-03). The implementation is a TypeScript AST and a forgiving recursive-descent parser; the checker adds unbound names and undefined fragments (ACDL-04, ACDL-07). It is a new `.acdl` file, rendered for a reader, not executed and not overlaid on Markdown (ACDL-05, ACDL-08). Wording, function meaning, and state layout stay outside the language (ACDL-06).

### SPL (filed)

SPL is the only one of the four that publishes a grammar: a claimed-LL(1) EBNF, a recursive-descent parser, and a dataclass AST (SPL-02, SPL-04). The program is a new `.spl` file that allocates a token budget and then asks a model to synthesize (SPL-01, SPL-07). Quoted strings and function bodies stay unparsed (SPL-05). `spl validate` and `EXPLAIN` check structure without calling the model (SPL-06). Cache identity is a hash of the whole rendered prompt (SPL-05). Appendix F, `docs/grammar.ebnf`, and Listing 7 disagree on what a CTE body is (SPL-08).

### Across the four

The word “formal” covers four different definition methods. SPL publishes an EBNF. ACDL means a parser-readable notation whose paper definition is prose. Formal-LLM means a per-task grammar of plan symbols, with the model asked only for an integer. FASTRIC means an English checklist mapped onto a finite-state machine, parsed by the model and scored by hand. None of them is an optional dialect of an existing Markdown document. None of them gives acceptance criteria identifiers. None of them hashes a dependency subset.

## Contradictions

### Formal-LLM, internal

- §1 says a CFG is automatically translated into a PDA. §4.2 draws the daily-plan PDA with no CFG. The repository has no translator (FLLM-02, FLLM-08).
- §4.3 says the model generates natural-language plans under PDA guidance. The prompts and the code require an integer; the controller inserts the sentence (FLLM-03, FLLM-08).
- §4.4 says backtracking finds a valid plan if one exists. The OpenAGI closed-source script does not backtrack; only `daily.py` does (FLLM-06, FLLM-08).
- Tables 1–2 say F-LLM plans are 100% valid. Appendix A.4.3 says TravelPlanner plans meet only the drawn automaton, not the benchmark constraints (FLLM-06).
- The symbol word and the integer-choice prompt are never given one grammar that generates both.

### FASTRIC, internal

- The abstract, §1.3, and §5 call FASTRIC a formal, verifiable specification. §3 and Appendices B–C define it by a mapping table and English examples. §6 says the 240-run measurement was manual (FAST-01, FAST-02, FAST-05).
- §3.1–§3.2 say the seven elements map to the FSM 5-tuple. Roles and constraints are then placed outside that tuple, and the input alphabet Σ has no element (FAST-04).
- Contribution 1 says the seven elements guide explicit articulation. Table 1’s final state is “Implicit,” and L1–L2 require the model to infer state boundaries (FAST-04, FAST-06).
- §4.1 scores every formality level on behaviors L1 never writes. The canonical machine is stricter than the low-formality prompt, and the paper gives no procedure that recovers the machine from the prompt (FAST-06).
- Table 2’s script uses lowercase `more` and `change`. The prompts quote `"MORE"` and `"CHANGE"` (FAST-03).

### ACDL, internal

- Appendix D’s opening calls role fragments `RoleFrag`. The same appendix later defines them with `RolesFrag` (ACDL-03).
- `range` is called exclusive, and the sentence about `range(1, 3)` does not say whether the value is 2 or 1. A sub-step loop `range(1, @t.substeps)` may drop the last step if the stop is exclusive (ACDL-03).
- Loop binders disagree: `ForEach(t: range(...))` with a body that reads `@t`, versus `ForEach(@t: range(...))`. The tool-agent example conditions on bare `t > 1` while the parameter is `@T` (ACDL-03).
- Section 4 writes `sys[agent].foo` and `@T.*`. Appendix D’s variable syntax is `namespace.path[indices]` and does not specify either form (ACDL-03).
- The paper says naming conventions are enforced. Appendix D never states a check beyond the convention table (ACDL-04).
- Section 6 says the language is not designed to be executed. The companion note calls a spec “executable-in-spirit” as a blueprint for `build_messages()` (ACDL-08).
- The live repository, fetched 2026-12-12 and not pinned to the paper’s date, has drifted: Python-style half-open `range`, a fourth `prompt` namespace, `#` comments, and `#msg`. That is drift, not a dated revision of the paper (ACDL-07, ACDL-08).

### SPL, internal

- Appendix F allows a nested `PROMPT` as a CTE body. `docs/grammar.ebnf` allows only a select. Listing 7 puts `GENERATE` inside a CTE with no `PROMPT`. The three do not match (SPL-08).
- Appendix F is titled a complete grammar. `USING MODELS` (§9.5) is syntax the grammar does not contain. Listing 1’s unquoted hyphenated model name is outside `IDENT` (SPL-03, SPL-08).
- §4.1 says every query states its token budget. Appendix F makes `WITH BUDGET` optional (SPL-04).
- §6.1.3 describes type checking and WHERE name checks. §10.1 says there is no type system. `analyzer.py` warns on undefined GENERATE names and does not implement the WHERE check (SPL-06).

### Across definitions

- “Formal language” is an EBNF in SPL, a prose reference plus a parser in ACDL, a per-task CFG or PDA in Formal-LLM, and a mapping table plus English examples in FASTRIC.
- SPL and ACDL parse the file. Formal-LLM’s controller accepts an integer and inserts the sentence. FASTRIC assigns parsing to the model and then scores traces by hand.
- ACDL §6 says the spec is not executed. Formal-LLM’s automaton runs during planning. SPL compiles a file and then calls a model. FASTRIC’s prompt is the program the model enacts.

## Open questions

- SPL 2.0 (`docs/SPL2/spl2-specification-v2.md`) is outside the paper. The angle report says its additions are additive and assume an agent runtime. The file was not read in full.
- No paper in this set specifies hashing a dependency subset of a document. That recommendation is inferred from SPL’s shared AST plus the skill-test goal.
- ACDL §4’s longer listings are figures and were not recovered as text. Appendix D is the textual definition that was read.
- Whether the Agent Skills specification allows a version key and structured dependency declarations without breaking harnesses is outside this source set.

## Sources consulted

- Structured Prompt Language (SPL) — https://arxiv.org/abs/2602.21257
- Agentic Context Description Language (ACDL) — https://arxiv.org/abs/2605.01920
- Formal-LLM — https://arxiv.org/abs/2402.00798
- FASTRIC — https://arxiv.org/abs/2512.18940
- Skill Instruction Language draft — `docs/skill-instruction-language.md` (design context only, not evidence about the four languages)
