import * as vscode from 'vscode';
import axios from 'axios';
import { logRequest, logResponse, logError, logInfo, LogMetadata } from './logger';

export interface AgentResponseWithUsage {
  text: string;
  tokenUsage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  rawResponseData?: any;
}

interface AgentApiResponse {
  choices?: Array<{ message: { content: string; }; }>;
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number; };
}

export async function callAgent(
  finalPrompt: string,
  metadata: LogMetadata
): Promise<AgentResponseWithUsage> {

  const config = vscode.workspace.getConfiguration('codecortex.llm');
  const apiKeyFromSettings = config.get<{ [key: string]: string }>('apiKeys')?.OpenAI;
  
  const ENDPOINT = config.get<string>('agentEndpoint');
  
  const API_KEY = (apiKeyFromSettings && apiKeyFromSettings.trim().length > 0)
    ? apiKeyFromSettings.trim()
    : '';

  if (!API_KEY || !ENDPOINT) {
    const missing = !API_KEY ? "API Anahtarı" : "Endpoint";
    const errorMsg = `OpenAI ${missing} yapılandırılmamış. Lütfen yönetim panelinden ayarlayın.`;
    logError(new Error(errorMsg));
    vscode.window.showErrorMessage(errorMsg);
    return { text: `[Yapılandırma Hatası]: ${errorMsg}`, tokenUsage: undefined };
  }

  const DEPLOYMENT_NAME = 'gpt-4o';
  const API_VERSION = '2024-02-01';
  const OPENAI_URL = `${ENDPOINT}/openai/deployments/${DEPLOYMENT_NAME}/chat/completions?api-version=${API_VERSION}`;

  logRequest(finalPrompt, metadata);

  try {
    const response = await axios.post<AgentApiResponse>(OPENAI_URL,
      {
        messages: [{ role: "user", content: finalPrompt }],
        max_tokens: 8192,
        temperature: 0.7,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'api-key': API_KEY
        }
      });

    const responseData = response.data;
    const responseText = responseData?.choices?.[0]?.message?.content?.trim() || '[API response was empty]';

    let tokenUsage: AgentResponseWithUsage['tokenUsage'] | undefined;
    if (responseData.usage) {
      tokenUsage = {
        promptTokens: responseData.usage.prompt_tokens || 0,
        completionTokens: responseData.usage.completion_tokens || 0,
        totalTokens: responseData.usage.total_tokens || 0
      };
      logInfo(`\n[OpenAIClient] Token Usage: Total: ${tokenUsage.totalTokens}`);
    } else {
      logInfo('[OpenAIClient] No usage data found in OpenAI API response.');
    }

    logResponse(responseText);
    return { text: responseText, tokenUsage, rawResponseData: responseData };

  } catch (err: any) {
    logError(err);
    const errorMessage = err.response?.data?.error?.message || err.message || 'Unknown error calling OpenAI API';
    vscode.window.showErrorMessage(`OpenAI API Error: ${errorMessage}`);
    return {
      text: `[OpenAI API Error: ${errorMessage}]`,
      tokenUsage: undefined,
      rawResponseData: err.response?.data
    };
  }
}