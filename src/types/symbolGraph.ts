export interface Position {
    line: number;
    character: number;
}

export interface Range {
    start: Position;
    end: Position;
}

/**
 * Kod içindeki tek bir sembolü (fonksiyon, sınıf, değişken vb.) temsil eder.
 */
export interface SymbolNode {
    id: string;       // Benzersiz kimlik (örn: 'dosya/yolu.ts#sembolAdi')
    name: string;     // Sembolün adı (örn: 'myFunction')
    type: string;     // Sembolün türü (örn: 'function', 'class')
    filePath: string; // Sembolün bulunduğu dosyanın yolu
    position: Range;  // Dosya içindeki konumu
}

/**
 * İki sembol arasındaki ilişkiyi (örn: fonksiyon çağrısı) temsil eder.
 * Şimdilik bu yapıyı tanımlıyoruz ama henüz kullanmıyoruz. Gelecekteki geliştirmeler için hazır olacak.
 */
export interface SymbolEdge {
    sourceId: string; // Kaynak sembolün ID'si
    targetId: string; // Hedef sembolün ID'si
    type: 'calls' | 'references' | 'inherits'; // İlişki türü
}

/**
 * Projedeki tüm sembolleri (nodes) ve aralarındaki ilişkileri (edges) içeren ana graaf yapısı.
 */
export interface SymbolGraph {
    nodes: Map<string, SymbolNode>;
    edges: SymbolEdge[];
}