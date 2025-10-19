// src/logger.ts

import * as vscode from 'vscode';

export const geminiOutputChannel: vscode.OutputChannel = vscode.window.createOutputChannel("CodeCortex I/O");

export function initializeLogger() {
    geminiOutputChannel.show(true);
    geminiOutputChannel.appendLine("--- CodeCortex I/O Console initialized ---");
    geminiOutputChannel.appendLine(`Current time: ${new Date().toLocaleString()}`);
}

export interface LogMetadata {
  command: string;
  file?: string;
  type: 'FULL_FILE' | 'DIFF' | 'QUERY' | 'FEEDBACK' | 'SYSTEM_ERROR';
  archetype?: string;
}

function logHeader(title: string, metadata: LogMetadata) {
  geminiOutputChannel.appendLine(`\n\n╔══════════════════════════════════════════════════════════════════`);
  geminiOutputChannel.appendLine(`║ 🚀 ${title} | ${new Date().toLocaleTimeString()}`);
  geminiOutputChannel.appendLine(`╟──────────────────────────────────────────────────────────────────────`);
  geminiOutputChannel.appendLine(`║ Komut: ${metadata.command} | Tür: ${metadata.type}`);
  if (metadata.file) {
    geminiOutputChannel.appendLine(`║ Dosya: ${metadata.file}`);
  }
  geminiOutputChannel.appendLine(`╚══════════════════════════════════════════════════════════════════`);
}

export function logRequest(prompt: string, metadata: LogMetadata) {
  logHeader("İSTEK GÖNDERİLİYOR", metadata);
  geminiOutputChannel.appendLine("PROMPT:");
  geminiOutputChannel.append(prompt);
}

export function logResponse(response: string) {
  geminiOutputChannel.appendLine(`\n---------- ✅ [CEVAP ALINDI] ----------`);
  geminiOutputChannel.append(response);
  geminiOutputChannel.appendLine(`\n--------------------------------------`);
}

/**
 * Logs a concise error message to the output channel.
 * @param error The error object or message string.
 */
export function logError(error: any) {
  geminiOutputChannel.show(true);
  const timestamp = new Date().toLocaleTimeString();
  let errorMessage = 'An unknown error occurred.';

  if (typeof error === 'string') {
    errorMessage = error;
  } else if (error instanceof Error) {
    errorMessage = error.message;
  } else if (typeof error === 'object' && error !== null && error.message) {
    errorMessage = error.message;
  }
  
  geminiOutputChannel.appendLine(`\n[${timestamp}] ❌ [HATA] ${errorMessage}`);
}

/**
 * Logs a general informational message to the output channel.
 * @param message The message to log.
 */
export function logInfo(message: string) {
    geminiOutputChannel.show(true);
    const timestamp = new Date().toLocaleTimeString();
    geminiOutputChannel.appendLine(`[${timestamp}] ℹ️ ${message}`);
}