// src/commands/initializeArchetype.ts
import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import * as path from 'path';
import { logInfo, logError } from '../logger';
import { setActiveArchetype } from '../contextManager';

// Arketip konfigürasyonunun tip tanımı
interface ArchetypeConfig {
    label: string;
    value: string;
    description?: string;
}

// Konfigürasyon dosyasının yolunu bulan fonksiyon
function getArchetypeConfigPath(): string | null {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders) return null;
    return path.join(workspaceFolders[0].uri.fsPath, 'archetype_config.json');
}

export function registerInitializeArchetypeCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.initializeArchetype';

    return vscode.commands.registerCommand(commandName, async () => {
        logInfo('[Command] initializeArchetype called.');

        const configPath = getArchetypeConfigPath();
        if (!configPath) {
            vscode.window.showErrorMessage("No workspace open. Cannot find archetype configurations.");
            return;
        }

        try {
            const fileContent = await fs.readFile(configPath, 'utf-8');
            const archetypes: ArchetypeConfig[] = JSON.parse(fileContent);

            // QuickPick için seçenekleri hazırla
            const quickPickItems = archetypes.map(arch => ({
                label: arch.label,
                description: arch.description,
                // Seçilen arketipin tüm bilgisini saklamak için 'detail' yerine objenin kendisini kullanabiliriz
                archetype: arch 
            }));

            const selected = await vscode.window.showQuickPick(quickPickItems, {
                title: 'Select an Active Archetype',
                placeHolder: 'Choose the AI personality you want to work with'
            });

            if (selected) {
                // Kullanıcı bir seçim yaparsa, contextManager aracılığıyla aktif arketipi ayarla
                setActiveArchetype(selected.archetype);
            }

        } catch (error: any) {
            logError(`Failed to read or parse archetype_config.json: ${error.message}`);
            vscode.window.showErrorMessage("Could not load archetypes. Make sure 'archetype_config.json' exists in your project root and is valid.");
        }
    });
}