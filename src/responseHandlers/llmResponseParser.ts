// src/responseHandlers/llmResponseParser.ts (NİHAİ DÜZELTME)

import { logInfo, logError } from '../logger';

export type LLMResponseType =
    | 'orchestrator_plan'
    | 'tool_request'
    | 'refactored_code'
    | 'diff'
    | 'python_code'
    | 'plainText'
    | 'error';

export interface ParsedLLMResponse {
    type: LLMResponseType;
    payload?: any;
    raw: string;
}

function tryParse(jsonString: string): { success: boolean, data?: any, error?: string } {
    try {
        const parsedJson = JSON.parse(jsonString);
        return { success: true, data: parsedJson };
    } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        return { success: false, error: message };
    }
}

// Fonksiyonun başında 'export' kelimesinin olduğundan emin olun.
export function parseLLMResponse(llmResponse: string): ParsedLLMResponse {
    const trimmedResponse = llmResponse.trim();
    logInfo(`[Parser] Validating response with defensive parser...`);

    // Öncelik 1: XML Etiketi (Araç isteği)
    const cortexRequestRegex = /<CODECORTEX_REQUEST>\s*([\s\S]+?)\s*<\/CODECORTEX_REQUEST>/m;
    const cortexMatch = trimmedResponse.match(cortexRequestRegex);
    if (cortexMatch && cortexMatch[1]) {
        const parseResult = tryParse(cortexMatch[1]);
        if (parseResult.success) {
            logInfo(`[Parser] Found and validated 'tool_request' via XML tag.`);
            return { type: 'tool_request', payload: parseResult.data, raw: llmResponse };
        }
    }

    // Öncelik 2: Markdown Etiketleri (diff, python, json)
    const markdownRegex = /^```(\w+)?\s*([\s\S]+?)\s*```$/m;
    const markdownMatch = trimmedResponse.match(markdownRegex);
    if (markdownMatch) {
        const language = markdownMatch[1]?.toLowerCase() || 'json';
        const content = markdownMatch[2];

        if (language === 'diff') {
            logInfo(`[Parser] Valid 'diff' block found.`);
            return { type: 'diff', payload: content, raw: llmResponse };
        }
        if (language === 'python') {
            logInfo(`[Parser] Found 'python_code' block.`);
            return { type: 'python_code', payload: content, raw: llmResponse };
        }
        if (language === 'json') {
            const parseResult = tryParse(content);
            if(parseResult.success) {
                const parsedJson = parseResult.data;
                if (parsedJson.plan && Array.isArray(parsedJson.plan)) {
                    logInfo(`[Parser] Found 'orchestrator_plan' in json block.`);
                    // DÜZELTME 1: Payload'a sadece plan dizisini atıyoruz.
                    return { type: 'orchestrator_plan', payload: parsedJson.plan, raw: llmResponse };
                }
                if (parsedJson.response_type && parsedJson.payload) {
                    logInfo(`[Parser] Found envelope with type '${parsedJson.response_type}' in json block.`);
                    return { type: parsedJson.response_type, payload: parsedJson.payload, raw: llmResponse };
                }
            } else {
                logError(`[Parser] Failed to parse content of a JSON markdown block. Error: ${parseResult.error}`);
                return { type: 'error', payload: { code: 'JSON_PARSE_ERROR_IN_MARKDOWN', message: `The content of a JSON markdown block could not be parsed. Error: ${parseResult.error}` }, raw: llmResponse };
            }
        }
    }

    // SON ÇARE: Tüm metni JSON olarak ayrıştırmayı dene (LLM saf JSON döndürdüğünde)
    const finalParseResult = tryParse(trimmedResponse);
    if(finalParseResult.success) {
        logInfo(`[Parser] Recognized raw JSON response.`);
        const parsedJson = finalParseResult.data;
        if (parsedJson.plan && Array.isArray(parsedJson.plan)) {
            // DÜZELTME 2: Payload'a sadece plan dizisini atıyoruz.
            return { type: 'orchestrator_plan', payload: parsedJson.plan, raw: llmResponse };
        }
        if (parsedJson.response_type && parsedJson.payload) {
            return { type: parsedJson.response_type, payload: parsedJson.payload, raw: llmResponse };
        }
    } 
    else if (trimmedResponse.startsWith('{') && !trimmedResponse.endsWith('}')) {
        logError(`[Parser] A string that looks like JSON failed to parse. It's likely truncated. Error: ${finalParseResult.error}`);
        return { type: 'error', payload: { code: 'POTENTIAL_TRUNCATED_JSON', message: `The response appears to be a JSON object but it's likely truncated and failed to parse. Error: ${finalParseResult.error}` }, raw: llmResponse };
    }


    // Hiçbir yapısal format eşleşmezse, düz metin olarak kabul et.
    logInfo(`[Parser] No recognized structured format found. Treating as plainText.`);
    return { type: 'plainText', raw: llmResponse };
}