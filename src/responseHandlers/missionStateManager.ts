// src/responseHandlers/missionStateManager.ts

import * as vscode from 'vscode';
import { logInfo, logError } from '../logger';
import { PlanStep } from '../types/execution';

export interface MissionState {
    readonly userPrompt: string;
    readonly plan: PlanStep[];
    executionState: Record<string, any>;
    isActive: boolean;
    // YENİ EKLENEN ALANLAR
    iterationCount: number;
    autoApprove: boolean;
    
    // -----------------------------------------------------------------
    // LLM STORE KAYDI İÇİN EKLENEN ALANLAR
    readonly startTime: number;        // Görevin başlatıldığı zaman damgası (Timestamp)
    contextFiles: string[];            // Görev başlatılırken LLM'e verilen dosyaların listesi
    contextSymbols: string[];          // Görev başlatılırken LLM'e verilen sembollerin listesi
    // -----------------------------------------------------------------
}

let currentMissionState: MissionState | null = null;

export function initializeMission(userPrompt: string, plan: PlanStep[], contextFiles: string[] = [], contextSymbols: string[] = []): void {
    if (currentMissionState?.isActive) {
        logInfo('[StateManager] An existing mission was active. It will be replaced.');
    }
    logInfo(`[StateManager] New mission initialized for prompt: "${userPrompt}"`);
    
    // -----------------------------------------------------------------
    // YENİ ALANLARI DEĞERLERİYLE DOLDURUYORUZ
    currentMissionState = {
        userPrompt,
        plan,
        executionState: {},
        isActive: true,
        iterationCount: 0,
        autoApprove: false,
        startTime: Date.now(), // Başlangıç zamanını kaydet
        contextFiles: contextFiles, // Başlangıçta gelen dosya listesi
        contextSymbols: contextSymbols, // Başlangıçta gelen sembol listesi
    };
    // -----------------------------------------------------------------
}

export function getMissionState(): MissionState | null {
    return currentMissionState;
}

export function storeOutput(outputId: string, data: any): void {
    if (currentMissionState && currentMissionState.isActive) {
        logInfo(`[StateManager] Storing output in memory for id: '${outputId}'`);
        currentMissionState.executionState[outputId] = data;
    } else {
        logError(`[StateManager] Attempted to store output, but no active mission found.`);
    }
}

export function resetMission(reason: string): void {
    if (currentMissionState) {
        logInfo(`[StateManager] Mission reset. Reason: ${reason}`);
        vscode.window.showInformationMessage(`Mission ended: ${reason}`);
        currentMissionState.isActive = false;
        currentMissionState = null;
    }
}

// --- YENİ EKLENEN FONKSİYONLAR ---

export function incrementIteration(): number {
    if (currentMissionState) {
        currentMissionState.iterationCount++;
        logInfo(`[StateManager] Iteration count is now ${currentMissionState.iterationCount}`);
        return currentMissionState.iterationCount;
    }
    return 0;
}

export function getAutoApproveMode(): boolean {
    return currentMissionState?.autoApprove ?? false;
}

export function setAutoApproveMode(enabled: boolean): void {
    if (currentMissionState) {
        if (currentMissionState.autoApprove !== enabled) {
            logInfo(`[StateManager] Auto-approve mode set to: ${enabled}`);
            currentMissionState.autoApprove = enabled;
        }
    }
}