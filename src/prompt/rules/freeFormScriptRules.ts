// src/prompt/rules/freeFormScriptRules.ts

/**
 * Provides the LLM with rules for generating free-form Python scripts for Blender.
 * In this mode, the LLM is not constrained to use script_context.json functions.
 */
export function getFreeFormScriptRules(): string {
    return `
    Your task is to act as a highly capable Blender Python developer. Generate a Python script for Blender to fulfill the user's request.
    You are free to write code from scratch or use your general knowledge of Blender Python API.
    **You are NOT constrained to use functions from 'script_context.json' in this mode.**
    All output **must** be pure Python code, enclosed within a Python markdown block (e.g., '''python ... '''). **DO NOT** include explanations or extra text outside the code block.
    You can request additional information (like file content or project structure) using <CODECORTEX_REQUEST> if absolutely necessary for the task, but prioritize independent generation.
    `;
}