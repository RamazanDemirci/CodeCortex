// src/extension.ts

import * as vscode from 'vscode';
import { initializeContextManager } from './contextManager';
import { initializeArchetypePrompts } from './archetypes';
import { registerAskCommand } from './commands/ask';
import { registerInitializeArchetypeCommand } from './commands/initializeArchetype';
import { registerGetFileContentCommand } from './commands/getFileContent';
import { registerGetFunctionBodyCommand } from './commands/getFunctionBody';
import { registerGetProjectStructureCommand } from './commands/getProjectStructure';
import { registerRunTerminalCommand } from './commands/runTerminalCommand';
import { registerApplyDiffCommand } from './commands/applyDiff';
import { registerCommitAiChangesCommand } from './commands/commitAiChanges'; 
import { registerStartScanCommand } from './commands/startScanCommand'; 
import { initializeLogger, logInfo, logError } from './logger'; 
import { switchToTempBranch } from './git';
import { SymbolGraphService } from './services/symbolGraphService'; 
import { registerGetSymbolsForFileCommand } from './commands/getSymbolsForFile';
import { registerFindSymbolReferencesCommand } from './commands/findSymbolReferences';
import { registerRunSonarAnalysisCommand } from './commands/runSonarAnalysisCommand';
import { initializeRagService } from './services/ragService';
import { registerAskWithRagCommand } from './commands/askWithRag';
import { registerInspectRagDatabaseCommand } from './commands/inspectRagDatabase';
import { registerAddOrUpdateDocumentInRagCommand } from './commands/addOrUpdateDocumentInRag';
import { registerRemoveDocumentFromRagCommand } from './commands/removeDocumentFromRag';
import { registerAddDirectoryRecursivelyInRagCommand } from './commands/addDirectoryRecursivelyInRag';
import { registerOpenManagementPanelCommand } from './commands/openManagementPanel';

const TEMP_BRANCH_NAME = 'codecortex_temp';

export async function activate(context: vscode.ExtensionContext) {
    try {
        initializeLogger();
        logInfo('CodeCortex: Activation process has started.');

        initializeArchetypePrompts(context.extensionPath);
        
        await initializeRagService(context);
        const symbolGraphService = SymbolGraphService.getInstance();
        await symbolGraphService.initialize();
        
        if (vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders.length > 0) {
            try {
                await switchToTempBranch(TEMP_BRANCH_NAME);
            } catch (gitError: any) {
                logError(`Git Hata Yönetimi: Geçici branch'e (${TEMP_BRANCH_NAME}) geçilemedi. ${gitError.message}`);
                vscode.window.showWarningMessage('CodeCortex: Açık klasör Git deposu değil veya Git hatası oluştu. Bazı özellikler kısıtlanabilir.');
            }
        }
      
        await initializeContextManager(context);
      
        // Komutların Kaydı (Hata Yönetimi sayesinde buraya her zaman ulaşılır)
        context.subscriptions.push(
            registerAskCommand(context),
            registerInitializeArchetypeCommand(context),
            registerOpenManagementPanelCommand(context),
            
            registerGetFileContentCommand(context),
            registerGetProjectStructureCommand(context),
            registerGetFunctionBodyCommand(context),
            registerRunTerminalCommand(context),
            registerApplyDiffCommand(context),
            registerCommitAiChangesCommand(context),
            registerStartScanCommand(context, symbolGraphService),
            registerGetSymbolsForFileCommand(context),
            registerFindSymbolReferencesCommand(context),
            registerRunSonarAnalysisCommand(context),

            registerAskWithRagCommand(context),
            registerInspectRagDatabaseCommand(context),
            registerAddOrUpdateDocumentInRagCommand(context),
            registerRemoveDocumentFromRagCommand(context),
            registerAddDirectoryRecursivelyInRagCommand(context)
        );

        logInfo('CodeCortex: Extension has been successfully activated.');

    } catch (error: any) {
        const errorMessage = `CodeCortex extension failed to activate critically: ${error.message}`;
        logError(error);
        vscode.window.showErrorMessage(errorMessage);
    }
}

export function deactivate() {
  logInfo('CodeCortex extension is deactivating.');
}