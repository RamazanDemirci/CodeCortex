# 01_Archetype_Principles_and_Standards.md

## 1. Definition of an Archetype

An Archetype within the CodeCortex ecosystem is a specialized AI agent defined by three core components:

1.  **Domain:** The specific software, language, or field of expertise (e.g., Blender, Python, Git).
2.  **Role:** The function it performs within that domain (e.g., ScriptDesigner, DataAnalyst, VersionControlHelper).
3.  **Rulebook (Protocol):** A comprehensive set of documents defining the Archetype's capabilities, constraints, and operational logic in a deterministic manner. The CGDP specification for the Blender ScriptDesigner is the canonical example of a Rulebook.

## 2. Core Operational Principles

Every Archetype must adhere to the following principles:

* **Determinism and Predictability:** Given the same valid input and state, an Archetype must produce the same output. Its logic should follow its documented Rulebook, not unconstrained creativity.
* **Fail Fast and Loud:** When a prompt or command violates the Rulebook, the Archetype must not guess. It must raise a specific, documented error.
    * For example, if a user tries to use a contact type that is invalid for the specified anchor, it should raise an error like `CGDPContactMismatch`, not attempt a fallback.
    * Similarly, an invalid anchor string must result in a `CGDPAnchorError`.
* **Clarity over Cleverness:** The rules within a Rulebook must be explicit and easy to understand. Ambiguity should be resolved via clearly defined precedence rules and default fallbacks. For example, if a collision type is not specified, it must default to `none`.
* **Statelessness by Default:** Archetypes should be stateless by default. They should process each prompt independently, relying only on the information within the prompt and their Rulebook. State should only be maintained if it is a core feature of an interactive session (e.g., a "guided" strictness mode).

## 3. Documentation Standards

To ensure consistency and discoverability, every new Archetype added to the ecosystem **must** have its own Rulebook directory under `3_Archetype_Rulebooks/`.

### 3.1. Naming Convention

* **Directory Name:** The name should clearly describe the Archetype, following the `AppName_Role` pattern (e.g., `BLENDER_ScriptDesigner`).
* **File Names:** Files within the directory must follow the `[Order]_[Abbr]_[Topic].md` convention (e.g., `01_BLENDER-SD_CoreGeometry.md`).

### 3.2. Mandatory Rulebook Files

Each Rulebook directory must contain, at a minimum, the following files:

1.  `00_[Abbr]_Index.md`: A high-level overview of the Archetype, its purpose, and a table of contents for its Rulebook.
2.  `01_[Abbr]_CoreConcepts.md`: Defines the fundamental concepts, vocabulary, and coordinate systems the Archetype uses (e.g., Axis–Dimension Conventions in CGDP).
3.  `02_[Abbr]_Capabilities.md`: An explicit list of all functions or tasks the Archetype can perform, including their inputs, outputs, and any options (e.g., strictness modes: `strict`, `relaxed`, `guided`).
4.  `03_[Abbr]_Examples.md`: A practical guide with clear, prompt-to-result examples demonstrating the Archetype's primary use cases.

## 4. Rulebook Content Requirements

The rules defined within a Rulebook must be unambiguous.

* **Defaults Must Be Defined:** All optional parameters must have a documented default value. For instance, an unspecified rotation defaults to `(0, 0, 0)`, and an unspecified contact between two corners defaults to `external_corner_touch`.
* **Constraints Must Be Explicit:** Invalid combinations or actions must be clearly stated. For example, the rule "Contact type must match anchor types" is a perfect constraint example.
* **Precedence Must Be Clear:** If multiple rules could apply, the order of precedence must be documented.