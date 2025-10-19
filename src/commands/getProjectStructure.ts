// src/commands/getProjectStructure.ts

import * as vscode from 'vscode';
import { logInfo, logError } from '../logger';

async function generateFileTree(): Promise<string> {
    logInfo(`[generateFileTree] Starting file search...`);

    // --- DÜZELTME: Tarama işlemini hızlandırmak için yaygın olarak kullanılan
    // ve çok büyük olan klasörleri tarama dışı bırakıyoruz. ---
    const excludePattern = '{**/node_modules/**,**/dist/**,**/out/**,**/.git/**}';
    
    // findFiles metodu, .gitignore gibi ayarları da otomatik olarak dikkate alır.
    const files = await vscode.workspace.findFiles('**/*', excludePattern, 2000); // Max 2000 dosya
    
    // --- YENİ LOGLAMA: Taramanın bitip bitmediğini ve sonucunu görmek için ---
    logInfo(`[generateFileTree] File search completed. Found ${files.length} files.`);

    if (files.length === 0) {
        return "Workspace is empty or no files found.";
    }

    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders) return "No workspace folder open.";
    const rootPath = workspaceFolders[0].uri.path;

    const tree: any = {};
    for (const file of files) {
        const relativePath = file.path.substring(rootPath.length + 1);
        const parts = relativePath.split('/');
        
        let currentLevel = tree;
        for (let i = 0; i < parts.length; i++) {
            const part = parts[i];
            if (i === parts.length - 1) {
                currentLevel[part] = null;
            } else {
                if (!currentLevel[part]) {
                    currentLevel[part] = {};
                }
                currentLevel = currentLevel[part];
            }
        }
    }
    
    return "Project Structure:\n" + formatTree(tree);
}

function formatTree(tree: any, prefix = ''): string {
    let result = '';
    const entries = Object.entries(tree);
    entries.forEach(([key, value], index) => {
        const isLast = index === entries.length - 1;
        const connector = isLast ? '└── ' : '├── ';
        result += `${prefix}${connector}${key}\n`;
        if (value !== null) {
            const newPrefix = prefix + (isLast ? '    ' : '│   ');
            result += formatTree(value, newPrefix);
        }
    });
    return result;
}

export function registerGetProjectStructureCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.getProjectStructure';

    return vscode.commands.registerCommand(commandName, async () => {
        logInfo(`[Tool] getProjectStructure called.`);
        try {
            const fileTree = await generateFileTree();
            return fileTree;
        } catch (error: any) {
            logError(`[GetProjectStructure] Failed to generate file tree: ${error.message}`);
            throw error;
        }
    });
}