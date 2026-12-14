# Evidence

All four angles are filed. Claim IDs keep their angle prefix (FLLM, FAST, ACDL, SPL).

## Claim FLLM-01

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: Formal-LLM (v4)
- URL: https://arxiv.org/html/2402.00798
- Type: research paper

Notes:
- The framework controls generation of multi-step agent plans. Developers encode planning constraints as an automaton; a stack-based process lets the model choose only transitions the automaton allows, so an accepted word is a valid, executable plan (Abstract; §1; §4.1–4.3). The formal object is a plan (a string of tool or action symbols), not a document format.
- Benchmark scores in §5 are context only and are not used as evidence of how the language is defined.

## Claim FLLM-02

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: Formal-LLM (v4)
- URL: https://arxiv.org/html/2402.00798
- Type: research paper

Notes:
- The named formalisms are a context-free grammar and an equivalent pushdown automaton. §3.1 gives the textbook shape only: a CFG is terminals, nonterminals, a start symbol \(S\), and productions \(A \rightarrow \alpha\) (Eq. 1), with alternation written \(S \rightarrow \varepsilon \mid aSb\) (Eq. 2). §3.2 says every CFG converts to a nondeterministic PDA by the Hopcroft et al. (2001) algorithm, and that the framework runs on the PDA because its transitions are easier to turn into prompts. PDA transitions are triplets \((input, stack\text{-}top; replacement)\), including \(\varepsilon\)-transitions (Figure 2, §3.2).
- There is no EBNF, JSON Schema, type system, or meta-grammar of a surface language. Task languages are defined by worked equations, figures, and prose. §1 says the CFG is “automatically translated” into a PDA; the paper never gives that translator, and §4.2 says some tasks are drawn as a PDA with no CFG.

## Claim FLLM-03

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: Formal-LLM (v4)
- URL: https://arxiv.org/html/2402.00798
- Type: research paper

Notes:
- For OpenAGI, the plan surface is Polish prefix notation over modality and tool symbols (§4.2, Eq. 3–4). \(T\) and \(I\) are text and image; \(A\)–\(F\) are tool classes; \(a_i\)–\(f_j\) are concrete tools; \(i\) is the input image. An accepted word is \(e_1 a_1 i b_1 i\), read as \(t = e_1(a_1(i), b_1(i))\) (Figure 5, §4.3).
- The string the model actually sees is a natural-language prompt, not that word. Appendix A.3: “To get the {data_modality}, we have the following choices: {choice_list}” and “Your answer should be only an integer.” The rendered plan is “Step n: Use Image Super Resolution.” Cooking (A.5.2) and the daily plan (A.5.1) use the same integer-choice pattern, planned backwards. Risk management (A.5.3) asks yes/no/insufficient questions at flowchart states.

## Claim FLLM-04

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: Formal-LLM (v4)
- URL: https://arxiv.org/html/2402.00798
- Type: research paper

Notes:
- The OpenAGI constraint grammar (§4.2, Eq. 3) is \(I \rightarrow AI \mid CT\), \(T \rightarrow BI \mid DT \mid EIT \mid FTT\), and \(A \rightarrow a_1 \mid a_2 \mid a_3 \mid a_4\), \(B \rightarrow b_1 \mid b_2 \mid b_3\), \(C \rightarrow c_1\), \(D \rightarrow d_1 \mid \cdots \mid d_5\), \(E \rightarrow e_1\), \(F \rightarrow f_1\). A task adds \(S \rightarrow T\) and \(I \rightarrow i\) (Eq. 4). \(I \rightarrow AI \mid CT\) means an image-to-image tool on an image, or a text-to-image tool on a text, still yields an image.
- Figure 3 is the PDA for Eq. 3–4. With state \(q_1\) and stack top \(I\), the legal transitions are \((\varepsilon, I; AI)\), \((\varepsilon, I; CT)\), and \((i, I; \varepsilon)\) (§4.3). A many-input tool pushes one stack symbol per input: \((\varepsilon, T; EIT)\) pushes \(E\), \(I\), and \(T\) together so the later \(T\) is known to be an argument of \(e_1\).
- The cooking grammar (Eq. 5, A.5.2) is a separate CFG: \(S \rightarrow aAB\), \(B \rightarrow aCD \mid aCE\), and so on through \(I \rightarrow cf\). \(A\) (seasoning) is described in prose as any element of a power set, not as written productions. The daily planner (Figure 4, §4.2) is a PDA with no CFG: states are hours plus \(Start\) and \(Fin\); stack symbols \(D, Z, E, N\) are 3, 2, 1, and 0 meals still to plan. TravelPlanner (Figure 6, A.4) and risk management (Figure 7, A.5.3) are described as deterministic finite automata, “a special case of” a PDA.

## Claim FLLM-05

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: Formal-LLM (v4)
- URL: https://arxiv.org/html/2402.00798
- Type: research paper

Notes:
- An accepted word means a plan that obeys the encoded constraints and is therefore executable (§4.3). The automaton does not mean the plan is optimal (§4.1, §4.4). Semantics are operational: the controller starts at the start state, and at each nondeterministic step it prompts the model with the task text, the progress so far, and the PDA’s feasible choices. The model returns an integer; the controller applies that transition, updates the stack, and continues until an accept state (§4.3, A.3).
- Natural language is the task description, the names and sentences of steps, and the prompt that describes the automaton state. The authors say the model cannot be given the CFG directly because pretraining has little formal-language text (§4.1, §4.3). The formal layer is the symbol word, the stack, and the transition set. Tool arguments are not a separate formal language: for OpenAGI they are the modality symbols pushed with the tool; for cooking, seasoning is a natural-language list chosen by comma-separated integers (A.5.2).

## Claim FLLM-06

Date: 2026-12-12
Status: mixed
Confidence: high

Source:
- Label: Formal-LLM (v4)
- URL: https://arxiv.org/html/2402.00798
- Type: research paper

Notes:
- Illegal plans are prevented rather than parsed and repaired. The prompt lists only legal transitions, so a well-formed integer choice cannot leave the language (§4.3). §4.4 adds a side constraint that is not in the CFG: each tool is used at most once, which can create dead ends. The paper’s repair is search backtracking: record state, stack, and the word prefix; on a dead end, restore the previous configuration and drop that branch. It says this finds a valid plan if one exists. It does not rewrite free text into the language.
- The OpenAGI tables report 100% valid plans under F-LLM (§5.4, Tables 1–2). Appendix A.4.3 says TravelPlanner is not 100% valid against the benchmark constraints; plans only meet the automaton in Figure 6, and “automaton quality” is blamed. A non-integer model reply is outside the paper’s account; the code retries it (FLLM-08).

## Claim FLLM-07

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: Formal-LLM (v4)
- URL: https://arxiv.org/html/2402.00798
- Type: research paper

Notes:
- The formal language is a language of plans: tool sequences on OpenAGI, activities on the daily plan, recipe steps for cooking, and due-diligence branches for risk (§4.2, §5.3.2, A.5). It is a controller around plan generation, not an overlay on an existing document, not a compiler target for Markdown, and not a new file format the agent reads. Constraints are a separate artifact the developer writes as equations, a figure, or code. §6 lists automatic translation from natural language into that formal language as future work, and also lists plan verification as a different problem from plan generation.
- The unconstrained alternative is a different prompt, not the same document with a flag ignored. Appendix A.3 prints Zero-shot, Few-shot, and RLTF prompts that ask for a free “Solution:” with “Step k: …”, beside the Formal-LLM integer-choice prompt. §5.2 treats these as learning schemas selected by the experiment, not as an opt-in field.

## Claim FLLM-08

Date: 2026-12-12
Status: mixed
Confidence: high

Source:
- Label: agiresearch/Formal-LLM
- URL: https://github.com/agiresearch/Formal-LLM
- Type: source code

Notes:
- The repository tree has no grammar, schema, or PDA-construction module. The latest paper (v4, 2024-08-12) does not point at a later spec. The OpenAGI planner in `src/closed_source/FLLM_ChatGPT.py` hardcodes a modality stack: start with `T` or `I`, and on a choice push `I`, `T`, `['T','T']`, or `['I','T']` according to a fixed arity table in `src/generate_model_seq.py` (`i2i`, `i2t`, `t2t`, `t2i`, `tt2t`, `it2t`). If the stack is non-empty when generation stops, it logs “Invalid or Too long plan” and assigns reward 0. That file has no backtracking.
- `get_valid_response` accepts only an integer in range; otherwise it raises temperature by 0.1 and asks again, exiting if temperature exceeds 5. Cooking (`src/realworld_tasks/cooking.py`) encodes Eq. 5 as two Python dicts, `candidates` and `pushback`, keyed by English phrases such as `'mixture of beef and broccoli'`. The daily script (`daily.py`) is the one that implements backtracking, over a string stack of meal markers. Risk (`risk_management.py`) is a chain of Python condition functions, not a loaded automaton. Execution (`src/combine_model_seq.py`, `run_module_tree`) treats the plan as a list of tool-name strings and runs it as a stack machine: pop inputs, call the tool, push the output, assert one value remains. `generate_model_seq.py` also contains prefix-constrained token decoding over tool-name tries; the closed-source Formal-LLM path uses that file for the tool table, not as the plan grammar.

## Claim FAST-01

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: FASTRIC: Prompt Specification Language for Verifiable LLM Interactions
- URL: https://arxiv.org/html/2512.18940
- Type: research paper

Notes:
- The abstract and §1.2 define FASTRIC as a Prompt Specification Language whose job is to make the implicit finite-state machine of a multi-turn interaction explicit inside a natural-language prompt, so an execution trace can be compared with the designer’s interaction intent. The LLM is the execution agent for roles in interactions with users and tools. The name is expanded in the abstract by the seven elements Final States, Agents, States, Triggers, Roles, Initial State, Constraints. The paper never writes a separate “stands for” sentence.
- Wen-Long Jin (UC Irvine), arXiv:2512.18940v1, submitted 22 Dec 2025 (cs.CL; also cs.SE). One version only. License on the abs page: CC BY 4.0.
- The same abstract assigns the LLM four infrastructure roles at once: parser, interpreter, runtime, and development assistant, and contrasts that with symbolic specification languages that need parsers and compilers. That is an architectural claim about the host, not a description of an implemented parser.

## Claim FAST-02

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: FASTRIC: Prompt Specification Language for Verifiable LLM Interactions
- URL: https://arxiv.org/pdf/2512.18940v1
- Type: research paper

Notes:
- The language is defined by prose, Table 1, four worked prompts, and a terminology table. Section 3 is “The FASTRIC Specification Language.” §3.2 maps seven named elements to FSM components. §3.3 and Appendix B describe formality levels L1–L4. Appendix C prints the four full prompts. Appendix A defines terms, including “FASTRIC Specification” as “Natural language protocol description using FASTRIC’s seven elements at chosen formality level.”
- The paper never gives a grammar, EBNF, CFG, type system, XML schema, JSON Schema, or algebraic datatype for the prompt language. No productions are stated. The only mathematical object is the classical FSM 5-tuple (Q, Σ, δ, q₀, F), used as a mapping target in §3.1–§3.2, not as a syntax.

## Claim FAST-03

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: FASTRIC: Prompt Specification Language for Verifiable LLM Interactions
- URL: https://arxiv.org/pdf/2512.18940v1
- Type: research paper

Notes:
- Surface syntax, Appendix C, is an ordinary prompt. Each example is wrapped in `===== INSTRUCTION BEGINS =====` … `===== INSTRUCTION ENDS =====`, opens with a gloss binding “I” to the tutor and “you” to the student, then Markdown headings and numbered English sentences. L3–L4 headings are `## Step 0`, `## Step 1: EASY problems`, `## Step 2: HARD problems`. L4 adds `## Critical Rules`.
- Control is English, not keywords with a grammar. The PDF text includes `I will start with this step.`, `I will jump to Step 1`, `I will stay in this step`, `I will wait for your answer.`, `saying ONLY "Correct!" OR "Wrong, the answer is [X]"`, and `I MUST ask the following question exactly`. L1 uses only `## Step 0` and `## Step 1` and has no jump, wait, ONLY, or Critical Rules. These are examples of one protocol, not a closed construct inventory.

## Claim FAST-04

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: FASTRIC: Prompt Specification Language for Verifiable LLM Interactions
- URL: https://arxiv.org/html/2512.18940
- Type: research paper

Notes:
- §3.2 and Table 1 are the whole structural apparatus. Final States (F) map to terminal states. Agents (A) map to autonomous entities, example tutor “I” and student “you.” States (S) map to state space Q: State 0 Init, State 1 EASY, State 2 HARD. Triggers (T) map to the transition function δ: “MORE” self-loop, “CHANGE” switch. Roles (R) map to agent behaviors per state: ask, then evaluate, then prompt navigation. Initial State (I) maps to q₀: State 0. Constraints (C) map to global invariants: never reveal the answer unless correcting.
- The mapping sentence in §3.2 says states Q derive from S, q₀ from I, F from F, transitions δ from T, agent behaviors from R, and safety properties from C. §3.2 then adds two orthogonal formality dimensions: structural (L1–L2 condense states; L3–L4 put states in separate blocks with jump/stay) and behavioral (condensed actions versus numbered steps, waits, and imperatives). §3.3 and Appendix B name four levels: L1 Implicit, L2 Semi-Explicit, L3 Explicit, L4 Maximally Explicit. The levels are characterized by excerpts, not by necessary and sufficient conditions.

## Claim FAST-05

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: FASTRIC: Prompt Specification Language for Verifiable LLM Interactions
- URL: https://arxiv.org/html/2512.18940
- Type: research paper

Notes:
- Each construct is text shown to a model and enacted in a chat. §1.2 and §3.1 say the LLM interprets the designer-encoded FSM and executes the role. Nothing is compiled, and nothing is type-checked. “I will …” is a first-person commitment. A `## Step` heading is a state at L3–L4 and a collapsed mode at L1–L2. “jump” / “stay” are transitions. “ONLY” and “exactly” prescribe an utterance. “I wait” is a turn boundary. `## Critical Rules` are global invariants, and they appear only in the L4 example.
- Checking is post-hoc trace comparison, §4.1. Procedural conformance is the number of correctly executed turns divided by 21, measured up to the first violation, against the canonical FSM (Figure 1) and the script in Table 2. §6 says this scoring was manual annotation of 240 runs. §7 defers automated “Verifier Agents” to future work.

## Claim FAST-06

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: FASTRIC: Prompt Specification Language for Verifiable LLM Interactions
- URL: https://arxiv.org/html/2512.18940
- Type: research paper

Notes:
- What is formal is the designer’s FSM and the seven element names. What is written down is unrestricted English: roles, actions, transitions, output formats, and constraints are all sentences. §2.3 cites Attempto Controlled English as a restricted, machine-parsable subset that “failed to scale,” and FASTRIC does not adopt such a subset. Domain content stays inside those sentences.
- There is no static well-formedness check. Final states may be left implicit (Table 1). L1 does not mention evaluation or invalid commands, yet §4.1 applies the full behavioral loop and the never-reveal constraint at every formality level. The object compared with the trace is the canonical FSM, which can be richer than the prompt text. The paper provides no procedure that recovers that FSM from the prompt.

## Claim FAST-07

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: FASTRIC: Prompt Specification Language for Verifiable LLM Interactions
- URL: https://arxiv.org/html/2512.18940
- Type: research paper

Notes:
- The specification is the prompt. It is not an overlay on another document format, not a compiler target, and not a new file format. §1.2 and §3.1 say FASTRIC operates at specification level and does not fine-tune the model. §5 calls it a universal Interaction Protocol Language that LLMs, humans, symbolic AI, and hybrid systems could decode. That claim names no interchange syntax.
- Appendix A separates the FASTRIC specification (the prompt at a formality level), the interaction protocol (the FSM), the interaction procedure (protocol plus expected patterns), and the execution trace. The 21-turn oracle lives in Table 2, outside the prompt language, and its rows have no criterion identifiers.

## Claim FAST-08

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: FASTRIC: Supplementary Materials
- URL: https://doi.org/10.17605/OSF.IO/PV6R3
- Type: source code

Notes:
- The project description and README list experimental data for 240 runs, twelve representative traces, a results spreadsheet, and a Python notebook that redraws Figures 2 and 3. No grammar, schema, or language implementation is in the file list.
- This confirms the paper’s definition is the prose and the Appendix C examples. The supplement does not add a formal syntax the HTML omitted. The paper links no grammar, schema, or language repository.

## Claim ACDL-01

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: A Language for Describing Agentic LLM Contexts
- URL: https://arxiv.org/html/2605.01920
- Type: research paper

Notes:
- ACDL specifies the structure and dynamics of the context an agentic controller sends to an LLM at each step: which role messages appear, in what order, from which sources, and under which conditions, independently of wording and of any codebase (Abstract; §4, including the scope paragraph and Figure 2). It describes how existing state and history are linearized into a context, not how that state was produced, and not agent logic, tools, retrieval, or model behavior (§4).
- The page title is “A Language for Describing Agentic LLM Contexts.” The language name ACDL appears in the abstract. Authors: Noga Peleg Pelc, Gal A. Kaminka, and Yoav Goldberg. arXiv 2605.01920 v1, February 27, 2026. Venue: ACM CAIS ’26. DOI: 10.1145/3786335.3813126. Tooling site named by the paper: https://www.acdlang.org.

## Claim ACDL-02

Date: 2026-12-12
Status: mixed
Confidence: high

Source:
- Label: A Language for Describing Agentic LLM Contexts
- URL: https://arxiv.org/html/2605.01920
- Type: research paper

Notes:
- The paper calls ACDL a formal language (Abstract; §1; §7) and says a parser exists (§1, §5), but it never prints a grammar. The definition is Appendix D, “ACDL: Formal Language Reference,” written as prose, tables, and example blocks. No EBNF, CFG, algebraic rules, XML schema, or JSON Schema appears.
- “Formal” here means a fixed notation a parser can read and render. It does not mean a published formal grammar. Do not reconstruct productions from the examples.

## Claim ACDL-03

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: A Language for Describing Agentic LLM Contexts, Appendix D
- URL: https://arxiv.org/html/2605.01920
- Type: research paper

Notes:
- Surface syntax, as printed, is a named spec `PromptName[idx1, idx2, ...]: { <prompt-blocks> }` (Appendix D, Specification Structure). Role markers are `S:`, `U:`, `A:`, `T:`, and completion-only `N:`, either one element on one line or a braced block (Role Messages). Content is `ALL_CAPS` templates, optional arguments such as `QUERY(sys.agent_name)`; camelCase calls such as `summarize(...)` and `range(start, stop, step)`; and `env` / `sys` / `resp` paths with `[indices]` (Context Variables, Templates, Functions). Time is `@T`, `@T-1`, `@T.I`, `@t.i`, `@t.substeps` (Indices; §4). Control is `ForEach(variable: iterable) { ... }`, `If` / `ElseIf` / `Else`, `Switch` / `Case` / `Default`, `break` / `continue`, and `PromptEndsHere when <condition>` (Control Flow, Early Termination). Reuse is `StrFrag` / `RolesFrag` plus `Frag Name[args]`, `Name var := expression` referenced as `$var`, `Mark n { ... }`, and `//` comments (Fragments, Name Definitions, Mark Blocks, Comments).
- These are the example shapes in Appendix D, not a grammar. Section 4’s React examples are figures and were not recovered as text.

## Claim ACDL-04

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: A Language for Describing Agentic LLM Contexts, Appendix D; implementation AST in nogaplab/ACDL
- URL: https://arxiv.org/html/2605.01920
- Type: research paper

Notes:
- In the paper, the apparatus that actually constrains the language is prose rules, not a schema. Two syntactic levels: outside a role, only role messages, markers, control flow, name definitions, role-fragment calls, and comments; inside a role, variables, functions, templates, control flow, string-fragment calls, marks, names, and `break`/`continue`. Nested roles are an error. `N:` is the only block in a completion spec, and control flow is forbidden on a single-line role (Appendix D, Scoping Rules, Role Messages). Indices use `+ - * / %`. Conditions use `== != < >` and `& |` (Indices, Control Flow). Naming is described as enforced: templates `ALL_CAPS`, functions camelCase, paths dotted (Identifiers and Naming Conventions).
- The paper does not give type rules. The parser the paper points at lives in the site’s repository, not in the paper: a hand-written recursive-descent parser (`src/parser.ts`) into a TypeScript discriminated union (`src/types.ts`: `prompt`, `role-message`, separate inside-role and outside-role loops and conditionals, `str-frag-def`, `roles-frag-def`, `name-def`, `end-block`, `mark-block`). Conditions are stored as token lists, not as a typed expression grammar. There is no JSON Schema file. `extension/syntaxes/acdl.tmLanguage.json` is highlighting only. Repository: https://github.com/nogaplab/ACDL.

## Claim ACDL-05

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: A Language for Describing Agentic LLM Contexts, §§4–7 and Appendix D
- URL: https://arxiv.org/html/2605.01920
- Type: research paper

Notes:
- Each construct describes what the model is shown, not a program that runs. A spec is the message sequence at time `@T`: roles label API roles, templates stand for text defined elsewhere, `env`/`sys`/`resp` read external immutable state, functions are pure and unspecified in ACDL, `ForEach`/`If`/`Switch` include or repeat messages or pieces, `PromptEndsHere` truncates that step’s context, fragments expand in place, and `Mark` is presentational only (Appendix D, Mark Blocks: “do not affect prompt semantics or scoping”). The consumer in the paper is a human reader or a renderer (§5, §7). Section 6 says it is not designed to be executed or to produce prompts directly.
- Checked statically only as syntax and scope: the paper says the language enforces the scoping and naming rules and that a parser exists. It does not check that `sys`/`env` fields exist, that function names mean anything, or that template wording is present. Those are assumed or written elsewhere (§4, Functions).

## Claim ACDL-06

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: A Language for Describing Agentic LLM Contexts, §4 and Appendix D
- URL: https://arxiv.org/html/2605.01920
- Type: research paper

Notes:
- Formal: message order, role markers, indices, control-flow shape, fragment boundaries, and name bindings. Natural language, by design: the characters inside a template, the glue between pieces inside a message, the meaning of a function, the layout of `sys`/`env`/`resp`, and provider fields such as `tools`, which footnote 3 leaves to a comment or an accompanying description (§4; Appendix D, Templates and Functions). Comments are part of the notation and are rendered; they are not structure.
- The split is explicit: context engineering is structure and source; prompt engineering is wording (§2, “Describing Contexts vs Prompts”).

## Claim ACDL-07

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: ACDL repository README and checker; paper §6
- URL: https://github.com/nogaplab/ACDL/blob/main/src/acdl-check.ts
- Type: source code

Notes:
- Validation in the paper is the scoping and well-formedness rules in Appendix D, plus the claim of a parser, a VS Code plugin, and a skill that help author specs (§5). The implementation’s checker (`acdl-check.ts`, as fetched from `main`) treats a successful parse as validity and then adds two file-wide checks the grammar cannot do: a `$name` that is never bound, and a `Frag` whose `StrFrag` or `RolesFrag` is never defined. The comment in that file says scoping is not formally lexical, so resolution is file-wide on purpose. The README for the same tree says the parser is deliberately forgiving (case, optional punctuation, `elif`, `#` comments, bare `for`) and points at §13 of `acdl-agent/acdl-language.md` for the tolerance table. Canonical spelling is what the renderer prints.
- This checker is a structural lint of a `.acdl` file. It does not execute the spec, and it does not hash dependencies. `acdl-check.ts` is not named in the paper.

## Claim ACDL-08

Date: 2026-12-12
Status: mixed
Confidence: high

Source:
- Label: what-is-an-acdl-spec.txt and acdl-agent/acdl-language.md in nogaplab/ACDL
- URL: https://github.com/nogaplab/ACDL/blob/main/what-is-an-acdl-spec.txt
- Type: specification

Notes:
- ACDL is a new `.acdl` file format, not an overlay on an existing document. One file may hold several prompt specs and fragment definitions (Appendix D). The paper’s target is a diagram that can also be drawn on a whiteboard (Abstract, §5, §7). The companion note says a spec “maps mechanically onto code” as a blueprint for a `build_messages()` function and calls it “executable-in-spirit,” while §6 says the language is not designed to be executed or to produce prompts. Both can be true only if “executable” means a human or a model can transcribe it into code, which §5 reports only anecdotally and leaves as future work.
- Nothing in the paper embeds ACDL in Markdown, YAML, or a skill file. The “Claude Code skill” in §5 is an authoring aid for `.acdl`, not a dialect of Agent Skills.

## Claim SPL-01

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: Structured Prompt Language: Declarative Context Management for LLMs
- URL: https://arxiv.org/pdf/2602.21257
- Type: research paper

Notes:
- SPL is a standalone, SQL-shaped query language for allocating a token budget across context sources and then asking a model to synthesize an answer (§1, §2, §4). SELECT gathers context; GENERATE triggers synthesis; the `.spl` file is the program. Author: Wen G. Gong. arXiv:2602.21257v1, submitted 23 February 2026. Manuscript date on page 1: February 22, 2026. Grammar banner in Appendix F: SPL formal grammar v1.0, February 12, 2026. HTML was unavailable; the text is from the PDF.
- The abstract’s cost and boilerplate figures are evaluation claims (§8). They are not part of the language definition.

## Claim SPL-02

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: Structured Prompt Language: Declarative Context Management for LLMs
- URL: https://arxiv.org/pdf/2602.21257
- Type: research paper

Notes:
- The language is defined as a context-free, claimed-LL(1) EBNF, parsed by a hand-written recursive-descent parser into Python dataclass AST nodes (§4.7, §6.1.2, Table 4, Appendix F). There is no JSON Schema, XML schema, or type system. §10.1 says typed schemas for sources, memory values, and function signatures do not exist yet, and that mechanized LL(1) checking is future work.
- Several productions are English inside the EBNF: `func_body = { any character except "$$" }`, and the same style for strings and comments (Appendix F, pp. 43–44). Keywords are declared case-insensitive.

## Claim SPL-03

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: Structured Prompt Language: Declarative Context Management for LLMs
- URL: https://arxiv.org/pdf/2602.21257
- Type: research paper

Notes:
- A program is a sequence of statements: `PROMPT`, `CREATE FUNCTION`, `EXPLAIN`, or `EXECUTE` (Appendix F). The core query (§4.2, Listing 1) is `PROMPT answer_question` / `WITH BUDGET 8000 tokens` / `USING MODEL claude-sonnet-4-5` / `SELECT` sources / `WHERE` / `ORDER BY` / `GENERATE detailed_answer(...)` / `WITH OUTPUT BUDGET …, TEMPERATURE …, FORMAT markdown`, plus optional `STORE RESULT IN memory.<key>`.
- Built-in sources (Table 2, §4.3): `system_role("...")`, `context.<field>`, `rag.query("...", top_k=N)`, `memory.get("key")`. CTEs are `WITH <name> AS ( ... )` (§4.4). Functions are `CREATE FUNCTION … RETURNS … AS $$ … $$` (§4.5). `EXPLAIN PROMPT <name>` does not run the query (§4.6). Comments are `--`.

## Claim SPL-04

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: Structured Prompt Language: Declarative Context Management for LLMs, Appendix F
- URL: https://arxiv.org/pdf/2602.21257
- Type: research paper

Notes:
- Appendix F (pp. 42–44), not the shortened Listing 5, is the definition. Shape: `prompt_stmt = "PROMPT" IDENT header_clauses cte_block? select_clause where_clause? order_clause? generate_clause store_clause?`. Header clauses are optional `WITH BUDGET INTEGER TOKENS`, `USING MODEL (IDENT | STRING)`, and `CACHE FOR INTEGER IDENT`. `cte_body = prompt_stmt | ( select_clause from_clause? where_clause? ("LIMIT" INTEGER "TOKENS")? )`. A select item is `source_expr ("AS" IDENT)? ("LIMIT" INTEGER "TOKENS")?`. `generate_opt` is `OUTPUT BUDGET`, `TEMPERATURE`, or `FORMAT IDENT`. `EXECUTE PROMPT IDENT` takes optional `WITH PARAMS`. Expressions allow dotted names, literals, calls, `+`/`-`, and `@IDENT`.
- The intermediate model in the paper is Table 4: `PromptStatement`, `SelectItem`, `CTEClause`, `GenerateClause`, `CreateFunctionStatement`, `ExplainStatement`, `ExecuteStatement`. The optimizer then builds an `ExecutionPlan` (§6.1.4). No schema for that AST is published in the paper.

## Claim SPL-05

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: Structured Prompt Language: Declarative Context Management for LLMs
- URL: https://arxiv.org/pdf/2602.21257
- Type: research paper

Notes:
- SELECT names context and produces no user-visible answer; GENERATE is the synthesis step (§2.2). The executor resolves sources, truncates to the plan, checks a hash of the rendered prompt, assembles one prompt string, and calls an LLM adapter (§6.1.5). Budgets and limits are inputs to that optimizer (Algorithm 1), not types.
- Quoted strings stay natural language and are not interpreted: `system_role` text, `rag.query` text, string arguments to GENERATE, and `CREATE FUNCTION` bodies (`func_body` is unparsed text; §10.4). `FORMAT json` is asked of the model by prompting; §7.6 says it is not enforced by a grammar or schema. `USING MODEL auto` and Mixture-of-Models routing are runtime keyword heuristics (§9.2), not extra grammar. Cache identity is a hash of the full rendered prompt (§6.1.5, §7.7).

## Claim SPL-06

Date: 2026-12-12
Status: mixed
Confidence: high

Source:
- Label: Structured Prompt Language: Declarative Context Management for LLMs
- URL: https://arxiv.org/pdf/2602.21257
- Type: research paper

Notes:
- Static checks named in §6.1.3 are name resolution of aliases used in GENERATE and WHERE, a warning when the sum of `LIMIT`s exceeds `WITH BUDGET`, call-shape checking (`rag.query` needs a string), and duplicate prompt, alias, or CTE names. `spl validate` is the command cited in §8.1. `EXPLAIN` runs with no model call. Text2SPL retries validation up to three times (§9.1, §9.4). §10.4 says the validator checks syntactic structure, not the meaning of string literals.
- “Type checking” here is call-shape checking. §10.1 denies a type system. The budget check is a warning. The reference analyzer on `main` (`spl/analyzer.py`, fetched 2026-12-12) warns on undefined GENERATE identifiers and does not implement the WHERE name check the paper states.

## Claim SPL-07

Date: 2026-12-12
Status: supports
Confidence: high

Source:
- Label: Structured Prompt Language: Declarative Context Management for LLMs
- URL: https://arxiv.org/pdf/2602.21257
- Type: research paper

Notes:
- SPL is a new file format, `.spl`, and a compiler pipeline from that file to an execution plan and then to a prompt string (Figure 1, §6.1). It is not an overlay on Markdown or YAML. §7.2 contrasts it with Prompty. §10.3 says SPL is meant to complement DSPy and LangChain. Text2SPL compiles natural language into a whole `.spl` script (§9.1). SPL-flow is a host graph around those scripts (§9.4). Repositories named by the paper: https://github.com/digital-duck/SPL, https://github.com/digital-duck/SPL-flow, https://github.com/digital-duck/SPL-LLM. Footnote 1 points at https://github.com/eshraw/structured-prompt-language and says that project is an unrelated XML template language.
- There is no document-level opt-in flag. Either the file is SPL, or the parser rejects it (§10.4).

## Claim SPL-08

Date: 2026-12-12
Status: contradicts
Confidence: high

Source:
- Label: SPL repository grammar versus Appendix F and the paper’s examples
- URL: https://raw.githubusercontent.com/digital-duck/SPL/main/docs/grammar.ebnf
- Type: specification

Notes:
- §4.7 says Appendix F is also `docs/grammar.ebnf`. That file’s only commit is 2026-02-12, and its `cte_body` is select-only. Appendix F (PDF pp. 42–43) is `cte_body = prompt_stmt | ( select_clause … )`. Listing 7 (§9.3) is a third shape: a CTE body with `SELECT` then `GENERATE` and no inner `PROMPT`, which matches neither production. Appendix C Listing 12 uses the nested `PROMPT` form, which matches Appendix F and the parser’s `_parse_inner_prompt`, and does not match `grammar.ebnf`.
- `USING MODELS … | auto` (§9.5) is absent from Appendix F. Listing 1’s unquoted `claude-sonnet-4-5` is outside `IDENT` (letters, digits, underscore only). The February 14, 2026 parser already accepted hyphenated model names, optional `GENERATE`, `VERSION`, and `SCHEMA`; none of those are in Appendix F. `ON GRID` / `WITH VRAM` appear only in later `main` parser commits (March 2026). The repo also contains `docs/SPL2/spl2-specification-v2.md`, an additive workflow dialect the paper does not cite.
