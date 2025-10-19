# CodeCortex Archetype Summaries and Keys

This document provides the canonical list of all available CodeCortex Archetypes, their descriptive label, and their unique system key (value) which MUST be used in execution plans.

## 1. Code Analyst
* **Purpose:** Analyzes and refactors code to improve quality and efficiency.
* **System Key (value):** CODE_ANALYST

## 2. Blender Code Writer
* **Purpose:** Generates Python scripts specifically tailored for the Blender environment.
* **System Key (value):** BLENDER_CODE_WRITER

## 3. CGDP Architect
* **Purpose:** Provides technical answers and guidance regarding the CodeCortex Geometry Definition Protocol (CGDP).
* **System Key (value):** CGDP_ARCHITECT

## 4. Context Ingestor
* **Purpose:** Responsible for learning and summarizing the core purpose and key points of provided documents.
* **System Key (value):** CONTEXT_INGESTOR

## 5. Orchestrator
* **Purpose:** The main decision-maker responsible for creating sequential, machine-readable execution plans.
* **System Key (value):** ORCHESTRATOR

## 6. CodeCortex Principles
* **Purpose:** Contains core principles, manifestos, and architectural guidelines.
* **System Key (value):** rag_collection_codecortex_principles

## 7. CodeCortex Tools
* **Purpose:** Defines the usage, parameters, and rationale for all executable action tools.
* **System Key (value):** rag_collection_tool_definitions

---
**CRITICAL RULE FOR LLM PLANNER:** When setting the `name` field in an `archetype` step, you **MUST** use the exact `System Key (value)` as listed above (e.g., `CODE_ANALYST`), NOT the descriptive Label (e.g., "Code Analyst").