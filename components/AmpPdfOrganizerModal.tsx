import React, { useState, useRef, useEffect } from 'react';
import { X, Upload, FileText, Image as ImageIcon, CheckCircle, Download, Loader2, Mail, ArrowUp, ArrowDown, Printer, Copy, Check } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { GoogleGenAI } from '@google/genai';

import { User } from '../types';
import PdfCanvasViewer from './PdfCanvasViewer';

interface AmpPdfOrganizerModalProps {
    onClose: () => void;
    currentUser: User;
}

interface UploadedFile {
    file: File;
    id: string;
    type: 'pdf' | 'image';
    preview?: string;
}

const AmpPdfOrganizerModal: React.FC<AmpPdfOrganizerModalProps> = ({ onClose, currentUser }) => {
    const [files, setFiles] = useState<UploadedFile[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [progress, setProgress] = useState('');
    const [result, setResult] = useState<{ title: string; summary: string; pdfBytes: Uint8Array; pdfUrl: string; pdfDataUri: string } | null>(null);
    const [isEmailing, setIsEmailing] = useState(false);
    const [emailSuccess, setEmailSuccess] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Cleanup object URLs to prevent memory leaks
    useEffect(() => {
        return () => {
            if (result?.pdfUrl) {
                URL.revokeObjectURL(result.pdfUrl);
            }
            files.forEach(f => {
                if (f.preview) URL.revokeObjectURL(f.preview);
            });
        };
    }, [result, files]);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => {
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            processSelectedFiles(Array.from(e.dataTransfer.files));
        }
    };

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            processSelectedFiles(Array.from(e.target.files));
        }
    };

    const processSelectedFiles = (selectedFiles: File[]) => {
        const newFiles: UploadedFile[] = [];
        selectedFiles.forEach(file => {
            if (file.type === 'application/pdf') {
                newFiles.push({ file, id: Math.random().toString(36).substring(7), type: 'pdf' });
            } else if (file.type.startsWith('image/')) {
                const preview = URL.createObjectURL(file);
                newFiles.push({ file, id: Math.random().toString(36).substring(7), type: 'image', preview });
            }
        });
        setFiles(prev => [...prev, ...newFiles]);
    };

    const removeFile = (id: string) => {
        setFiles(prev => prev.filter(f => f.id !== id));
    };

    const moveFile = (index: number, direction: 'up' | 'down') => {
        const newFiles = [...files];
        if (direction === 'up' && index > 0) {
            [newFiles[index - 1], newFiles[index]] = [newFiles[index], newFiles[index - 1]];
        } else if (direction === 'down' && index < newFiles.length - 1) {
            [newFiles[index + 1], newFiles[index]] = [newFiles[index], newFiles[index + 1]];
        }
        setFiles(newFiles);
    };

    const processDocuments = async () => {
        if (files.length === 0) return;
        setIsProcessing(true);
        setProgress('Merging documents...');

        try {
            // Helper for browser base64 conversion
            const arrayBufferToBase64 = (buffer: ArrayBuffer | Uint8Array) => {
                let binary = '';
                const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
                const len = bytes.byteLength;
                for (let i = 0; i < len; i++) {
                    binary += String.fromCharCode(bytes[i]);
                }
                return window.btoa(binary);
            };

            // 1. Merge Documents
            const mergedPdf = await PDFDocument.create();
            const geminiParts: any[] = [];

            for (const uploadedFile of files) {
                const arrayBuffer = await uploadedFile.file.arrayBuffer();
                
                if (uploadedFile.type === 'pdf') {
                    const pdfDoc = await PDFDocument.load(arrayBuffer);
                    const copiedPages = await mergedPdf.copyPages(pdfDoc, pdfDoc.getPageIndices());
                    copiedPages.forEach((page) => mergedPdf.addPage(page));
                    
                    // Add to Gemini parts
                    geminiParts.push({
                        inlineData: {
                            data: arrayBufferToBase64(arrayBuffer),
                            mimeType: 'application/pdf'
                        }
                    });
                } else if (uploadedFile.type === 'image') {
                    let image;
                    try {
                        if (uploadedFile.file.type === 'image/jpeg' || uploadedFile.file.type === 'image/jpg') {
                            try {
                                image = await mergedPdf.embedJpg(arrayBuffer);
                            } catch (e) {
                                image = await mergedPdf.embedPng(arrayBuffer);
                            }
                        } else if (uploadedFile.file.type === 'image/png') {
                            try {
                                image = await mergedPdf.embedPng(arrayBuffer);
                            } catch (e) {
                                image = await mergedPdf.embedJpg(arrayBuffer);
                            }
                        } else {
                            try {
                                image = await mergedPdf.embedJpg(arrayBuffer);
                            } catch (e) {
                                image = await mergedPdf.embedPng(arrayBuffer);
                            }
                        }
                    } catch (err) {
                        console.error(`Failed to embed image ${uploadedFile.file.name}:`, err);
                        continue;
                    }

                    if (image) {
                        const page = mergedPdf.addPage();
                        const { width, height } = page.getSize();
                        const imgDims = image.scaleToFit(width - 100, height - 100);
                        
                        page.drawImage(image, {
                            x: page.getWidth() / 2 - imgDims.width / 2,
                            y: page.getHeight() / 2 - imgDims.height / 2,
                            width: imgDims.width,
                            height: imgDims.height,
                        });

                        // Add to Gemini parts
                        geminiParts.push({
                            inlineData: {
                                data: arrayBufferToBase64(arrayBuffer),
                                mimeType: uploadedFile.file.type
                            }
                        });
                    }
                }
            }

            const pdfBytes = await mergedPdf.save();
            const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
            const pdfUrl = URL.createObjectURL(pdfBlob);
            const pdfDataUri = `data:application/pdf;base64,${arrayBufferToBase64(pdfBytes)}`;

            // 2. AI Analysis
            setProgress('Analyzing content with AI...');
            let generatedTitle = 'Merged Document';
            let generatedSummary = 'Summary could not be generated.';

            try {
                const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
                const prompt = `Analyze the provided documents and images. 
                1. Generate a highly relevant, professional title for this combined document.
                2. Provide a concise executive summary of what these documents contain.
                
                Format your response exactly like this:
                TITLE: [Your Title Here]
                SUMMARY: [Your Summary Here]`;

                const response = await ai.models.generateContent({
                    model: 'gemini-3-flash-preview',
                    contents: {
                        parts: [
                            ...geminiParts,
                            { text: prompt }
                        ]
                    }
                });

                const text = response.text || '';
                const titleMatch = text.match(/TITLE:\s*(.*)/i);
                const summaryMatch = text.match(/SUMMARY:\s*([\s\S]*)/i);

                if (titleMatch && titleMatch[1]) generatedTitle = titleMatch[1].trim();
                if (summaryMatch && summaryMatch[1]) generatedSummary = summaryMatch[1].trim();

            } catch (aiError) {
                console.error("AI Analysis failed:", aiError);
                generatedSummary = "AI analysis failed or was skipped due to an error.";
            }

            setResult({
                title: generatedTitle,
                summary: generatedSummary,
                pdfBytes,
                pdfUrl,
                pdfDataUri
            });

        } catch (error) {
            console.error("Error processing documents:", error);
            alert("An error occurred while processing the documents. Please check the console for details.");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleApproveAndSave = async () => {
        if (!result) return;
        setIsEmailing(true);
        
        try {
            // First download the PDF
            const a = document.createElement('a');
            a.href = result.pdfUrl;
            a.download = `${result.title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);

            // Then send the email via backend
            const formData = new FormData();
            formData.append('title', result.title);
            formData.append('summary', result.summary);
            formData.append('agentName', currentUser.name);
            formData.append('agentEmail', currentUser.email);
            
            const pdfBlob = new Blob([result.pdfBytes], { type: 'application/pdf' });
            formData.append('pdf', pdfBlob, `${result.title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`);

            const response = await fetch('/api/email-pdf', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                throw new Error('Failed to send email');
            }

            const documentName = result.title.replace(/[^a-zA-Z0-9]/g, '');
            const emailAddress = `${documentName}@ampcgllp.com`.toLowerCase();
            
            setEmailSuccess(true);
            alert(`Document successfully saved and auto-emailed to: ${emailAddress} (BCC: ${currentUser.email})`);
            
            setTimeout(() => setEmailSuccess(false), 3000);
        } catch (error) {
            console.error("Error saving and emailing:", error);
            alert("Document downloaded, but there was an error sending the automated email.");
        } finally {
            setIsEmailing(false);
        }
    };

    const downloadPdf = () => {
        if (!result) return;
        const a = document.createElement('a');
        a.href = result.pdfUrl;
        a.download = `${result.title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    const handlePrint = () => {
        if (!result) return;
        const printWindow = window.open(result.pdfUrl, '_blank');
        if (printWindow) {
            printWindow.onload = () => {
                printWindow.print();
            };
        }
    };

    const copyLink = () => {
        navigator.clipboard.writeText("https://ai.studio/apps/ebbbdf63-5ad3-487d-86fa-953cd7f06055?fullscreenApplet=true");
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
    };

    return (
        <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-700 text-slate-200">
            {/* Header */}
            <div className="bg-slate-950 px-6 py-4 flex justify-between items-center shrink-0 border-b border-slate-800">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-[0_0_15px_rgba(99,102,241,0.5)]">
                        <FileText className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white tracking-wide">AMP PDF Organizer System</h2>
                        <p className="text-slate-400 text-xs uppercase tracking-wider">Intelligent Document Processing</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white">
                    <X className="w-6 h-6" />
                </button>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto p-6 relative">
                {/* Background Branding */}
                <div className="absolute inset-0 pointer-events-none opacity-20 flex items-center justify-center overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-tr from-indigo-900/50 to-purple-900/50 z-10" />
                    <video 
                        src="/acgaanimation.mp4" 
                        autoPlay 
                        loop 
                        muted 
                        playsInline
                        className="w-full h-full object-cover opacity-50 mix-blend-screen"
                    />
                    <div className="absolute w-[500px] h-[500px] bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-full blur-[100px] z-0 opacity-30" />
                </div>

                <div className="relative z-20">
                    {!result ? (
                        <div className="space-y-6">
                            {/* Upload Area */}
                            <div 
                                className={`border-2 border-dashed rounded-xl p-10 text-center transition-all ${isDragging ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-700 hover:border-slate-600 bg-slate-800/50'}`}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                            >
                                <Upload className={`w-12 h-12 mx-auto mb-4 ${isDragging ? 'text-indigo-400' : 'text-slate-500'}`} />
                                <h3 className="text-lg font-medium text-white mb-2">Drag & Drop Files Here</h3>
                                <p className="text-slate-400 text-sm mb-6">Supports PDF, PNG, JPG, JPEG</p>
                                <button 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors shadow-lg shadow-indigo-900/20"
                                >
                                    Browse Files
                                </button>
                                <input 
                                    type="file" 
                                    ref={fileInputRef} 
                                    onChange={handleFileInput} 
                                    className="hidden" 
                                    multiple 
                                    accept=".pdf,image/png,image/jpeg,image/jpg"
                                />
                            </div>

                            {/* File List */}
                            {files.length > 0 && (
                                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                                    <h4 className="text-sm font-medium text-slate-300 mb-3 uppercase tracking-wider flex justify-between items-center">
                                        <span>Queued Documents ({files.length})</span>
                                        <span className="text-xs text-slate-500 normal-case">Drag or use arrows to reorder</span>
                                    </h4>
                                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                                        {files.map((file, index) => (
                                            <div key={file.id} className="flex items-center justify-between bg-slate-900 p-3 rounded-lg border border-slate-800 group hover:border-slate-600 transition-colors">
                                                <div className="flex items-center gap-3 overflow-hidden">
                                                    <div className="text-slate-500 font-mono text-xs w-4">{index + 1}.</div>
                                                    {file.type === 'pdf' ? (
                                                        <FileText className="w-8 h-8 text-red-400 shrink-0" />
                                                    ) : (
                                                        <div className="w-8 h-8 rounded bg-slate-800 overflow-hidden shrink-0 border border-slate-700">
                                                            <img src={file.preview} alt="preview" className="w-full h-full object-cover" />
                                                        </div>
                                                    )}
                                                    <span className="text-sm text-slate-300 truncate">{file.file.name}</span>
                                                </div>
                                                <div className="flex items-center gap-1 opacity-50 group-hover:opacity-100 transition-opacity">
                                                    <button 
                                                        onClick={() => moveFile(index, 'up')} 
                                                        disabled={index === 0} 
                                                        className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"
                                                        title="Move Up"
                                                    >
                                                        <ArrowUp className="w-4 h-4" />
                                                    </button>
                                                    <button 
                                                        onClick={() => moveFile(index, 'down')} 
                                                        disabled={index === files.length - 1} 
                                                        className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"
                                                        title="Move Down"
                                                    >
                                                        <ArrowDown className="w-4 h-4" />
                                                    </button>
                                                    <div className="w-px h-4 bg-slate-700 mx-1" />
                                                    <button 
                                                        onClick={() => removeFile(file.id)} 
                                                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded transition-colors"
                                                        title="Remove File"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    
                                    <div className="mt-6 flex justify-end">
                                        <button 
                                            onClick={processDocuments}
                                            disabled={isProcessing}
                                            className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-lg font-medium transition-all shadow-lg shadow-indigo-900/30 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {isProcessing ? (
                                                <>
                                                    <Loader2 className="w-5 h-5 animate-spin" />
                                                    {progress}
                                                </>
                                            ) : (
                                                <>
                                                    <CheckCircle className="w-5 h-5" />
                                                    Process & Preview Document
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-6 animate-fade-in-up">
                            <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700 space-y-4">
                                <div className="flex justify-between items-start gap-4">
                                    <div>
                                        <h4 className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">AI-Generated Title</h4>
                                        <p className="text-lg font-medium text-white">{result.title}</p>
                                    </div>
                                    <div className="bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full text-xs font-medium border border-emerald-500/20 flex items-center gap-1.5">
                                        <CheckCircle className="w-3.5 h-3.5" />
                                        Ready for Approval
                                    </div>
                                </div>
                                <div className="h-px bg-slate-700 w-full" />
                                <div>
                                    <h4 className="text-xs font-semibold text-purple-400 uppercase tracking-wider mb-2">Executive Summary</h4>
                                    <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{result.summary}</p>
                                </div>
                            </div>

                            {/* PDF Preview */}
                            <div className="bg-slate-900 rounded-xl border border-slate-700 overflow-hidden h-[400px] flex flex-col shadow-inner">
                                <div className="bg-slate-800 px-4 py-2 border-b border-slate-700 flex justify-between items-center">
                                    <span className="text-sm font-medium text-slate-300 flex items-center gap-2">
                                        <FileText className="w-4 h-4 text-indigo-400" />
                                        Document Preview
                                    </span>
                                    <span className="text-xs text-slate-500">{files.length} pages/documents merged</span>
                                </div>
                                <PdfCanvasViewer
                                    src={result.pdfDataUri}
                                    title={result.title || 'Merged Document Preview'}
                                    className="w-full flex-1"
                                    compactToolbar
                                />
                            </div>

                            {/* Actions */}
                            <div className="flex flex-wrap gap-3 justify-end items-center pt-2">
                                <button 
                                    onClick={() => setResult(null)}
                                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors border border-slate-700 text-sm"
                                >
                                    Back to Edit
                                </button>
                                <div className="flex-1" />
                                <button 
                                    onClick={handlePrint}
                                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors border border-slate-700 flex items-center gap-2 text-sm"
                                >
                                    <Printer className="w-4 h-4" />
                                    Print
                                </button>
                                <button 
                                    onClick={downloadPdf}
                                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors border border-slate-700 flex items-center gap-2 text-sm"
                                >
                                    <Download className="w-4 h-4" />
                                    Save
                                </button>
                                <button 
                                    onClick={handleApproveAndSave}
                                    disabled={isEmailing || emailSuccess}
                                    className={`px-6 py-2.5 text-white rounded-lg font-medium transition-all shadow-lg flex items-center gap-2 text-sm ${
                                        emailSuccess 
                                        ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-900/20' 
                                        : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-900/20'
                                    } disabled:opacity-70`}
                                >
                                    {isEmailing ? <Loader2 className="w-4 h-4 animate-spin" /> : 
                                     emailSuccess ? <CheckCircle className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                                    {isEmailing ? 'Saving & Sending...' : emailSuccess ? 'Saved & Sent!' : 'Approve & Save'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Footer / Legal */}
            <div className="bg-slate-950 px-6 py-4 shrink-0 border-t border-slate-800 text-[10px] text-slate-500 leading-relaxed flex flex-col gap-3">
                <div>
                    <p className="mb-1">
                        <strong className="text-slate-400">PRIVACY NOTICE:</strong> Files uploaded to the AMP PDF Organizer System are processed securely in-memory and are not stored permanently on our web servers. They are held only long enough to be merged, analyzed by AI, and routed via email.
                    </p>
                    <p>
                        <strong className="text-slate-400">LEGAL DISCLAIMER:</strong> This system is proprietary to AMP Consulting Group LLP. By using this tool, you agree to our corporate document storage policies and arbitration agreements. AMP Consulting Group LLP assumes no liability for the misrouting of documents due to user error or network failures. Confidential information must be handled in accordance with AMPCG compliance guidelines.
                    </p>
                </div>
                
                <div className="flex items-center justify-between pt-3 border-t border-slate-800/50">
                    <div className="flex items-center gap-2 overflow-hidden">
                        <span className="text-slate-400 font-medium whitespace-nowrap">Share Applet:</span>
                        <code className="bg-slate-900 px-2 py-1 rounded border border-slate-800 text-indigo-400 select-all truncate max-w-[400px]">
                            https://ai.studio/apps/ebbbdf63-5ad3-487d-86fa-953cd7f06055?fullscreenApplet=true
                        </code>
                    </div>
                    <button 
                        onClick={copyLink}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-300 transition-colors border border-slate-700 whitespace-nowrap"
                    >
                        {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedLink ? 'Copied!' : 'Copy Link'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AmpPdfOrganizerModal;
