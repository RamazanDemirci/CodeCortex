// src/views/grafanaView.ts
import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs/promises';
import { callAgent } from '../agent';
import { createPrimedPrompt } from '../prompt';
// DEĞİŞİKLİK 1: 'getArchetypePrompt' fonksiyonunu import ediyoruz.
import { ArchetypeKeys, getArchetypePrompt } from '../archetypes';

export function registerGrafanaViewCommand(context: vscode.ExtensionContext) {

  const contextFile = path.join(vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || '', 'context', 'grafana_context.md');

  context.subscriptions.push(
    vscode.commands.registerCommand('extension.grafanaView', async () => {
      const panel = vscode.window.createWebviewPanel(
        'grafanaView', 'Grafana Lite', vscode.ViewColumn.One,
        { enableScripts: true, localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'out')] }
      );

      panel.webview.html = getWebviewContent(panel.webview, context.extensionUri);
      
      let contextContent: string | null = null;
      try {
        contextContent = await fs.readFile(contextFile, 'utf-8');
      } catch (error) {
        vscode.window.showWarningMessage('Grafana view için context dosyası okunamadı.');
        contextContent = 'Context dosyası yüklenemedi.';
      }

      panel.webview.onDidReceiveMessage(
        async (message) => {
          if (message.type === 'geminiPrompt') {
            const userQuery = message.prompt;
            const archetypeKey: ArchetypeKeys = 'CGDP_ARCHITECT';

            // --- DEĞİŞİKLİK 2: Prompt'u yeni asenkron yöntemle alıyoruz. ---
            const archetypePromptText = await getArchetypePrompt(archetypeKey);
            if (!archetypePromptText) {
                vscode.window.showErrorMessage(`Could not load prompt for archetype: ${archetypeKey}`);
                return;
            }

            // --- DEĞİŞİKLİK 3: 'createPrimedPrompt' fonksiyonunu doğru (3) argümanla çağırıyoruz. ---
            const finalPrompt = createPrimedPrompt(
              contextContent,
              userQuery,
              archetypePromptText // Mode ve Key yerine, doğrudan prompt metnini yolluyoruz.
            );

            const reply = await callAgent(
              finalPrompt,
              { command: 'grafanaViewQuery', type: 'QUERY' }
            );

            panel.webview.postMessage({ type: 'geminiResponse', text: reply });
          }
        },
        undefined,
        context.subscriptions
      );
    })
  );
}

// getWebviewContent ve getNonce fonksiyonları değişmeden kalır...
function getWebviewContent(webview: vscode.Webview, extensionUri: vscode.Uri): string {
    const scriptPath = vscode.Uri.joinPath(extensionUri, 'out', 'webview.js');
    const scriptUri = webview.asWebviewUri(scriptPath);
    const nonce = getNonce();

    return `<!DOCTYPE html>
      <html lang="en">
      <head>
          <meta charset="UTF-8">
          <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Grafana Lite</title>
      </head>
      <body>
          <div id="root"></div>
          <script nonce="${nonce}" src="${scriptUri}"></script>
      </body>
      </html>`;
}

function getNonce(): string {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 32; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}