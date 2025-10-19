import * as vscode from 'vscode';
import { logError, logInfo } from '../logger';
// -----------------------------------------------------------------
// YENİ IMPORT: Store'dan en son LLM yanıtını çekmek için
import { getLastLLMResponse } from '../contextManager';
// -----------------------------------------------------------------

interface Change {
    type: 'add' | 'del';
    line: number;
    content?: string;
}

// applyCustomPatch fonksiyonu aynı kalır, LLM Store mantığından bağımsızdır.
export async function applyCustomPatch(diffContent: string): Promise<{ filePath:string, applied: boolean, logs: string }> {
    const lines = diffContent.split('\n').filter(l => l.trim() !== '');
    if (lines.length === 0) {
        throw new Error("Diff içeriği boş.");
    }

    // İlk satırdan dosya yolunu ayrıştırma mantığı
    const headerMatch = lines[0].match(/@@\s*(.+?)\s*@@/);
    if (!headerMatch || !headerMatch[1]) {
        throw new Error(`Geçersiz diff formatı: Dosya yolu başlığı eksik veya hatalı. Başlık: "${lines[0]}"`);
    }
    // NOT: Dosya yolu burada '@@ path/to/file.ext @@' formatından alınıyor.
    const filePath = headerMatch[1].trim(); 
    
    if (!vscode.workspace.workspaceFolders || vscode.workspace.workspaceFolders.length === 0) {
        throw new Error("Çalışma alanı (workspace) açık değil.");
    }
    const fileUri = vscode.Uri.joinPath(vscode.workspace.workspaceFolders[0].uri, filePath);

    const deletionChanges: Change[] = [];
    const additionChanges: Change[] = [];
    // ... (Diff ayrıştırma ve uygulama mantığının geri kalanı aynı) ...

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        
        const addMatch = line.match(/^\+\s*(\d+)(.*)/); 
        const delMatch = line.match(/^\-\s*(\d+)$/);

        if (addMatch) {
            const content = addMatch[2].startsWith(' ') ? addMatch[2].substring(1) : addMatch[2];
            
            additionChanges.push({ type: 'add', line: parseInt(addMatch[1], 10), content: content || '' });
        } else if (delMatch) {
            deletionChanges.push({ type: 'del', line: parseInt(delMatch[1], 10) });
        } else {
            logInfo(`[Patcher] Hatalı formatta diff satırı göz ardı ediliyor: "${line}"`);
        }
    }

    if (deletionChanges.length === 0 && additionChanges.length === 0) {
        logInfo(`[Patcher] ${filePath} için diff içinde geçerli değişiklik bulunamadı.`);
        return { filePath, applied: false, logs: "Geçerli değişiklik bulunamadı." };
    }

    const originalContentBytes = await vscode.workspace.fs.readFile(fileUri);
    let fileLines = Buffer.from(originalContentBytes).toString('utf-8').split('\n');
    
    let logOutput = `Applying ${deletionChanges.length + additionChanges.length} changes to ${filePath}...\n`;

    deletionChanges.sort((a, b) => b.line - a.line);
    for (const delChange of deletionChanges) {
        const index = delChange.line - 1;
        if (index >= 0 && index < fileLines.length) {
            const deletedLine = fileLines.splice(index, 1);
            logOutput += `(L${delChange.line}) Silindi: ${deletedLine[0]}\n`;
        } else {
            logError(`[Patcher] Silme için geçersiz satır numarası ${delChange.line} bulundu. Atlanıyor.`);
        }
    }

    if (additionChanges.length > 0) {
        additionChanges.sort((a, b) => a.line - b.line);

        const minAddLine = Math.min(...additionChanges.map(c => c.line));
        const targetInsertIndex = minAddLine - 1;

        if (targetInsertIndex < 0) {
            logError(`[Patcher] Ekleme işlemi için geçersiz hedef satır (${minAddLine}). Atlanıyor.`);
        } else {
            const contentToAdd = additionChanges.map(c => c.content!).join('\n');

            fileLines.splice(targetInsertIndex, 0, ...contentToAdd.split('\n'));
            logOutput += `(L${minAddLine}) Bloğu Eklendi.\n`;
        }
    }
    
    const newContent = Buffer.from(fileLines.join('\n'), 'utf-8');
    await vscode.workspace.fs.writeFile(fileUri, newContent);

    logInfo(`[Patcher] ${logOutput}`);
    return { filePath, applied: true, logs: logOutput };
}
        
export function registerApplyDiffCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.applyDiff';

    const commandHandler = async (args: { diffContent?: string } | undefined) => {
        
        let finalDiffString: string | undefined; 

        // -----------------------------------------------------------------
        // STORE'DAN DİREKT VERİ ÇEKME MANTIĞI
        const lastResponse = getLastLLMResponse();

        if (lastResponse && lastResponse.diffContent) {
            finalDiffString = lastResponse.diffContent;
            logInfo(`[ApplyDiffCommand] Global Store'dan en son diff içeriği başarıyla çekildi. (Özet: ${lastResponse.outputSummary.substring(0, 30)}...)`);
        } else if (args?.diffContent) {
            // Geriye dönük uyumluluk veya Executor'dan gelen diffContent'i kullanma
            finalDiffString = args.diffContent;
            logInfo(`[ApplyDiffCommand] Argümanlardan diffContent kullanılıyor. Store'da bulunamadı.`);
        }

        // Eğer Store'dan veya argümandan geçerli bir diffContent yoksa hata ver.
        if (!finalDiffString || finalDiffString.trim() === "") {
             throw new Error("Diff uygulama komutu, Store'da veya argümanlarda geçerli diff içeriği bulamadı.");
        }
        // -----------------------------------------------------------------
        
        // Bu kısım, yukarıdaki Store mantığı ile gereksiz hale geldi
        // // Eski karmaşık ayrıştırma mantığı kaldırıldı
        // if (diffContent.startsWith('{')) { ... }
        // if (finalDiffString && finalDiffString.startsWith('##') && finalDiffString.endsWith('##')) { ... }


        try {
            logInfo(`[ApplyDiffCommand] Otomatik mod: Diff içeriği uygulanıyor.`);
            
            const result = await applyCustomPatch(finalDiffString);
            
            vscode.window.showInformationMessage(`Değişiklikler başarıyla ${result.filePath} dosyasına uygulandı.`);
            
            return `Diff successfully applied to ${result.filePath}`; 

        } catch (error: any) {
            logError(`[ApplyDiffCommand] Hata: ${error.message}`);
            vscode.window.showErrorMessage(`Değişiklikler uygulanamadı. Detaylar için logları kontrol edin.`);
            throw new Error(`Diff application failed: ${error.message}`); 
        }
    };

    return vscode.commands.registerCommand(commandName, commandHandler);
}