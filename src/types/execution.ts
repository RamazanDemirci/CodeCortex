// Bu dosya, ORCHESTRATOR'ın ürettiği planın ve adımlarının
// yapısını TypeScript'e öğretir.

import { ArchetypeKeys } from '../archetypes';

/**
 * Bir 'action', bir aracın çalıştırılmasını temsil eder.
 * Bu bir LLM çağrısı DEĞİLDİR.
 */
export interface Action {
  tool: string;
  params: Record<string, any>;
  output_id: string;
}

/**
 * Bir 'archetype' görevi, başka bir AI ajanın çağrılmasını temsil eder.
 * Bu bir LLM çağrısıdır.
 */
export interface ArchetypeTask {
  name: ArchetypeKeys; // Sadece archetypes.ts'deki anahtarları kabul et
  task: string;
  input_ids?: string[]; // Opsiyonel: Önceki adımların çıktılarını girdi olarak kullan
  output_id: string;
}

/**
 * Bir 'PlanStep', bir planın tek bir adımıdır.
 * Bir adım ya 'action' ya da 'archetype' içerebilir, ikisini birden içeremez.
 */
export interface PlanStep {
  step: number;
  description: string;
  action?: Action;
  archetype?: ArchetypeTask;
}

/**
 * ORCHESTRATOR'dan gelen yanıtın 'payload' kısmındaki ana plan nesnesi.
 */
export interface PlanPayload {
  plan: PlanStep[];
}