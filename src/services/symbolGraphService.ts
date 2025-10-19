// src/services/symbolGraphService.ts
import * as vscode from 'vscode';
import { SymbolNode, SymbolGraph } from '../types/symbolGraph';
import { logInfo, logError } from '../logger';

export class SymbolGraphService {
    // GÜNCELLEME: Singleton deseni için statik bir örnek (instance) tutucu ekliyoruz.
    private static instance: SymbolGraphService;
    private graph: SymbolGraph;

    // GÜNCELLEME: constructor'ı private yapıyoruz ki dışarıdan 'new' ile çağrılamasın.
    private constructor() {
        this.graph = { nodes: new Map(), edges: [] };
        logInfo('[SymbolGraphService] Instance created.');
    }

    // GÜNCELLEME: Servisin tek örneğine ulaşmak için bu statik metodu ekliyoruz.
    public static getInstance(): SymbolGraphService {
        if (!SymbolGraphService.instance) {
            SymbolGraphService.instance = new SymbolGraphService();
        }
        return SymbolGraphService.instance;
    }

    public async initialize(): Promise<void> {
        logInfo('[SymbolGraphService] Initialization is not required with LSP.');
        return Promise.resolve();
    }

    public async processFile(filePath: string): Promise<void> {
        const uri = vscode.Uri.file(filePath);
        try {
            logInfo(`[SymbolGraphService] Fetching symbols for: ${uri.fsPath}`);
            const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
                'vscode.executeDocumentSymbolProvider',
                uri
            );
            if (!symbols || symbols.length === 0) {
                logInfo(`[SymbolGraphService] No symbols found for: ${filePath}`);
                return;
            }
            this.addSymbolsToGraph(filePath, symbols);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            logError(`[SymbolGraphService] Error processing file ${filePath}: ${errorMessage}`);
        }
    }

    public clearDataForFile(filePath: string): void {
        logInfo(`[SymbolGraphService] Clearing data for file: ${filePath}`);
        const idsToDelete: string[] = [];
        for (const id of this.graph.nodes.keys()) {
            if (id.startsWith(filePath + '#')) {
                idsToDelete.push(id);
            }
        }
        idsToDelete.forEach(id => this.graph.nodes.delete(id));
        logInfo(`[SymbolGraphService] Cleared ${idsToDelete.length} nodes.`);
    }

    public displayGraph(): void {
        logInfo('[SymbolGraphService] Displaying current symbol graph:');
        this.graph.nodes.forEach(node => {
            logInfo(`  Node: ${node.id} (${node.type}) at ${node.filePath}`);
        });
        logInfo(`Total nodes: ${this.graph.nodes.size}`);
    }
    
    private addSymbolsToGraph(filePath: string, symbols: vscode.DocumentSymbol[]): void {
        for (const symbol of symbols) {
            const symbolId = `${filePath}#${symbol.name}`;
            if (!this.graph.nodes.has(symbolId)) {
                const symbolNode: SymbolNode = {
                    id: symbolId,
                    name: symbol.name,
                    type: vscode.SymbolKind[symbol.kind].toLowerCase(),
                    filePath: filePath,
                    position: {
                        start: { line: symbol.range.start.line, character: symbol.range.start.character },
                        end: { line: symbol.range.end.line, character: symbol.range.end.character },
                    }
                };
                this.graph.nodes.set(symbolId, symbolNode);
            }
            if (symbol.children && symbol.children.length > 0) {
                this.addSymbolsToGraph(filePath, symbol.children);
            }
        }
    }

    public getGraph(): SymbolGraph {
        return this.graph;
    }

    public getSymbolsForFile(filePath: string): SymbolNode[] {
        const fileSymbols: SymbolNode[] = [];
        for (const node of this.graph.nodes.values()) {
            if (node.filePath === filePath) {
                fileSymbols.push(node);
            }
        }
        return fileSymbols;
    }
}