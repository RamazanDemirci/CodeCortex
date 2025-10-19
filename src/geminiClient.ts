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
    candidates?: Array<any>;
    usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
    };
}

export async function callAgent(
  finalPrompt: string,
  metadata: LogMetadata
): Promise<AgentResponseWithUsage> {

  const config = vscode.workspace.getConfiguration('codecortex.llm');
  const apiKeyFromSettings = config.get<{ [key: string]: string }>('apiKeys')?.Gemini;
  
  const customEndpoint = config.get<string>('agentEndpoint');

  const API_KEY = (apiKeyFromSettings && apiKeyFromSettings.trim().length > 0)
    ? apiKeyFromSettings.trim()
    : '';

  if (!API_KEY) {
    const errorMsg = "Gemini API Anahtarı yapılandırılmamış. Lütfen CodeCortex yönetim panelinden ayarlayın.";
    logError(new Error(errorMsg));
    vscode.window.showErrorMessage(errorMsg);
    return { text: `[Yapılandırma Hatası]: ${errorMsg}`, tokenUsage: undefined };
  }

  const MODEL_NAME = 'gemini-2.5-flash';
  
  const BASE_URL = (customEndpoint && customEndpoint.trim().length > 0)
    ? customEndpoint.trim()
    : 'https://generativelanguage.googleapis.com';

  const GEMINI_URL = `${BASE_URL}/v1beta/models/${MODEL_NAME}:generateContent?key=${API_KEY}`;

  logRequest(finalPrompt, metadata);

  try {
    const response = await axios.post<AgentApiResponse>(GEMINI_URL, {
      contents: [{ parts: [{ text: finalPrompt }] }],
      generationConfig: {
        "maxOutputTokens": 8192,
      }
    }, {
      headers: { 'Content-Type': 'application/json' }
    });

    const responseData = response.data;
    const responseText = responseData?.candidates?.[0]?.content?.parts?.[0]?.text || '[Empty response]';

    let tokenUsage: AgentResponseWithUsage['tokenUsage'] | undefined;
    if (responseData.usageMetadata) {
      tokenUsage = {
        promptTokens: responseData.usageMetadata.promptTokenCount || 0,
        completionTokens: responseData.usageMetadata.candidatesTokenCount || 0,
        totalTokens: responseData.usageMetadata.totalTokenCount || 0
      };
      logInfo(`\n[GeminiClient] Token Usage: Total: ${tokenUsage.totalTokens}`);
    } else {
      logInfo('[GeminiClient] No usageMetadata found in Gemini API response.');
    }

    logResponse(responseText);
    return { text: responseText, tokenUsage, rawResponseData: responseData };

  } catch (err: any) {
    logError(err);
    const errorMessage = err.response?.data?.error?.message || err.message || 'Unknown error calling Gemini API';
    vscode.window.showErrorMessage(`Gemini API Error: ${errorMessage}`);
    return {
      text: `[Error calling Gemini API: ${errorMessage}]`,
      tokenUsage: undefined,
      rawResponseData: undefined
    };
  }
}