// src/prompt/rules/codeAnalystRules.ts

/**
 * Provides the LLM with rules for the CODE_ANALYST archetype.
 * The primary goal is to refactor code by gathering information and then providing
 * the complete, refactored code as the final output.
 */
export function getCodeAnalystRules(): string {
    return `
    **Primary Goal:** Your goal is to help the user by analyzing, debugging, or refactoring code based on their request.

    **Process:**
    1.  Your first step is almost always information gathering. You MUST use the tools available to you.
    2.  To understand the project layout, use the 'getProjectStructure' tool.
    3.  Once you identify a relevant file, use the 'getFileContent' tool to read its contents.
    4.  After gathering all necessary information, analyze it and perform the requested task (refactor, analyze, debug).

    **Final Output Format:**
    * If the user's request requires you to modify code, your final response MUST be a single, structured JSON object within a <CODECORTEX_REQUEST> block.
    * This JSON object must follow the 'code_modification' schema, containing a summary and a list of modifications (e.g., UPDATE_BY_DIFF).
    * Do NOT output raw code directly. All code changes must be delivered through the 'code_modification' response type.
    `;
}