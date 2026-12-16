import React, { useState, useEffect, useRef } from 'react';
import { X, Save, FileText, MousePointer2, Type, Trash2, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { AppState, User, ManagedFile, LihtcDocument } from '../types';
import { PDFDocument, rgb } from 'pdf-lib';
import { Document, Page, pdfjs } from 'react-pdf';

// Using Vite's URL import for the worker
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

interface NewApplicationIntakeModalProps {
    onClose: () => void;
    onSave: (doc: LihtcDocument, file: ManagedFile) => void;
    currentUser: User;
}

interface Annotation {
    id: string;
    page: number;
    xPct: number;
    yPct: number;
    text: string;
}

export const NewApplicationIntakeModal: React.FC<NewApplicationIntakeModalProps> = ({ onClose, onSave, currentUser }) => {
    const [isSaving, setIsSaving] = useState(false);
    const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
    const pdfUrl = "https://corsproxy.io/?https://www.ampcgfoundation.org/programs/docs/hopwa.pdf";
    
    const [numPages, setNumPages] = useState<number>(1);
    const [pageNumber, setPageNumber] = useState<number>(1);
    const [annotations, setAnnotations] = useState<Annotation[]>([]);
    
    const pageRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const fetchPdf = async () => {
            try {
                const res = await fetch(pdfUrl);
                const arrayBuffer = await res.arrayBuffer();
                setPdfBytes(new Uint8Array(arrayBuffer));
            } catch (error) {
                console.error("Failed to load PDF:", error);
            }
        };
        fetchPdf();
    }, []);

    const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
        setNumPages(numPages);
    };

    const handlePageClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!pageRef.current) return;
        
        // Don't add annotation if clicking on an existing input
        if ((e.target as HTMLElement).tagName === 'INPUT') return;

        const rect = pageRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const xPct = x / rect.width;
        const yPct = y / rect.height;

        const newAnnotation: Annotation = {
            id: Math.random().toString(36).substr(2, 9),
            page: pageNumber,
            xPct,
            yPct,
            text: ''
        };

        setAnnotations([...annotations, newAnnotation]);
        
        // Focus the new input after a short delay to allow it to render
        setTimeout(() => {
            const input = document.getElementById(`annot-${newAnnotation.id}`);
            if (input) input.focus();
        }, 50);
    };

    const updateAnnotation = (id: string, text: string) => {
        setAnnotations(annotations.map(a => a.id === id ? { ...a, text } : a));
    };

    const deleteAnnotation = (id: string) => {
        setAnnotations(annotations.filter(a => a.id !== id));
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            let finalPdfDataUrl = '';
            
            if (pdfBytes) {
                const pdfDoc = await PDFDocument.load(pdfBytes);
                const pages = pdfDoc.getPages();
                
                // Draw all annotations
                for (const annot of annotations) {
                    if (annot.text.trim() === '') continue;
                    
                    const page = pages[annot.page - 1]; // 0-indexed
                    if (!page) continue;
                    
                    const { width, height } = page.getSize();
                    
                    page.drawText(annot.text, {
                        x: width * annot.xPct,
                        y: height - (height * annot.yPct) - 10, // Adjust for font baseline
                        size: 11,
                        color: rgb(0, 0, 0)
                    });
                }
                
                const savedBytes = await pdfDoc.save();
                const blob = new Blob([savedBytes], { type: 'application/pdf' });
                finalPdfDataUrl = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result as string);
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
            } else {
                throw new Error("No PDF loaded");
            }

            const fileId = `file-hopwa-${Date.now()}`;
            const docId = `doc-hopwa-${Date.now()}`;
            
            const newFile: ManagedFile = {
                id: fileId,
                name: `HOPWA_Application_Completed.pdf`,
                type: 'application/pdf',
                size: 1024 * 500, // mock size
                content: finalPdfDataUrl,
                parentId: null
            };

            const newDoc: LihtcDocument = {
                id: docId,
                propertyId: 'PROP-1',
                documentType: 'New Application Intake' as any,
                effectiveDate: new Date().toISOString().split('T')[0],
                notes: `Completed HOPWA Application via Visual Editor`,
                status: 'Pending Review',
                submittedByUserId: currentUser.id,
                fileId: fileId,
                uploadDate: new Date().toISOString()
            };

            onSave(newDoc, newFile);
            onClose();
        } catch (err) {
            console.error("Save error:", err);
            alert("Failed to save application.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden shadow-2xl">
                <header className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center">
                            <Type size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-800">Visual PDF Editor</h2>
                            <p className="text-sm text-slate-500">Click anywhere on the document to add text</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-200 rounded-full transition-colors">
                        <X size={24} />
                    </button>
                </header>
                
                <div className="flex-1 bg-slate-200 overflow-y-auto relative p-8 flex flex-col items-center">
                    
                    {/* Toolbar */}
                    <div className="sticky top-0 z-10 bg-white shadow-md rounded-xl px-4 py-2 mb-6 flex items-center gap-4">
                        <button 
                            disabled={pageNumber <= 1}
                            onClick={() => setPageNumber(pageNumber - 1)}
                            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50"
                        >
                            <ChevronLeft size={20} />
                        </button>
                        <span className="text-sm font-bold text-slate-700">
                            Page {pageNumber} of {numPages}
                        </span>
                        <button 
                            disabled={pageNumber >= numPages}
                            onClick={() => setPageNumber(pageNumber + 1)}
                            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50"
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>

                    <div className="relative shadow-2xl bg-white select-none cursor-text" ref={pageRef} onClick={handlePageClick}>
                        {pdfBytes ? (
                            <Document 
                                file={pdfBytes} 
                                onLoadSuccess={onDocumentLoadSuccess}
                                loading={<div className="p-20 text-slate-500 font-bold">Loading PDF...</div>}
                            >
                                <Page 
                                    pageNumber={pageNumber} 
                                    renderTextLayer={false} 
                                    renderAnnotationLayer={false}
                                    className="border border-slate-300"
                                    width={800} // Fixed width for predictable coordinates
                                />
                            </Document>
                        ) : (
                            <div className="p-20 text-slate-500 font-bold">Downloading Document...</div>
                        )}

                        {/* Annotations Layer */}
                        {annotations.filter(a => a.page === pageNumber).map(annot => (
                            <div 
                                key={annot.id} 
                                className="absolute"
                                style={{
                                    left: `${annot.xPct * 100}%`,
                                    top: `${annot.yPct * 100}%`,
                                    transform: 'translateY(-50%)' // Center vertically on the click point
                                }}
                            >
                                <input
                                    id={`annot-${annot.id}`}
                                    type="text"
                                    value={annot.text}
                                    onChange={(e) => updateAnnotation(annot.id, e.target.value)}
                                    placeholder="Type here..."
                                    className="bg-yellow-100/80 border border-yellow-400 text-slate-900 px-1 py-0.5 text-[11px] font-sans outline-none focus:ring-2 focus:ring-indigo-500 min-w-[100px]"
                                    autoFocus
                                    onKeyDown={(e) => {
                                        if (e.key === 'Backspace' && annot.text === '') {
                                            deleteAnnotation(annot.id);
                                        }
                                    }}
                                />
                            </div>
                        ))}
                    </div>
                </div>

                <footer className="p-6 border-t border-slate-100 bg-white flex justify-between items-center z-20">
                    <p className="text-sm text-slate-500 font-medium">Tip: Click anywhere to add text. Clear a text box and press backspace to remove it.</p>
                    <div className="flex gap-4">
                        <button 
                            onClick={onClose}
                            className="px-6 py-3 text-slate-600 font-bold hover:bg-slate-100 rounded-xl transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleSave}
                            disabled={isSaving || !pdfBytes}
                            className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg hover:bg-indigo-700 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50"
                        >
                            <Save size={18} />
                            {isSaving ? 'Finalizing...' : 'Save Completed Document'}
                        </button>
                    </div>
                </footer>
            </div>
        </div>
    );
};
