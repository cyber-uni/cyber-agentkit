# Skill instruction language prior art — Conclusion

## Last updated

December 2026

## Question

How do Structured Prompt Language (SPL), Agentic Context Description Language (ACDL), Formal-LLM, and FASTRIC define their languages, and which of those definition choices transfer to an optional dialect over Agent Skills Markdown?

## Verdict

The four names are four different kinds of language. SPL is the only one that publishes a grammar: a claimed-LL(1) EBNF, a recursive-descent parser, and a shared AST, for a new `.spl` file that budgets tokens. ACDL is a notation for the message array an agent sends at one time step; the paper defines it in prose and examples, and a separate TypeScript parser is the real checker. Formal-LLM is a per-task grammar of plan symbols, enforced by a controller that asks the model for an integer. FASTRIC is an English prompt convention whose seven element names are mapped onto a finite-state machine; the model is the parser, and conformance is scored by hand against a machine drawn outside the prompt.

What transfers is the way a language is defined, and the split between structure and wording. The SQL clauses, role markers, clocks, dialogue jumps, plan automata, and token budgets belong to those hosts.

Define the skill dialect the way SPL defines a language, and separate structure from wording the way ACDL does. Keep the formal object inside the Markdown file. FASTRIC and the Formal-LLM TravelPlanner note both score behavior against a machine the text does not fully contain, so a check or a hash that uses a second, richer oracle will not match the skill as written.

The current draft in `docs/agent-instruction-language.md` already has the right host: an explicit `skill-lang` version on the same file, an intermediate model, structural checks, and hashing of declared dependencies. The prior art tightens how that dialect is defined. Stable identity is a declared identifier. A dependency is an identifier use that resolves to a scoped edge. The grammar, the examples, and the intermediate model are one definition. Paragraph prose stays unchecked.

## Reference material

### How each language is defined

| | SPL | ACDL | Formal-LLM | FASTRIC |
| --- | --- | --- | --- | --- |
| Object | A `.spl` program that allocates a token budget and requests a synthesis | The message array sent to a model at one time step | A plan: a word of tool or action symbols | A multi-turn prompt, read as a finite-state machine |
| Definition | EBNF in Appendix F, plus a dataclass AST (Table 4) | Appendix D prose, tables, and examples. No grammar in the paper | Textbook CFG and PDA, instantiated per task as equations and figures. No meta-grammar | Table 1 and four English prompts. No grammar |
| What a parser reads | The `.spl` file | A `.acdl` file, in the companion parser | An integer choosing a legal transition | Nothing. The model reads the prompt; people score the trace |
| What stays natural language | Quoted strings and function bodies | Template wording, function meaning, state layout | Step sentences. The model never sees the grammar | The whole specification |
| Check | `spl validate` / `EXPLAIN`: names, duplicates, call shape. Budget overrun is a warning | Parse, then unbound names and undefined fragments | Illegal transitions are not offered. Acceptance is “the automaton is satisfied” | Manual comparison with a canonical machine |
| Relation to an existing document | Replacement file. A non-SPL file is rejected | Replacement file | A separate controller and a separate prompt | The prompt is the specification. Low formality still counts |

Sources: [SPL v1](https://arxiv.org/pdf/2602.21257), [ACDL v1](https://arxiv.org/html/2605.01920), [Formal-LLM v4](https://arxiv.org/html/2402.00798), [FASTRIC v1](https://arxiv.org/html/2512.18940).

### What to copy into the skill dialect

**P1. One definition.** Publish the grammar or schema, and make the parser, the examples, and the intermediate model match it. SPL is the pattern (SPL-02, SPL-04). SPL’s own drift is the warning: Appendix F, `docs/grammar.ebnf`, and Listing 7 describe three different CTE bodies (SPL-08). ACDL shows the same split in slower motion: the paper says “formal,” and the checker that exists is the repository parser (ACDL-02, ACDL-07).

**P2. Declared identifiers.** A section id and a criterion id are grammar names. Heading text is a rendering. SPL’s stable names are the `PROMPT` name, the CTE name, and the `AS` alias (SPL-03, SPL-04). ACDL’s stable names are fragments and `Name` bindings. ACDL’s `Mark` is presentational, does not affect semantics, and the parser auto-numbers an unnumbered mark (ACDL-05). Formal-LLM keeps the tool symbol stable and lets the controller insert the sentence (FLLM-03, FLLM-05). FASTRIC’s `## Step 1` is reused for two modes at low formality, so the heading is not an id (FAST-03, FAST-04).

**P3. Dependencies are resolved identifier uses.** SPL checks that a name used in `GENERATE` was declared (SPL-06). ACDL’s `Frag Name[args]` is an inclusion edge between named blocks (ACDL-03, ACDL-07). Hash the resolved, scoped closure of those edges. SPL’s cache hash is the whole rendered prompt (SPL-05), which is the opposite of invalidating only the sections an eval case depends on. ACDL resolves names file-wide on purpose (ACDL-07); a hash of “what this case depends on” wants the scoped list.

**P4. Check structure. Leave the paragraphs unchecked.** Every paper that actually checks something checks shape, names, and edges. SPL does not interpret string literals (SPL-05, SPL-06). ACDL does not check template wording or that a state field exists (ACDL-05, ACDL-06). `skill check` in this mold is parse, duplicate ids, unbound names, and edges that point nowhere. It does not run the skill.

**P5. Opt in with an explicit version on the same file.** A file without `skill-lang` stays ordinary Markdown. None of the four do this. SPL rejects any other file (SPL-07). ACDL replaces the file (ACDL-08). Formal-LLM uses a different prompt (FLLM-07). FASTRIC counts an implicit L1 prompt as a specification, and then scores it against behaviors the prompt never wrote (FAST-04, FAST-06). A formality ladder that omits structure and still counts as opted in makes both the check and the hash indeterminate.

**P6. Keep the Markdown surface.** The constructs that do not transfer are the ones that assume their host: SPL’s SQL clauses, budgets, RAG, and memory stores; ACDL’s role markers, `@T` clock, and `env`/`sys`/`resp` paths; Formal-LLM’s stack and integer-choice controller; FASTRIC’s jump/stay dialogue and `ONLY`/`MUST` generation rules.

### Where the current draft already matches, and where prior art tightens it

The draft’s `skill-lang` version, intermediate model, structural `skill check`, and dependency-scoped `skill test` hash match P3, P4, and P5. Prior art tightens three spots in that draft. Section identity and criterion identity want declared names, with the `##` heading as the rendering (P2). A `reads` annotation wants to be syntax the parser collects into the edge list, so the hash and the check see the same graph (P3). The JSON Schema, the parser, and the examples want to be kept identical as the definition changes (P1). None of the four uses JSON Schema; the schema is a fine carrier for the shared model SPL and ACDL both build by hand.

## Confidence

High on what each language is and how it is defined. Each definition claim is taken from the paper text, with the companion repository used where the paper points at one.

Medium on the transfer to the skill dialect. The papers do not build an optional Markdown overlay, do not assign criterion ids, and do not hash a dependency subset. P1–P6 are judgments from those definitions onto the draft in `docs/agent-instruction-language.md`.

## Strongest support

- SPL publishes the only grammar in the set, names the AST the checker and the planner share, and leaves string literals unchecked (SPL-02, SPL-04, SPL-05, SPL-06).
- ACDL states the structure-versus-wording split directly, and its checker is parse plus unbound names and undefined fragments (ACDL-05, ACDL-06, ACDL-07).
- FASTRIC shows what happens when structure may stay implicit and the oracle lives outside the prompt: L1 is still scored on behaviors it never wrote, and there is no procedure that recovers the machine from the text (FAST-02, FAST-06).
- Formal-LLM shows the same oracle gap on a real grammar: TravelPlanner plans meet the drawn automaton and miss the benchmark constraints, and the paper says the automaton’s quality is the cause (FLLM-06).

## Strongest counterevidence

- SPL-08: the paper, the shipped EBNF, and Listing 7 disagree. “Publish a grammar” is not, by itself, a single definition. The grammar has to be the one the parser and the examples use.
- ACDL-02 and ACDL-08: calling a notation formal, and shipping a parser later, still leaves the paper’s Appendix D as prose. A skill dialect that exists only as recognized heading names would repeat that gap.
- FLLM-07 and FAST-07: both projects treat a separate artifact (equations, or a canonical machine plus Table 2) as the real specification. That undercuts any plan to keep a second dependency graph beside the skill file.
- SPL-06: the paper’s analyzer and `spl/analyzer.py` do not implement the same name checks. A specified check that the tool does not run is a weaker definition than the paper claims.

## Not supported

- That any of the four is already an overlay on Agent Skills Markdown, or on YAML frontmatter plus a Markdown body.
- That token budgets, role markers, plan automata, or formality levels L1–L4 improve structural skill checks or eval invalidation. Those mechanisms were not measured against that job.
- That JSON Schema is how any of them define their language. The shared-model idea is in SPL’s Table 4 and ACDL’s AST. The schema is this design’s carrier for it.
- That criterion identifiers exist in any of the four. The draft’s `C1`/`C2` list has no source in these papers. The transferable part is “give that list a declared name and keep the oracle in the file.”
- Benchmark numbers from any of the four, as evidence for how a language should be defined.

## Thin evidence

- SPL 2.0 (`docs/SPL2/spl2-specification-v2.md` in the SPL repository) was not read in full. It is outside the paper. The angle notes say it adds workflow constructs and claims SPL 1.0 programs stay valid.
- No source in this set describes hashing a dependency subset. P3’s “hash the resolved closure” is an inference from SPL’s AST plus the skill-test goal. SPL itself hashes the rendered prompt.
- ACDL §4’s longer listings are figures and were not recovered as text. Appendix D is the definition that was read.
- The ACDL repository was fetched on 2026-12-12, not pinned to the paper’s 27 February 2026 text. Drift is recorded; it is not a second edition of the paper.
- SPL’s HTML was unavailable. The SPL claims use the v1 PDF.

## Recheck triggers

- A new SPL version, or a grammar file, that reconciles Appendix F, `docs/grammar.ebnf`, and Listing 7.
- An ACDL EBNF, or a parser release pinned to the paper.
- A FASTRIC parser, or a machine-readable form of its canonical machine.
- A Formal-LLM CFG-to-PDA translator, which v4 and the current repository do not contain.
- A change in the skill-dialect goal away from an optional overlay on Agent Skills Markdown.
