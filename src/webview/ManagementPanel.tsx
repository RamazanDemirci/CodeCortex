import React, { useState, useEffect, useCallback } from 'react';
import { LLMSettings } from './LLMSettings';
import { RAGSettings } from './RAGSettings';
import './styles.scss';

// --- API SADECE BURADA BİR KEZ ÇAĞIRILIYOR ---
// @ts-ignore
const vscode = acquireVsCodeApi();

interface CollectionItem { label: string; value: string; }
interface DocumentMetadata { id: string; filePath: string; [key: string]: any; }

export const ManagementPanel: React.FC = () => {
    const [collections, setCollections] = useState<CollectionItem[]>([]);
    const [selectedCollection, setSelectedCollection] = useState<string>('');
    const [pathInput, setPathInput] = useState<string>('');
    const [isLoadingCollections, setIsLoadingCollections] = useState<boolean>(true);
    const [documents, setDocuments] = useState<DocumentMetadata[]>([]);
    const [isLoadingDocs, setIsLoadingDocs] = useState<boolean>(false);
    const [showNewArchetypeForm, setShowNewArchetypeForm] = useState(false);
    const [newArchetypeJsonInput, setNewArchetypeJsonInput] = useState('');

    const postMessage = useCallback((message: any) => {
        vscode.postMessage(message);
    }, []);

    useEffect(() => {
        const messageListener = (event: MessageEvent) => {
            const { command, payload } = event.data;
            if (command === 'update-rag-collections') {
                const receivedCollections: CollectionItem[] = payload || [];
                setCollections(receivedCollections);
                if (receivedCollections.length > 0 && !selectedCollection) {
                    setSelectedCollection(receivedCollections[0].value);
                }
                setIsLoadingCollections(false);
            } else if (command === 'update-documents-list') {
                setDocuments(payload || []);
                setIsLoadingDocs(false);
            }
        };
        window.addEventListener('message', messageListener);
        postMessage({ command: 'get-rag-collections' });
        return () => window.removeEventListener('message', messageListener);
    }, [postMessage, selectedCollection]);

    useEffect(() => {
        if (selectedCollection) {
            setIsLoadingDocs(true);
            setDocuments([]);
            postMessage({ command: 'get-documents-for-collection', payload: { collection: selectedCollection } });
        }
    }, [selectedCollection, postMessage]);

    const handleAddPath = () => {
        if (!pathInput || !selectedCollection) return;
        postMessage({ command: 'add-path-to-rag', payload: { path: pathInput, collection: selectedCollection } });
        setPathInput('');
    };

    const handleRemoveDocument = (docId: string) => {
        postMessage({ command: 'remove-document-from-rag', payload: { collection: selectedCollection, id: docId } });
    };

    const handleAddNewArchetype = () => {
        try {
            const newArchetypeData = JSON.parse(newArchetypeJsonInput);
            if (!newArchetypeData.label || !newArchetypeData.value || !newArchetypeData.description) {
                throw new Error('Arketip JSON "label", "value", ve "description" alanlarını içermelidir.');
            }
            postMessage({ command: 'add-new-archetype', payload: newArchetypeData });
            setNewArchetypeJsonInput('');
            setShowNewArchetypeForm(false);
        } catch (e: any) {
            alert('Geçersiz JSON formatı: ' + e.message);
        }
    };
    
    return (
        <main className="management-panel-container">
            <h1 className="main-title">CodeCortex Yönetim Paneli</h1>
            
            <LLMSettings postMessage={postMessage} />
            <RAGSettings postMessage={postMessage} />

            <section className="section-container">
                <h2 className="section-title">RAG İçerik Yönetimi</h2>
                <div className="form-group">
                    <label htmlFor="collection-select">Hedef Arketip (Koleksiyon):</label>
                    <select id="collection-select" value={selectedCollection} onChange={e => setSelectedCollection(e.target.value)} disabled={isLoadingCollections || collections.length === 0}>
                        {isLoadingCollections ? <option>Yükleniyor...</option> : collections.length === 0 ? <option>Arketip bulunamadı.</option> :
                            collections.map(col => <option key={col.value} value={col.value}>{col.label}</option>)}
                    </select>
                </div>
                <div className="form-group">
                    <label htmlFor="path-input">Dosya veya Dizin Yolu:</label>
                    <input id="path-input" type="text" value={pathInput} onChange={e => setPathInput(e.target.value)} placeholder="/path/to/your/file" />
                </div>
                <button onClick={handleAddPath} className="button" disabled={!selectedCollection || !pathInput}>Koleksiyona Ekle</button>
            </section>
            
            <div className="form-group">
                <button onClick={() => setShowNewArchetypeForm(!showNewArchetypeForm)} className="button button--secondary">
                    {showNewArchetypeForm ? 'Vazgeç' : '(+) Yeni Arketip Ekle'}
                </button>
                {showNewArchetypeForm && (
                    <div style={{ marginTop: '15px' }} className="section-container">
                        <label>Yeni Arketip JSON Tanımı:</label>
                        <textarea
                            value={newArchetypeJsonInput}
                            onChange={(e) => setNewArchetypeJsonInput(e.target.value)}
                            placeholder={`{\n  "label": "Yeni Arketip Adı",\n  "value": "rag_collection_yeni_arketip",\n  "description": "Yeni arketipin açıklaması."\n}`}
                            rows={8}
                            className="monospace"
                        />
                        <button onClick={handleAddNewArchetype} style={{ marginTop: '10px' }} className="button">Oluştur</button>
                    </div>
                )}
            </div>

            <section className="section-container">
                <h2 className="section-title">"<u>{collections.find(c => c.value === selectedCollection)?.label || '...'}</u>" Koleksiyonundaki Dokümanlar</h2>
                <div style={{ minHeight: '150px', maxHeight: '300px', overflowY: 'auto' }}>
                    {isLoadingDocs ? <p>Dokümanlar yükleniyor...</p> : documents.length === 0 ? <p>Bu koleksiyonda doküman bulunamadı.</p> : (
                        <ul className="document-list">
                            {documents.map((doc) => (
                                <li key={doc.id} className="document-list-item">
                                    <span title={doc.filePath} className="document-list-path">{doc.filePath.split(/[\\/]/).pop()}</span>
                                    <button onClick={() => handleRemoveDocument(doc.id)} className="button button--destructive">Kaldır</button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </section>
        </main>
    );
};