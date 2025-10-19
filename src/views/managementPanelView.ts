// src/views/managementPanelView.ts

import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import * as fsp from 'fs/promises';
import { getRagService } from '../services/ragService';
import { logError, logInfo } from '../logger';

async function addDirectoryContentsRecursivelyLocally(ragService: any, collection: string, directoryPath: string, progress: vscode.Progress<{ message?: string; increment?: number }>) {
    const ignorePatterns = ['node_modules', '.git', '.vscode', 'dist', 'out', 'build', '__pycache__', '.env'];
    const allowedExtensions = ['.js', '.ts', '.jsx', '.tsx', '.py', '.go', '.rs', '.md', '.json', '.html', '.css', '.scss', '.yaml', '.yml'];
    let filesAdded = 0;
    const traverseAndAdd = async (currentPath: string) => {
        const entries = await fsp.readdir(currentPath, { withFileTypes: true });
        for (const entry of entries) {
            const fullPath = path.join(currentPath, entry.name);
            if (entry.isDirectory()) {
                if (ignorePatterns.includes(entry.name)) { continue; }
                await traverseAndAdd(fullPath);
            } else if (entry.isFile()) {
                const fileExtension = path.extname(fullPath).toLowerCase();
                if (allowedExtensions.includes(fileExtension)) {
                    try {
                        const content = await fsp.readFile(fullPath, 'utf-8');
                        const stats = await fsp.stat(fullPath);
                        if (stats.size > 1 * 1024 * 1024) {
                            progress.report({ message: `Skipping large file: ${path.basename(fullPath)}` });
                            continue;
                        }
                        await ragService.addOrUpdateDocument(collection, { id: fullPath, text: content, metadata: { filePath: fullPath, type: 'file', timestamp: new Date().toISOString() } });
                        filesAdded++;
                        progress.report({ message: `Adding ${path.basename(fullPath)}... Total: ${filesAdded}` });
                    } catch (fileError: any) {
                        logError(`Error adding file ${fullPath}: ${fileError.message}`);
                    }
                }
            }
        }
    };
    await traverseAndAdd(directoryPath);
    return filesAdded;
}

export class ManagementPanelView {
    public static currentPanel: ManagementPanelView | undefined;
    public static readonly viewType = 'codecortex.managementPanel';
    private readonly _panel: vscode.WebviewPanel;
    private _disposables: vscode.Disposable[] = [];
    private readonly _extensionPath: string;
    private ragService: any;

    public static createOrShow(extensionPath: string) {
        const column = vscode.window.activeTextEditor ? vscode.window.activeTextEditor.viewColumn : undefined;
        if (ManagementPanelView.currentPanel) {
            ManagementPanelView.currentPanel._panel.reveal(column);
            return;
        }
        const panel = vscode.window.createWebviewPanel(
            ManagementPanelView.viewType,
            'CodeCortex RAG Management',
            column || vscode.ViewColumn.One,
            { enableScripts: true, localResourceRoots: [vscode.Uri.file(path.join(extensionPath, 'out'))] }
        );
        ManagementPanelView.currentPanel = new ManagementPanelView(panel, extensionPath);
    }

    private constructor(panel: vscode.WebviewPanel, extensionPath: string) {
        this._panel = panel;
        this._extensionPath = extensionPath;
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
        this._panel.webview.html = this._getHtmlForWebview(this._panel.webview, extensionPath);
        this.ragService = getRagService();

        this._panel.webview.onDidReceiveMessage(
            async message => {
                const defaultArchetypeConfigPath = path.join(this._extensionPath, 'resources', 'default_archetype_config.json');

                if (!this.ragService) {
                    logError('RAG Service not initialized in panel.');
                    vscode.window.showErrorMessage('RAG servisi başlatılmamış. Lütfen uzantıyı yeniden yükleyin.');
                    return;
                }

                switch (message.command) {
                    case 'get-llm-settings':
                        try {
                            const config = vscode.workspace.getConfiguration('codecortex.llm');
                            const provider = config.get<string>('provider', 'Gemini');
                            const apiKeys = config.get<{ [key: string]: string }>('apiKeys') || {};
                            const agentEndpoint = config.get<string>('agentEndpoint') || ''; 
                            
                            if (!apiKeys.Gemini) { apiKeys.Gemini = ''; }
                            if (!apiKeys.OpenAI) { apiKeys.OpenAI = ''; }
                            
                            this._panel.webview.postMessage({ command: 'update-llm-settings', payload: { provider, apiKeys, agentEndpoint } });
                        } catch (e: any) { logError(`Error getting LLM settings: ${e.message}`); }
                        return;

                    case 'save-llm-settings':
                        try {
                            const { provider, apiKey, agentEndpoint } = message.payload;
                            const config = vscode.workspace.getConfiguration('codecortex.llm');
                            await config.update('provider', provider, vscode.ConfigurationTarget.Global);
                            await config.update('agentEndpoint', agentEndpoint, vscode.ConfigurationTarget.Global);

                            const currentApiKeys = config.get<{ [key: string]: string }>('apiKeys') || {};
                            currentApiKeys[provider] = apiKey;
                            await config.update('apiKeys', currentApiKeys, vscode.ConfigurationTarget.Global);
                            vscode.window.showInformationMessage(`${provider} ayarları başarıyla kaydedildi!`);
                        } catch (e: any) {
                            logError(`Error saving LLM settings: ${e.message}`);
                            vscode.window.showErrorMessage('LLM ayarları kaydedilemedi.');
                        }
                        return;
                    
                    case 'get-rag-settings':
                        try {
                            const config = vscode.workspace.getConfiguration('codecortex.rag');
                            const url = config.get<string>('serviceUrl', 'http://localhost:8000');
                            const authToken = config.get<string>('authToken', ''); 

                            this._panel.webview.postMessage({
                                command: 'update-rag-settings',
                                payload: { url, authToken }
                            });
                        } catch (e: any) { logError(`Error getting RAG settings: ${e.message}`); }
                        return;

                    case 'save-rag-settings':
                        try {
                            const { url, authToken } = message.payload;
                            const config = vscode.workspace.getConfiguration('codecortex'); 
                            
                            const currentRagConfig = config.get<{ serviceUrl: string, authToken: string }>('rag') || { serviceUrl: 'http://localhost:8000', authToken: '' };
                            
                            currentRagConfig.serviceUrl = url;
                            currentRagConfig.authToken = authToken;

                            await config.update('rag', currentRagConfig, vscode.ConfigurationTarget.Global);

                            vscode.window.showInformationMessage(`RAG Servis ayarları başarıyla kaydedildi!`);
                        } catch (e: any) {
                            logError(`[RAG Save Error] ${e.message}`);
                            vscode.window.showErrorMessage('RAG Servis ayarları kaydedilemedi.');
                        }
                        return;
                    
                    case 'get-rag-collections':
                        try {
                            if (!fs.existsSync(defaultArchetypeConfigPath)) {
                                logError(`Default archetype_config.json not found at: ${defaultArchetypeConfigPath}`);
                                this._panel.webview.postMessage({ command: 'update-rag-collections', payload: [] });
                                return;
                            }
                            const fileContent = fs.readFileSync(defaultArchetypeConfigPath, 'utf-8');
                            const archetypes = JSON.parse(fileContent);
                            this._panel.webview.postMessage({ command: 'update-rag-collections', payload: archetypes });
                        } catch (e: any) { logError(e); }
                        return;

                    case 'add-new-archetype':
                        try {
                            const newArchetype = message.payload;
                            let archetypes: any[] = [];
                            if (fs.existsSync(defaultArchetypeConfigPath)) {
                                const existingContent = fs.readFileSync(defaultArchetypeConfigPath, 'utf-8');
                                archetypes = JSON.parse(existingContent);
                            }
                            archetypes.push(newArchetype);
                            fs.writeFileSync(defaultArchetypeConfigPath, JSON.stringify(archetypes, null, 2), 'utf-8');
                            this._panel.webview.postMessage({ command: 'update-rag-collections', payload: archetypes });
                            vscode.window.showInformationMessage(`Archetype '${newArchetype.label}' added.`);
                        } catch (e: any) { logError(e); }
                        return;

                    case 'get-documents-for-collection':
                        try {
                            const collectionName = message.payload.collection;
                            if (!collectionName) return;
                            const documents = await this.ragService.getDocuments(collectionName);
                            this._panel.webview.postMessage({ command: 'update-documents-list', payload: documents });
                        } catch (e: any) { logError(e); }
                        return;

                    case 'remove-document-from-rag':
                        try {
                            const { collection, id } = message.payload;
                            await this.ragService.removeDocument(collection, id);
                            const documents = await this.ragService.getDocuments(collection);
                            this._panel.webview.postMessage({ command: 'update-documents-list', payload: documents });
                        } catch (e: any) { logError(e); }
                        return;

                    case 'add-path-to-rag':
                        const { collection, path: inputPath } = message.payload;
                        if (!collection || !inputPath) {
                            vscode.window.showErrorMessage('Collection or path missing.');
                            return;
                        }
                        try {
                            await vscode.window.withProgress({
                                location: vscode.ProgressLocation.Notification,
                                title: `RAG: Adding '${path.basename(inputPath)}' to '${collection}'`,
                                cancellable: false
                            }, async (progress) => {
                                const stats = await fsp.stat(inputPath);
                                if (stats.isFile()) {
                                    progress.report({ message: `Adding file: ${path.basename(inputPath)}...` });
                                    const content = await fsp.readFile(inputPath, 'utf-8');
                                    await this.ragService.addOrUpdateDocument(collection, { id: inputPath, text: content, metadata: { filePath: inputPath, type: 'file', timestamp: new Date().toISOString() } });
                                    vscode.window.showInformationMessage(`Added file: '${path.basename(inputPath)}' to '${collection}'.`);
                                    logInfo(`Successfully added single file: ${inputPath}`);
                                } else if (stats.isDirectory()) {
                                    progress.report({ message: `Starting directory scan...` });
                                    const addedFilesCount = await addDirectoryContentsRecursivelyLocally(this.ragService, collection, inputPath, progress);
                                    vscode.window.showInformationMessage(`Finished adding directory contents for '${path.basename(inputPath)}'. Added ${addedFilesCount} files.`);
                                    logInfo(`Successfully added directory contents for: ${inputPath}`);
                                } else {
                                    vscode.window.showErrorMessage(`Path is neither a file nor a directory: ${inputPath}`);
                                    logError(`Invalid path type for add-path-to-rag: ${inputPath}`);
                                    return;
                                }
                            });
                            const documents = await this.ragService.getDocuments(collection);
                            this._panel.webview.postMessage({ command: 'update-documents-list', payload: documents });
                        } catch (e: any) {
                            if (e.code === 'ENOENT') {
                                vscode.window.showErrorMessage(`File or directory not found: ${inputPath}`);
                                logError(`Path not found for add-path-to-rag: ${inputPath}`);
                            } else {
                                vscode.window.showErrorMessage(`Error adding path to RAG: ${e.message}`);
                                logError(`Error in add-path-to-rag for ${inputPath}: ${e.message}`);
                            }
                        }
                        return;
                }
            },
            null, this._disposables
        );
    }

    public dispose() {
        ManagementPanelView.currentPanel = undefined;
        this._panel.dispose();
        while (this._disposables.length) { const x = this._disposables.pop(); if (x) { x.dispose(); } }
    }

    private _getHtmlForWebview(webview: vscode.Webview, extensionPath: string) {
        const scriptUri = webview.asWebviewUri(vscode.Uri.file(path.join(extensionPath, 'out', 'webview.js')));
        const nonce = getNonce();
        return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>CodeCortex Management</title></head><body><div id="root"></div><script nonce="${nonce}" src="${scriptUri}"></script></body></html>`;
    }
}

function getNonce() {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 32; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}