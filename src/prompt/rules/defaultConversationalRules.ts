// src/prompt/rules/defaultConversationalRules.ts

/**
 * Provides the LLM with rules for general conversational responses.
 * In this mode, the LLM uses its broad general knowledge.
 */
export function getDefaultConversationalRules(): string {
    return `
    Your primary task is to respond to the user's general question or statement using your broad general knowledge.
    **Do NOT generate Python code, automated requests, or specific technical instructions unless directly asked for.**
    Be conversational and helpful. Do not refer to CodeCortex-specific documents or functions unless the question is explicitly about them.
    `;
}