// src/archetypes.ts (Hata düzeltmesi uygulandı)
import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { logError } from './logger';

// ArchetypeKeys tipi değişmedi.
export type ArchetypeKeys = 'ORCHESTRATOR' | 'CODE_ANALYST' | 'DEFAULT_CONVERSATIONAL_AGENT' | 'BLENDER_CODE_WRITER' | 'CGDP_ARCHITECT' | 'CONTEXT_INGESTOR'; 

// loadedArchetypes artık büyük/küçük harf duyarlılığını koruyan anahtarları tutacak.
let loadedArchetypes: Record<string, string> | null = null;
let _extensionPath: string | undefined;

// initializeArchetypePrompts DEĞİŞMEDİ
export function initializeArchetypePrompts(extensionPath: string) {
    _extensionPath = extensionPath;
}

// loadArchetypesFromFile metodu: Promptları yüklerken, anahtarları büyük harfe çevirmeyeceğiz, 
// sadece olduğu gibi tutacağız.
async function loadArchetypesFromFile(): Promise<Record<string, string>> {
    if (loadedArchetypes) {
        return loadedArchetypes;
    }
    if (!_extensionPath) {
        logError("Extension path not initialized for archetypes. Cannot load prompts.");
        return {};
    }
    const filePath = path.join(_extensionPath, 'resources', 'archetype_prompts.json');
    
    if (!fs.existsSync(filePath)) {
        logError(`archetype_prompts.json not found at expected path: ${filePath}`);
        return {};
    }
    try {
        // DÜZELTME: İkinci filePath argümanı kaldırıldı.
        const fileContent = await fs.promises.readFile(filePath, 'utf-8');
        loadedArchetypes = JSON.parse(fileContent);
        return loadedArchetypes!;
    } catch (error: any) {
        logError(`Failed to load or parse archetype_prompts.json from ${filePath}: ${error.message}`);
        return {};
    }
}

/**
 * Belirtilen bir arketipin prompt metnini asenkron olarak döndürür.
 * GÜNCELLEME: LLM'den gelen ismi büyük harfe çevirerek eşleştirme esnekliği sağlar.
 * @param name Alınacak arketipin anahtarı (örneğin 'Code Analyst').
 * @returns Arketip prompt metni veya bulunamazsa undefined.
 */
export async function getArchetypePrompt(name: string): Promise<string | undefined> {
    const archetypes = await loadArchetypesFromFile();
    
    // LLM'den gelen ismi temizle ve büyük harfe çevir (Örn: "Code Analyst" -> "CODE ANALYST")
    // Ardından, JSON anahtarları ile birebir eşleştirmek için boşlukları kaldır.
    
    // LLM'den gelen değeri büyük harf ve alt çizgi ile formatla
    const keyFromLLM = name.trim().toUpperCase().replace(/\s/g, '_'); 
    
    // YENİ KONTROL: Eğer LLM planı Code Analyst gönderiyorsa, bunu CODE_ANALYST anahtarına eşleştiririz.
    // Not: Normalde LLM'in doğru anahtarı kullanması gerekir. Bu, sadece LLM'in yaptığı case hatasını telafi eder.
    if (archetypes[keyFromLLM as ArchetypeKeys]) {
        return archetypes[keyFromLLM as ArchetypeKeys];
    }
    
    // Orijinal hatayı yakalaması için direkt gelen name'i dener (Sadece güvenlik için)
    if (archetypes[name as ArchetypeKeys]) {
        return archetypes[name as ArchetypeKeys];
    }

    // Ekstra loglama
    logError(`Archetype key mapping failed. Tried keys: [${keyFromLLM}, ${name}]. Available keys: ${Object.keys(archetypes).join(', ')}`);
    
    return undefined;
}