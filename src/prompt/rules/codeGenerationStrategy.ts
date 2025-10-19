// src/prompt/rules/codeGenerationStrategy.ts

/**
 * Provides the LLM with the core strategy for generating Python code.
 * This strategy focuses on prioritizing existing functions and strict output format.
 */
export function getCodeGenerationStrategyRules(): string {
    return `
    **CODE GENERATION STRATEGY:**
    1.  **Prioritize** using functions defined in 'script_context.json'. You have already ingested this file.
    2.  **Always** import and use suitable existing functions from 'script_context.json' for their intended purpose, rather than writing new or custom code.
    3.  All output **must** be pure Python code, enclosed within a Python markdown block (e.g., '''python ... '''). **DO NOT** include explanations or extra text outside the code block.
    4.  For function parameters (dimensions, names, locations), use the user's prompt, CGDP rules, and inference principles.
    `;
}