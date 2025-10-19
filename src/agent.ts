import * as vscode from 'vscode';
import { callAgent as callGemini, AgentResponseWithUsage as GeminiResponse } from './geminiClient';
import { callAgent as callOpenAI, AgentResponseWithUsage as OpenAIResponse } from './openaiClient';
import { LogMetadata } from './logger';

// Both client responses have the same structure, so we can use a single type.
export type AgentResponseWithUsage = GeminiResponse;

/**
 * Acts as a switchboard to call the correct LLM agent based on user settings.
 * It reads the configuration from VS Code's settings and delegates the call
 * to either the Gemini or OpenAI client.
 *
 * @param finalPrompt The complete prompt to be sent to the LLM.
 * @param metadata Metadata for logging purposes.
 * @returns A promise that resolves to an object containing the LLM's text response and token usage.
 */
export async function callAgent(
  finalPrompt: string,
  metadata: LogMetadata
): Promise<AgentResponseWithUsage> {
  
  // 1. Read the provider setting from VS Code's configuration
  const config = vscode.workspace.getConfiguration('codecortex.llm');
  const provider = config.get<string>('provider', 'Gemini'); // Default to 'Gemini' if not set

  // 2. Call the appropriate client based on the selected provider
  if (provider === 'OpenAI') {
    return callOpenAI(finalPrompt, metadata);
  } else {
    // Default to Gemini for any other case
    return callGemini(finalPrompt, metadata);
  }
}