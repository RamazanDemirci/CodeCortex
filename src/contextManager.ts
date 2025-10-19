// src/contextManager.ts (Genişletilmiş Versiyon)
import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs/promises';
import { logInfo, logError } from './logger';
import { LLMResponseData } from './types/llm'; // types/llm.ts'i oluşturduğunuz varsayılıyor

// --- Tipler ---

interface ArchetypeConfig {
    label: string;
    value: string;
    description?: string;
}

// Global Store'da kalıcı olarak saklanacak veri yapısı
interface ExtensionStore {
    lastLLMResponse?: LLMResponseData; // En son LLM yanıtını tutar
    llmHistory: LLMResponseData[]; // Tüm yanıtların geçmişi
    // Bu kısma gelecekte eklenecek diğer kalıcı global durumlar gelebilir
}

// --- Sabitler ve Global Değişkenler ---

const STORE_KEY = 'codeCortexGlobalStore';
const HISTORY_LIMIT = 50; // Geçmişte tutulacak max yanıt sayısı

let extensionContext: vscode.ExtensionContext | null = null;
let storeCache: ExtensionStore = { llmHistory: [] }; // Bellekte hızlı erişim için önbellek
let corePrinciplesContext: string | null = null;
let activeArchetype: ArchetypeConfig | null = null;
let archetypeStatusItem: vscode.StatusBarItem;

// --- Dahili Yardımcı Fonksiyonlar ---

/**
 * Context'i döndürür ve initialize edilmediyse hata fırlatır.
 */
function getContext(): vscode.ExtensionContext {
    if (!extensionContext) {
        throw new Error('ContextManager henüz initialize edilmedi.');
    }
    return extensionContext;
}

/**
 * Kalıcı depodan veriyi yükler ve önbelleğe atar.
 */
async function loadStore(): Promise<void> {
    const context = getContext();
    // Kalıcı depodan okuma
    const storedData = context.globalState.get<ExtensionStore>(STORE_KEY);

    if (storedData && storedData.llmHistory) {
        storeCache = storedData;
    } else {
        // İlk çalıştırma veya veri bozuksa
        storeCache = { llmHistory: [] };
        // Başlangıçta kalıcı depoya boş yapıyı kaydet
        await saveStore();
    }
    logInfo('[ContextManager] Global store loaded.');
}

/**
 * Bellekteki önbelleği kalıcı depoya (globalState) yazar.
 */
async function saveStore(): Promise<void> {
    const context = getContext();
    await context.globalState.update(STORE_KEY, storeCache);
}

/**
 * Proje dizinindeki `context/00_*.md` dosyalarını yükler.
 */
async function loadCorePrinciples(contextDir: string): Promise<string | null> {
    try {
        const files = await fs.readdir(contextDir);
        const corePrincipleFiles = files.filter(file => file.startsWith('00_') && file.endsWith('.md')).sort();

        if (corePrincipleFiles.length === 0) {
            logInfo(`[ContextManager] No core principle file found in '${contextDir}'.`);
            return null;
        }

        const allContents = await Promise.all(
            corePrincipleFiles.map(file => fs.readFile(path.join(contextDir, file), 'utf-8'))
        );
        return allContents.join('\n\n---\n\n').trim();
    } catch (error) {
        // Hata durumunda (dizin yok veya okunamıyor) logInfo kullanıyoruz
        logInfo(`[ContextManager] 'context' directory not found or not readable. Error: ${error instanceof Error ? error.message : 'Unknown'}`);
        return null;
    }
}

function updateStatusBar() {
    if (activeArchetype) {
        archetypeStatusItem.text = `$(zap) Archetype: ${activeArchetype.label}`;
        archetypeStatusItem.tooltip = `Currently using the ${activeArchetype.label} archetype. Click to change.`;
        archetypeStatusItem.command = 'codecortex.initializeArchetype';
        archetypeStatusItem.show();
    } else {
        archetypeStatusItem.text = `$(gear) Set CodeCortex Archetype`;
        archetypeStatusItem.tooltip = 'Select an Archetype to begin working with CodeCortex';
        archetypeStatusItem.command = 'codecortex.initializeArchetype';
        archetypeStatusItem.show();
    }
}

// --- Public Initialization Fonksiyonu ---

export async function initializeContextManager(context: vscode.ExtensionContext) {
    if (!archetypeStatusItem) {
        archetypeStatusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
        context.subscriptions.push(archetypeStatusItem);
    }

    extensionContext = context; // Context'i burada saklıyoruz
    await loadStore(); // Kalıcı veriyi yükle

    const projectRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    if (!projectRoot) {
        archetypeStatusItem.hide();
        // Global store LLM geçmişini tuttuğu için bu durumda dahi yüklenmesi önemlidir.
        return;
    }

    const contextDir = path.join(projectRoot, 'context');
    corePrinciplesContext = await loadCorePrinciples(contextDir);

    updateStatusBar();

    // Geçici görev (missionState) komutlarını kaldırdık, yerine LLM Store metotları kullanılacak.
    // Ancak eski komut adını korumak isterseniz:
    context.subscriptions.push(
        vscode.commands.registerCommand('codecortex.getStateManagerValue', (key: string) => {
            // DİKKAT: Burada 'key as keyof ExtensionStore' ile tip dönüşümü yapıyoruz.
            logInfo(`[ContextManager] Retrieving store value for key: ${key}`);
            return getStoreValue(key as keyof ExtensionStore); // ⬅️ Düzeltme burada!
        })
    );
}

// --- Public Store Yönetimi Metotları (LLM Store) ---

/**
 * Yeni bir LLM yanıtını store'a ekler.
 * @param responseData LLM'den gelen işlenmiş yanıt verisi
 */
export async function addLLMResponse(responseData: LLMResponseData): Promise<void> {
    // 1. lastLLMResponse alanını güncelle
    storeCache.lastLLMResponse = responseData;

    // 2. Geçmişe ekle ve limit uygula (en yeni üste)
    storeCache.llmHistory.unshift(responseData);
    if (storeCache.llmHistory.length > HISTORY_LIMIT) {
        storeCache.llmHistory.pop(); // En eskiyi sil
    }

    // 3. Kalıcı depoya yaz
    await saveStore();
    logInfo(`[ContextManager] New LLM Response stored. ID: ${responseData.id}`);
}

/**
 * En son LLM yanıt verisini döndürür.
 */
export function getLastLLMResponse(): LLMResponseData | undefined {
    return storeCache.lastLLMResponse;
}

/**
 * LLM yanıt geçmişini döndürür.
 */
export function getLLMHistory(): LLMResponseData[] {
    return storeCache.llmHistory;
}

// --- Public Durum Yönetimi Metotları (Arketip ve Core Principles) ---

export function setActiveArchetype(archetype: ArchetypeConfig | null) {
    logInfo(`[ContextManager] Setting active archetype to: ${archetype?.label || 'None'}`);
    activeArchetype = archetype;
    updateStatusBar();
}

export function getCorePrinciples(): string | null {
    return corePrinciplesContext;
}

export function getActiveArchetype(): ArchetypeConfig | null {
    return activeArchetype;
}

// --- Genel Store Erişim Metotları ---
// Eski missionState mantığını genel store'a taşıyan ve esnek bırakmak için
// setMissionValue/getMissionValue yerine daha genel getStoreValue/setStoreValue önerilir.

/**
 * Tüm Store yapısını döndürür.
 */
export function getStore(): ExtensionStore {
    return storeCache;
}

/**
 * Store'daki belirli bir alanı okur (MissionState'in eski yerini temsilen).
 * DİKKAT: LLM verisi için getLastLLMResponse/getLLMHistory kullanın.
 */
export function getStoreValue(key: keyof ExtensionStore): any | undefined {
    return storeCache[key as keyof ExtensionStore];
}

/**
 * Store'daki belirli bir alanı günceller ve kalıcı kaydı tetikler.
 * DİKKAT: LLM verisi için addLLMResponse kullanın.
 */
export async function setStoreValue(key: keyof ExtensionStore, value: any): Promise<void> {
    if (key === 'llmHistory' || key === 'lastLLMResponse') {
        logError('[ContextManager] setStoreValue metodu, LLM verisi için kullanılmamalıdır. Lütfen addLLMResponse kullanın.');
        return;
    }
    (storeCache as any)[key] = value;
    await saveStore();
    logInfo(`[ContextManager] Store value for key "${key}" updated.`);
}

/**
 * Geçici görev durumunu sıfırlar (artık storeCache'i sıfırlamaz, sadece geçmişi temizler)
 */
export async function resetMissionState() {
    logInfo('[ContextManager] Resetting LLM History.');
    storeCache.lastLLMResponse = undefined;
    storeCache.llmHistory = [];
    await saveStore();
}