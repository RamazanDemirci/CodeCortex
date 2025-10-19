// src/commands/openManagementPanel.ts
import * as vscode from 'vscode';
import { ManagementPanelView } from '../views/managementPanelView';
import { logInfo } from '../logger';

/**
 * 'codecortex.openManagementPanel' komutunu kaydeder.
 * Bu komut, RAG Yönetim Panelini (Webview) açar veya mevcutsa öne getirir.
 */
export function registerOpenManagementPanelCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.openManagementPanel';

    const commandHandler = () => {
        logInfo('[Command] openManagementPanel called.');
        // ManagementPanelView'in statik metodunu kullanarak paneli oluşturur veya gösterir.
        ManagementPanelView.createOrShow(context.extensionPath);
    };

    return vscode.commands.registerCommand(commandName, commandHandler);
}