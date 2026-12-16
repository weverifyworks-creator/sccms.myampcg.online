import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ManagedFile, Stamp as StampType } from '../types';
import Stamp from './Stamp';
import PdfCanvasViewer, { ensurePdfJsWorker } from './PdfCanvasViewer';

interface PdfViewerProps {
  file: ManagedFile;
  onClose: () => void;
  onSave: (updatedFile: ManagedFile) => void;
  activeStamp: StampType['type'] | null;
  setActiveStamp: (type: StampType['type'] | null) => void;
}

export const PdfViewer: React.FC<PdfViewerProps> = ({ file, onClose, onSave, activeStamp, setActiveStamp }) => {
    const [stamps, setStamps] = useState<StampType[]>(file.stamps || []);
    const [isSaving, setIsSaving] = useState(false);
    const [engine, setEngine] = useState<'reader' | 'canvas'>('reader');
    const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
    const [pdfUint8Array, setPdfUint8Array] = useState<Uint8Array | null>(null);
    const [isLoadingPdf, setIsLoadingPdf] = useState(true);
    const [pdfError, setPdfError] = useState<string | null>(null);

    const viewerAreaRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const renderTaskRef = useRef<any>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const [pdfDoc, setPdfDoc] = useState<any>(null);
    const [pageNum, setPageNum] = useState(1);
    const [numPages, setNumPages] = useState(0);
    const [pageRendering, setPageRendering] = useState(false);
    const [scale, setScale] = useState(1.0);
    const [fitMode, setFitMode] = useState<'page' | 'width'>('page');

    // Auto switch to canvas mode if user selects a stamp to place
    useEffect(() => {
        if (activeStamp && engine !== 'canvas') {
            setEngine('canvas');
        }
    }, [activeStamp, engine]);

    // Ensure bundled pdfjs worker is configured
    useEffect(() => {
        ensurePdfJsWorker();
    }, []);

    const isImageFile = Boolean(
        file.type?.startsWith('image/') ||
        file.content?.trim().startsWith('data:image/') ||
        /\.(png|jpe?g|gif|webp)$/i.test(file.name || '')
    );

    // Universal PDF / Image content parsing (blob URL, data URL, base64, HTTP URL)
    useEffect(() => {
        let isMounted = true;
        let createdBlobUrl: string | null = null;

        const processPdfContent = async () => {
            setIsLoadingPdf(true);
            setPdfError(null);
            setPdfDoc(null);
            setPdfBlobUrl(null);
            setPdfUint8Array(null);

            try {
                const content = file.content ? file.content.trim() : '';

                if (!content || content === '__IDB__') {
                    throw new Error(
                        content === '__IDB__'
                            ? "Document binary data is still loading from local storage. Please reopen the file."
                            : "No document data or URL supplied."
                    );
                }

                if (isImageFile) {
                    setPdfBlobUrl(content);
                    return;
                }

                // 1. Blob URL (owned by caller; do not revoke on unmount)
                if (content.startsWith('blob:')) {
                    setPdfBlobUrl(content);
                    try {
                        const resp = await fetch(content);
                        const buf = await resp.arrayBuffer();
                        if (isMounted) setPdfUint8Array(new Uint8Array(buf));
                    } catch (e) {
                        console.warn("Could not fetch arrayBuffer from blob URL:", e);
                    }
                }
                // 2. Data URL
                else if (content.startsWith('data:')) {
                    const base64Index = content.indexOf('base64,');
                    const b64Data = base64Index !== -1 ? content.substring(base64Index + 7).replace(/\s/g, '') : '';
                    const binaryStr = atob(b64Data);
                    const bytes = new Uint8Array(binaryStr.length);
                    for (let i = 0; i < binaryStr.length; i++) {
                        bytes[i] = binaryStr.charCodeAt(i);
                    }
                    const blob = new Blob([bytes], { type: 'application/pdf' });
                    const url = URL.createObjectURL(blob);
                    createdBlobUrl = url;
                    if (isMounted) {
                        setPdfBlobUrl(url);
                        setPdfUint8Array(bytes);
                    }
                }
                // 3. Plain Base64 String
                else if (!content.startsWith('http://') && !content.startsWith('https://') && !content.startsWith('/')) {
                    const cleanB64 = content.replace(/\s/g, '');
                    const binaryStr = atob(cleanB64);
                    const bytes = new Uint8Array(binaryStr.length);
                    for (let i = 0; i < binaryStr.length; i++) {
                        bytes[i] = binaryStr.charCodeAt(i);
                    }
                    const blob = new Blob([bytes], { type: 'application/pdf' });
                    const url = URL.createObjectURL(blob);
                    createdBlobUrl = url;
                    if (isMounted) {
                        setPdfBlobUrl(url);
                        setPdfUint8Array(bytes);
                    }
                }
                // 4. HTTP/HTTPS or local path URL
                else {
                    setPdfBlobUrl(content);
                    try {
                        const resp = await fetch(content);
                        const buf = await resp.arrayBuffer();
                        const bytes = new Uint8Array(buf);
                        const blob = new Blob([bytes], { type: 'application/pdf' });
                        const url = URL.createObjectURL(blob);
                        createdBlobUrl = url;
                        if (isMounted) {
                            setPdfBlobUrl(url);
                            setPdfUint8Array(bytes);
                        }
                    } catch {
                        if (isMounted) setPdfBlobUrl(content);
                    }
                }
            } catch (err: any) {
                console.error("Error processing PDF source:", err);
                if (isMounted) {
                    setPdfError(err.message || "Unable to parse PDF data.");
                }
            } finally {
                if (isMounted) setIsLoadingPdf(false);
            }
        };

        processPdfContent();

        return () => {
            isMounted = false;
            if (createdBlobUrl && createdBlobUrl.startsWith('blob:')) {
                URL.revokeObjectURL(createdBlobUrl);
            }
        };
    }, [file]);

    // Load PDF.js doc when switching to stamp canvas mode or when uint8Array/blobUrl changes
    useEffect(() => {
        if (engine !== 'canvas') return;
        if (!pdfUint8Array && !pdfBlobUrl) return;

        let isCancelled = false;
        setPageRendering(true);

        const pdfjsLib = ensurePdfJsWorker();
        const param = pdfUint8Array ? { data: pdfUint8Array } : { url: pdfBlobUrl! };
        const loadingTask = pdfjsLib.getDocument(param);

        loadingTask.promise.then((loadedDoc: any) => {
            if (isCancelled) return;
            setNumPages(loadedDoc.numPages);
            setPdfDoc(loadedDoc);
            setPageNum(1);
            setPageRendering(false);
        }).catch((err: any) => {
            if (isCancelled) return;
            console.error("PDF.js doc loading error:", err);
            setPdfError("Unable to render PDF in stamp mode.");
            setEngine('reader');
            setPageRendering(false);
        });

        return () => {
            isCancelled = true;
        };
    }, [engine, pdfUint8Array, pdfBlobUrl]);

    // Scale calculation for PDF.js canvas mode
    const calculateScale = useCallback((page: any, mode: 'page' | 'width') => {
        const container = containerRef.current;
        if (!container) return 1.0;

        const viewport = page.getViewport({ scale: 1.0 });
        const padding = 40;
        const containerWidth = container.clientWidth - padding;
        const containerHeight = container.clientHeight - padding;
        
        if (mode === 'width') {
            return Math.max(0.5, containerWidth / viewport.width);
        } else {
            const widthScale = containerWidth / viewport.width;
            const heightScale = containerHeight / viewport.height;
            return Math.max(0.5, Math.min(widthScale, heightScale));
        }
    }, []);

    // Render Canvas Page
    const renderPage = useCallback((num: number, pdfToRender?: any, currentScale?: number) => {
        const docToUse = pdfToRender || pdfDoc;
        const scaleToUse = currentScale || scale;

        if (!docToUse) return;
        setPageRendering(true);

        docToUse.getPage(num).then((page: any) => {
            const viewport = page.getViewport({ scale: scaleToUse });
            const canvas = canvasRef.current;
            if (!canvas) return;

            const canvasContext = canvas.getContext('2d');
            if(!canvasContext) return;

            const outputScale = window.devicePixelRatio || 1;
            canvas.width = Math.floor(viewport.width * outputScale);
            canvas.height = Math.floor(viewport.height * outputScale);
            canvas.style.width = Math.floor(viewport.width) + "px";
            canvas.style.height = Math.floor(viewport.height) + "px";
            
            const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null;

            const renderContext = {
                canvasContext,
                viewport,
                transform
            };

            if (renderTaskRef.current) {
                renderTaskRef.current.cancel();
            }
            const renderTask = page.render(renderContext);
            renderTaskRef.current = renderTask;
            renderTask.promise.then(() => {
                if (renderTaskRef.current === renderTask) {
                    renderTaskRef.current = null;
                }
                setPageRendering(false);
            }).catch((err: any) => {
                if (err && err.name === 'RenderingCancelledException') return;
                console.error("Error rendering page:", err);
                setPageRendering(false);
            });
        });
        
        setPageNum(num);
    }, [pdfDoc, scale]);

    useEffect(() => {
        if (engine === 'canvas' && pdfDoc) {
            pdfDoc.getPage(pageNum).then((page: any) => {
                const computedScale = calculateScale(page, fitMode);
                setScale(computedScale);
                renderPage(pageNum, pdfDoc, computedScale);
            });
        }
    }, [engine, pdfDoc, fitMode, calculateScale, renderPage]);

    useEffect(() => {
        if (engine === 'canvas' && pdfDoc) {
            renderPage(pageNum);
        }
    }, [scale, pageNum, pdfDoc, renderPage, engine]);

    const onPrevPage = () => { if (pageNum > 1) renderPage(pageNum - 1); };
    const onNextPage = () => { if (pageNum < numPages) renderPage(pageNum + 1); };
    const onZoomIn = () => setScale(prev => Math.min(prev + 0.2, 3.0));
    const onZoomOut = () => setScale(prev => Math.max(prev - 0.2, 0.5));

    const handleStampPlacement = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!activeStamp || !viewerAreaRef.current) return;
        if ((e.target as HTMLElement).closest('.stamp-wrapper, button, .pdf-toolbar')) return;

        const rect = viewerAreaRef.current.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
    
        const newStamp: StampType = {
            id: `stamp-${Date.now()}`,
            type: activeStamp,
            date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            x,
            y,
        };
    
        setStamps(prev => [...prev, newStamp]);
        setActiveStamp(null);
    };

    const handleSaveStamps = () => {
        setIsSaving(true);
        onSave({ ...file, stamps: stamps });
        setTimeout(() => setIsSaving(false), 500);
    };

    const handleDownloadOriginal = () => {
        if (!pdfBlobUrl) return;
        const link = document.createElement('a');
        link.href = pdfBlobUrl;
        link.download = file.name || 'document.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="bg-slate-900 rounded-2xl shadow-2xl w-full h-full max-w-6xl max-h-[95vh] border-t-8 border-indigo-500 flex flex-col overflow-hidden text-slate-100">
            {/* Header Toolbar */}
            <header className="p-3.5 border-b border-slate-800 flex flex-wrap justify-between items-center bg-slate-950/80 flex-shrink-0 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 bg-indigo-600/20 border border-indigo-500/40 rounded-xl text-indigo-400">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5A3.375 3.375 0 0 0 10.125 2.25H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                        </svg>
                    </div>
                    <div className="truncate">
                        <div className="flex items-center gap-2">
                            <h1 className="text-base font-black text-white truncate" title={file.name}>{file.name}</h1>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${engine === 'reader' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'}`}>
                                {engine === 'reader' ? 'Canvas Document Reader' : 'Canvas Stamping Engine'}
                            </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-mono">
                            {engine === 'reader' ? 'Inline Multi-Page Canvas PDF Reader' : 'Interactive PDF.js Stamping Mode'}
                        </p>
                    </div>
                </div>

                {/* Engine Selector and Actions */}
                <div className="flex items-center gap-2 flex-wrap">
                    <div className="bg-slate-900 border border-slate-700/80 p-1 rounded-xl flex items-center gap-1 shadow-inner">
                        <button
                            type="button"
                            onClick={() => setEngine('reader')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${engine === 'reader' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
                            title="Use Multi-Page Document Reader"
                        >
                            <span>📄 Document Reader</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setEngine('canvas')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${engine === 'canvas' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
                            title="Use Interactive Stamping Canvas Mode"
                        >
                            <span>🏷️ Stamp Mode</span>
                        </button>
                    </div>

                    {engine === 'canvas' && (
                        <div className="pdf-toolbar flex items-center gap-2 bg-slate-900 border border-slate-700/80 p-1 rounded-xl">
                            <button onClick={() => setFitMode('page')} className={`px-2 py-1 rounded text-xs font-bold ${fitMode === 'page' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}>Fit Page</button>
                            <button onClick={() => setFitMode('width')} className={`px-2 py-1 rounded text-xs font-bold ${fitMode === 'width' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}>Fit Width</button>
                            <span className="w-px h-4 bg-slate-700"></span>
                            <button onClick={onZoomOut} className="px-2 py-1 rounded hover:bg-slate-800 font-bold text-sm text-slate-300">-</button>
                            <span className="text-xs font-mono text-slate-300 px-1">{Math.round(scale * 100)}%</span>
                            <button onClick={onZoomIn} className="px-2 py-1 rounded hover:bg-slate-800 font-bold text-sm text-slate-300">+</button>
                            <span className="w-px h-4 bg-slate-700"></span>
                            <button onClick={onPrevPage} disabled={pageNum <= 1} className="px-2 py-1 rounded hover:bg-slate-800 disabled:opacity-40 font-bold text-sm text-slate-300">‹</button>
                            <span className="text-xs font-mono text-slate-300">P. {pageNum}/{numPages || '?'}</span>
                            <button onClick={onNextPage} disabled={pageNum >= numPages} className="px-2 py-1 rounded hover:bg-slate-800 disabled:opacity-40 font-bold text-sm text-slate-300">›</button>
                        </div>
                    )}

                    <button 
                        onClick={onClose} 
                        className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors font-bold text-lg"
                        title="Close PDF Viewer"
                    >
                        &times;
                    </button>
                </div>
            </header>

            {/* Viewer Content Area */}
            <div 
                ref={containerRef}
                className="flex-1 relative overflow-auto bg-slate-950 flex items-center justify-center p-2"
                onClick={engine === 'canvas' ? handleStampPlacement : undefined}
                style={{ cursor: activeStamp && engine === 'canvas' ? 'crosshair' : 'default' }}
            >
                {isLoadingPdf ? (
                    <div className="p-12 text-center text-slate-300 font-medium flex flex-col items-center gap-3">
                        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-sm font-bold">Initializing ActiveX PDF Reader Control...</p>
                    </div>
                ) : pdfError ? (
                    <div className="p-8 max-w-md text-center bg-rose-950/80 border border-rose-800 rounded-2xl shadow-xl">
                        <p className="text-rose-300 font-bold text-sm mb-3">{pdfError}</p>
                        <div className="flex justify-center gap-3">
                            <button onClick={handleDownloadOriginal} className="px-4 py-2 bg-rose-800 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md">
                                📥 Download File
                            </button>
                        </div>
                    </div>
                ) : isImageFile && pdfBlobUrl ? (
                    <div className="w-full h-full flex items-center justify-center p-4 overflow-auto">
                        <img
                            src={pdfBlobUrl}
                            alt={file.name}
                            className="max-w-full max-h-[75vh] object-contain rounded-lg border border-slate-800 shadow-2xl bg-white"
                        />
                    </div>
                ) : engine === 'reader' ? (
                    <div className="w-full h-full flex flex-col overflow-hidden rounded-xl border border-slate-800 shadow-2xl">
                        {pdfUint8Array || pdfBlobUrl ? (
                            <PdfCanvasViewer
                                src={pdfUint8Array || pdfBlobUrl}
                                title={file.name}
                                className="w-full h-full min-h-[500px]"
                            />
                        ) : (
                            <div className="p-8 text-center text-slate-400">PDF source not ready.</div>
                        )}
                    </div>
                ) : (
                    /* Interactive PDF.js Stamping Canvas */
                    <div ref={viewerAreaRef} className="relative my-auto">
                        {!pdfDoc || pageRendering ? (
                            <div className="p-12 text-center text-slate-400 font-semibold flex flex-col items-center gap-2">
                                <div className="w-6 h-6 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                                <span>Rendering PDF Page...</span>
                            </div>
                        ) : (
                            <canvas ref={canvasRef} className="shadow-2xl rounded-sm border border-slate-800 bg-white"></canvas>
                        )}
                        <div className="absolute inset-0 pointer-events-none">
                            {stamps.map(stamp => (
                                <div key={stamp.id} className="absolute stamp-wrapper" style={{ left: `${stamp.x}%`, top: `${stamp.y}%`}}>
                                    <div style={{ transform: 'translate(-50%, -50%)' }}>
                                        <Stamp type={stamp.type} date={stamp.date} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Footer */}
            <footer className="p-3 bg-slate-950 border-t border-slate-800 flex flex-wrap justify-between items-center gap-3 flex-shrink-0 text-xs">
                <div className="flex items-center gap-2 text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span>
                        {isImageFile
                            ? 'Image Preview Ready • Download below if needed.'
                            : engine === 'reader' 
                            ? 'Document Reader Ready • Switch to Stamp Mode to place stamps.' 
                            : 'Interactive Stamp Mode • Pick a stamp from toolbox and click document to place.'}
                    </span>
                </div>
                <div className="flex items-center gap-3">
                    <button 
                        onClick={handleDownloadOriginal} 
                        className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl transition-colors border border-slate-700"
                    >
                        📥 Download PDF
                    </button>
                    {engine === 'canvas' && (
                        <button 
                            onClick={handleSaveStamps} 
                            disabled={isSaving} 
                            className="py-2 px-5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all shadow-md disabled:opacity-50"
                        >
                            {isSaving ? 'Saving...' : '💾 Save Stamps'}
                        </button>
                    )}
                </div>
            </footer>
        </div>
    );
};

export default PdfViewer;
