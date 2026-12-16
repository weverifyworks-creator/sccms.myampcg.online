
import React, { useState, useRef, useEffect } from 'react';
import { User, ManagedFile } from '../types';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Signature, Image as ImageIcon, Check, X, Lock, Send, AlertCircle } from 'lucide-react';
import PdfViewer from './PdfViewer';
import { ensurePdfJsWorker } from './PdfCanvasViewer';

interface SignDocumentModalProps {
  user: User;
  files: ManagedFile[];
  onClose: () => void;
  onSave: (file: ManagedFile) => void;
}

const SignDocumentModal: React.FC<SignDocumentModalProps> = ({ user, files, onClose, onSave }) => {
  const [activeTab, setActiveTab] = useState<'sign' | 'history'>('sign');
  const [step, setStep] = useState<'select' | 'edit' | 'layout' | 'confirm' | 'pin'>('select');
  const [selectedFile, setSelectedFile] = useState<ManagedFile | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [signatureType, setSignatureType] = useState<'draw' | 'type' | 'upload'>('draw');
  const [typedSignature, setTypedSignature] = useState('');
  const [attachment, setAttachment] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  
  // New Notary Fields
  const [includeAcknowledgement, setIncludeAcknowledgement] = useState(false);
  const [includeJurat, setIncludeJurat] = useState(false);
  const [includeSeal, setIncludeSeal] = useState(false);
  const [includeNotarySignature, setIncludeNotarySignature] = useState(false);
  const [includeElectronicNotarization, setIncludeElectronicNotarization] = useState(false);
  const [includeDate, setIncludeDate] = useState(false);

  const [sigPos, setSigPos] = useState({ x: 50, y: 50 });
  const [notarySigPos, setNotarySigPos] = useState({ x: 50, y: 70 });
  const [attachPos, setAttachPos] = useState({ x: 150, y: 150 });
  const [attachScale, setAttachScale] = useState(1.0);
  const [ackPos, setAckPos] = useState({ x: 100, y: 200 });
  const [juratPos, setJuratPos] = useState({ x: 100, y: 300 });
  const [sealPos, setSealPos] = useState({ x: 300, y: 300 });
  const [electronicNotarizationPos, setElectronicNotarizationPos] = useState({ x: 100, y: 400 });
  const [datePos, setDatePos] = useState({ x: 300, y: 50 });

  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [showNotationAlert, setShowNotationAlert] = useState(false);
  const [docAspectRatio, setDocAspectRatio] = useState(0.75); // Default 3:4

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sigUploadRef = useRef<HTMLInputElement>(null);
  const layoutContainerRef = useRef<HTMLDivElement>(null);

  // Document Preview Generation
  useEffect(() => {
    if (step === 'layout') {
      setShowNotationAlert(true);
    }
  }, [step]);

  useEffect(() => {
    if (selectedFile) {
      if (selectedFile.type.startsWith('image/')) {
        setPreviewUrl(selectedFile.content);
        const img = new Image();
        img.onload = () => setDocAspectRatio(img.width / img.height);
        img.src = selectedFile.content;
      } else if (selectedFile.type === 'application/pdf') {
        setIsPreviewLoading(true);
        const renderPdfPreview = async () => {
          try {
            const pdfjsLib = ensurePdfJsWorker();
            const base64Data = selectedFile.content.includes('base64,')
              ? selectedFile.content.split('base64,')[1]
              : selectedFile.content;
            const pdfData = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
            const loadingTask = pdfjsLib.getDocument({ data: pdfData });
            const pdf = await loadingTask.promise;
            const page = await pdf.getPage(1);
            
            const viewport = page.getViewport({ scale: 1.0 });
            setDocAspectRatio(viewport.width / viewport.height);
            
            const renderViewport = page.getViewport({ scale: 1.5 });
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.height = renderViewport.height;
            canvas.width = renderViewport.width;
            
            await page.render({ canvasContext: context, viewport: renderViewport }).promise;
            setPreviewUrl(canvas.toDataURL());
          } catch (err) {
            console.error('Error generating PDF preview:', err);
          } finally {
            setIsPreviewLoading(false);
          }
        };
        renderPdfPreview();
      }
    }
  }, [selectedFile]);

  // Signature drawing logic
  useEffect(() => {
    if (step === 'edit' && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let drawing = false;
      const getPos = (e: MouseEvent | TouchEvent) => {
        const rect = canvas.getBoundingClientRect();
        const clientX = 'touches' in e ? (e as TouchEvent).touches[0].clientX : (e as MouseEvent).clientX;
        const clientY = 'touches' in e ? (e as TouchEvent).touches[0].clientY : (e as MouseEvent).clientY;
        
        // Scale coordinates to match internal canvas resolution
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        
        return { 
          x: (clientX - rect.left) * scaleX, 
          y: (clientY - rect.top) * scaleY 
        };
      };

      const startDrawing = (e: MouseEvent | TouchEvent) => {
        drawing = true;
        const { x, y } = getPos(e);
        ctx.beginPath();
        ctx.moveTo(x, y);
      };

      const draw = (e: MouseEvent | TouchEvent) => {
        if (!drawing) return;
        e.preventDefault();
        const { x, y } = getPos(e);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#000';
        ctx.lineTo(x, y);
        ctx.stroke();
      };

      const stopDrawing = () => drawing = false;

      canvas.addEventListener('mousedown', startDrawing as any);
      canvas.addEventListener('mousemove', draw as any);
      canvas.addEventListener('mouseup', stopDrawing);
      canvas.addEventListener('touchstart', startDrawing as any, { passive: false });
      canvas.addEventListener('touchmove', draw as any, { passive: false });
      canvas.addEventListener('touchend', stopDrawing);

      return () => {
        canvas.removeEventListener('mousedown', startDrawing as any);
        canvas.removeEventListener('mousemove', draw as any);
        canvas.removeEventListener('mouseup', stopDrawing);
        canvas.removeEventListener('touchstart', startDrawing as any);
        canvas.removeEventListener('touchmove', draw as any);
        canvas.removeEventListener('touchend', stopDrawing);
      };
    }
  }, [step]);

  const handleClearSignature = () => {
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      setSignature(null);
    }
  };

  const handleFileSelect = (file: ManagedFile) => {
    setSelectedFile(file);
    setStep('edit');
  };

  const handleAttachmentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => setAttachment(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => setSignature(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleProceedToLayout = () => {
    if (signatureType === 'draw' && canvasRef.current) {
      const dataUrl = canvasRef.current.toDataURL();
      setSignature(dataUrl);
    } else if (signatureType === 'type' && typedSignature) {
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 150;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.font = 'italic 60px serif';
        ctx.fillStyle = 'black';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(typedSignature, canvas.width / 2, canvas.height / 2);
        setSignature(canvas.toDataURL());
      }
    }
    setStep('layout');
  };

  const handleProceedToConfirm = () => {
    setStep('confirm');
  };

  const generateFinalPdf = async (stampsToBurn: any[]) => {
    if (!selectedFile) return null;

    try {
      // Helper to fetch external images
      const fetchLogo = async (url: string) => {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 5000);
          const res = await fetch(url, { signal: controller.signal, cache: 'no-cache' });
          clearTimeout(timeoutId);
          if (!res.ok) return null;
          return await res.arrayBuffer();
        } catch (e) {
          console.warn(`Could not fetch image from ${url}:`, e);
          return null;
        }
      };

      let pdfDoc;
      if (selectedFile.type === 'application/pdf') {
        const existingPdfBytes = Uint8Array.from(atob(selectedFile.content.split(',')[1]), c => c.charCodeAt(0));
        pdfDoc = await PDFDocument.load(existingPdfBytes);
      } else {
        pdfDoc = await PDFDocument.create();
        const imgBytes = Uint8Array.from(atob(selectedFile.content.split(',')[1]), c => c.charCodeAt(0));
        let image;
        if (selectedFile.type === 'image/jpeg') image = await pdfDoc.embedJpg(imgBytes);
        else image = await pdfDoc.embedPng(imgBytes);
        
        const page = pdfDoc.addPage([image.width, image.height]);
        page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
      }

      const pages = pdfDoc.getPages();
      const firstPage = pages[0];
      const { width, height } = firstPage.getSize();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

      for (const stamp of stampsToBurn) {
        const x = stamp.x * width;
        const y = height - (stamp.y * height);

        if (stamp.type === 'Signature' || stamp.type === 'Attachment' || stamp.type === 'NotarySignature') {
          if (stamp.content) {
            try {
              // More robust way to handle data URLs or external URLs
              const imgResponse = await fetch(stamp.content);
              const imgBytes = await imgResponse.arrayBuffer();
              
              let img;
              if (stamp.content.includes('image/png') || stamp.content.toLowerCase().endsWith('.png')) {
                img = await pdfDoc.embedPng(imgBytes);
              } else if (stamp.content.includes('image/jpeg') || stamp.content.includes('image/jpg') || stamp.content.toLowerCase().endsWith('.jpg') || stamp.content.toLowerCase().endsWith('.jpeg')) {
                img = await pdfDoc.embedJpg(imgBytes);
              } else {
                console.warn('Unsupported image type for PDF embedding:', stamp.content.substring(0, 50));
                continue;
              }
              
              // Proportional width matching the UI (Signature: 20%, Attachment: 30%, NotarySig: 30%)
              const uiWidthPercent = stamp.type === 'Signature' ? 0.2 : 0.3;
              const imgWidth = width * uiWidthPercent * (stamp.scale || 1);
              const imgHeight = (img.height / img.width) * imgWidth;
              
              firstPage.drawImage(img, {
                x,
                y: y - imgHeight,
                width: imgWidth,
                height: imgHeight,
              });
            } catch (e) { console.error('Error embedding stamp image', e); }
          }
        } else if (stamp.type === 'ElectronicNotarization') {
          const boxWidth = width * 0.5; // 50% width
          const boxHeight = 120; // Increased height
          firstPage.drawRectangle({
            x,
            y: y - boxHeight,
            width: boxWidth,
            height: boxHeight,
            color: rgb(0.96, 0.97, 1),
            borderColor: rgb(0.3, 0.3, 0.7),
            borderWidth: 1,
          });
          firstPage.drawText('Electronic Notarization Record', {
            x: x + 10,
            y: y - 20,
            size: 8,
            font: fontBold,
            color: rgb(0.2, 0.2, 0.5),
          });
          firstPage.drawText('This document was electronically notarized using the AMPENN Secure Administrative Shield.', {
            x: x + 10,
            y: y - 35,
            size: 6,
            font: fontItalic,
            color: rgb(0.1, 0.1, 0.4),
            maxWidth: boxWidth - 20,
            lineHeight: 8,
          });
          const notationText = '** NOTATION: Although all security requirements for the implementation and use of this system are met; its use is limited as an alternative/backup resource after attempting the (site-directed) notarization routine with Proof network (#1 Rated Online Notary Service).';
          firstPage.drawText(notationText, {
            x: x + 10,
            y: y - 65,
            size: 5,
            font: fontBold,
            color: rgb(0.3, 0.3, 0.6),
            maxWidth: boxWidth - 20,
            lineHeight: 6,
          });

          // Add mini logos to the stamp if possible
          try {
            const logo1Res = await fetch('https://www.ampcgfoundation.org/confidential/SIGNATURE.png');
            const logo1Bytes = await logo1Res.arrayBuffer();
            const logo1 = await pdfDoc.embedPng(logo1Bytes);
            firstPage.drawImage(logo1, { x: x + 10, y: y - 115, width: 40, height: 20 });
          } catch (e) { /* ignore if fails */ }

          firstPage.drawText(`ID: ${stamp.date.split('T')[0]}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`, {
            x: x + 50,
            y: y - 105,
            size: 6,
            font,
            color: rgb(0.5, 0.5, 0.8),
          });
        } else if (stamp.type === 'Acknowledgement' || stamp.type === 'Jurat') {
          const boxWidth = width * 0.5; // 50% width
          const boxHeight = stamp.type === 'Acknowledgement' ? 120 : 80; // Acknowledgement needs more space
          firstPage.drawRectangle({
            x,
            y: y - boxHeight,
            width: boxWidth,
            height: boxHeight,
            color: rgb(1, 1, 1),
            borderColor: rgb(0.7, 0.5, 0.2),
            borderWidth: 1,
          });
          const text = stamp.type === 'Acknowledgement' 
            ? 'State of California, County of __________. On this ___ day of __________, 20___, before me, __________, Notary Public, personally appeared __________, who proved to me on the basis of satisfactory evidence to be the person(s) whose name(s) is/are subscribed to the within instrument and acknowledged to me that he/she/they executed the same in his/her/their authorized capacity(ies), and that by his/her/their signature(s) on the instrument the person(s), or the entity upon behalf of which the person(s) acted, executed the instrument. I certify under PENALTY OF PERJURY under the laws of the State of California that the foregoing paragraph is true and correct. WITNESS my hand and official seal.'
            : 'State of California, County of __________. Subscribed and sworn to (or affirmed) before me on this ___ day of __________, 20___, by __________, proved to me on the basis of satisfactory evidence to be the person(s) who appeared before me.';
          firstPage.drawText(text, {
            x: x + 10,
            y: y - 15,
            size: 6,
            font,
            color: rgb(0.2, 0.2, 0.2),
            maxWidth: boxWidth - 20,
            lineHeight: 8,
          });
          firstPage.drawText(stamp.type, {
            x: x + 10,
            y: y - boxHeight + 10,
            size: 7,
            font: fontBold,
            color: rgb(0.6, 0.4, 0.1),
          });
        } else if (stamp.type === 'Seal') {
          const sealSize = width * 0.15; // 15% width
          try {
            const sealRes = await fetch('https://www.ampcgfoundation.org/confidential/amlpseal.jpeg');
            const sealBytes = await sealRes.arrayBuffer();
            const sealImg = await pdfDoc.embedJpg(sealBytes);
            firstPage.drawImage(sealImg, {
              x,
              y: y - sealSize,
              width: sealSize,
              height: sealSize,
            });
          } catch (e) {
            console.warn('Failed to embed seal image, falling back to box:', e);
            firstPage.drawRectangle({
              x,
              y: y - sealSize,
              width: sealSize,
              height: sealSize,
              color: rgb(1, 1, 1),
              borderColor: rgb(0.6, 0.6, 0.6),
              borderWidth: 1,
              dashArray: [5, 5],
            });
            firstPage.drawText('Notary Seal\nHere', {
              x: x + sealSize * 0.15,
              y: y - sealSize * 0.4,
              size: sealSize * 0.1,
              font: fontBold,
              color: rgb(0.6, 0.6, 0.6),
              lineHeight: sealSize * 0.12,
            });
          }
        } else if (stamp.type === 'Date') {
          firstPage.drawText(stamp.content || new Date(stamp.date).toLocaleDateString(), {
            x,
            y: y - 10,
            size: 10,
            font: fontBold,
            color: rgb(0, 0.4, 0.2),
          });
        } else if (stamp.type !== 'Accepted') {
          const boxWidth = width * 0.3;
          const boxHeight = 40;
          firstPage.drawRectangle({
            x,
            y: y - boxHeight,
            width: boxWidth,
            height: boxHeight,
            color: rgb(0.98, 0.98, 1),
            borderColor: rgb(0.4, 0.4, 0.8),
            borderWidth: 1,
          });
          firstPage.drawText(stamp.type, {
            x: x + 5,
            y: y - 15,
            size: 10,
            font: fontBold,
            color: rgb(0, 0, 0),
          });
          firstPage.drawText(new Date(stamp.date).toLocaleString(), {
            x: x + 5,
            y: y - 30,
            size: 8,
            font,
            color: rgb(0.4, 0.4, 0.4),
          });
        }
      }

      // Add Disclaimer Page
      const disclaimerPage = pdfDoc.addPage([600, 800]);
      const { width: dWidth, height: dHeight } = disclaimerPage.getSize();
      
      // Embed Logos and Disclaimer Image
      const disclaimerImgBytes = await fetchLogo('https://www.ampcgfoundation.org/confidential/ELECTRONICDISCLAIM.png');
      if (disclaimerImgBytes) {
        try {
          const disclaimerImg = await pdfDoc.embedPng(disclaimerImgBytes);
          const imgWidth = dWidth - 100;
          const imgHeight = (disclaimerImg.height / disclaimerImg.width) * imgWidth;
          disclaimerPage.drawImage(disclaimerImg, { 
            x: 50, 
            y: dHeight - imgHeight - 50, 
            width: imgWidth, 
            height: imgHeight 
          });
        } catch (e) {
          console.error('Error embedding Disclaimer Image:', e);
        }
      }

      const logo1Bytes = await fetchLogo('https://www.ampcgfoundation.org/confidential/SIGNATURE.png');
      if (logo1Bytes) {
        try {
          const logo1 = await pdfDoc.embedPng(logo1Bytes);
          disclaimerPage.drawImage(logo1, { x: dWidth - 150, y: 50, width: 100, height: 40 });
        } catch (e) {
          console.error('Error embedding Logo 1:', e);
        }
      }

      const disclaimerTitle = 'SYSTEM NOTATION & LEGAL DISCLAIMER';
      disclaimerPage.drawText(disclaimerTitle, { x: 50, y: dHeight - 150, size: 14, font: fontBold, color: rgb(0.1, 0.1, 0.1) });

      const disclaimerText = `altho all security requirements for the implementation and use of this system are met; its use is limited as an alternative/backup resource after first attempting the (site directed) notarization routines found via our website at (www.Weverify.works or www.ampnotarynow.website) in partnership with the Proof network, #1 Rated Online Notary Service Trusted by thousands for life’s most important transactions, our platform’s notaries deliver exceptional service every day.\n\nBefore utilizing THIS alternative notarization instrument for Online notarization ; THE PROCTORING AGENT And commissioned notary; for Routine backup, PROCEDRIAL QUALITY, TRAINING AND compliance monitoring purposes; I CAN CONFIRM THE SIGNER WAS/has been SUCCESSFULLY VERIFIED VIA THE PROOF PLATFORM OR BY FURNISHING ACCEPTABLE PROOF OF IDENTIFICATION DOCUMENTS. all operations are subject and in accordance with our policies that may be found via our website at\nhttps://www.ampcgllp.com/terms-agreements-policies\nand in conjunction with the our service provider partnerships and their T.O.S agreements`;

      const lines = disclaimerText.split('\n');
      let yOffset = dHeight - 180;
      for (const line of lines) {
        if (line.trim() === '') {
          yOffset -= 10;
          continue;
        }
        disclaimerPage.drawText(line, {
          x: 50,
          y: yOffset,
          size: 10,
          font,
          maxWidth: 500,
          lineHeight: 14,
          color: rgb(0.2, 0.2, 0.2),
        });
        // Estimate height used
        const words = line.split(' ');
        let lineCount = 1;
        let currentLineLength = 0;
        words.forEach(w => {
          currentLineLength += w.length + 1;
          if (currentLineLength > 80) {
            lineCount++;
            currentLineLength = w.length;
          }
        });
        yOffset -= (lineCount * 14) + 10;
      }

      const footerText = `Generated on ${new Date().toLocaleString()} | AMPENN Secure Administrative Shield | Document ID: ${selectedFile.id}`;
      disclaimerPage.drawText(footerText, { x: 50, y: 50, size: 8, font: fontItalic, color: rgb(0.5, 0.5, 0.5) });

      return await pdfDoc.save();
    } catch (err) {
      console.error('PDF Generation failed:', err);
      throw err;
    }
  };

  const handlePreviewDraft = async () => {
    setIsProcessing(true);
    try {
      const previewStamps = [...(selectedFile!.stamps || [])];
      
      if (signature) previewStamps.push({ id: 'sig-pre', type: 'Signature', date: new Date().toISOString(), x: sigPos.x, y: sigPos.y, content: signature });
      if (attachment) previewStamps.push({ id: 'att-pre', type: 'Attachment', date: new Date().toISOString(), x: attachPos.x, y: attachPos.y, content: attachment, scale: attachScale });
      if (includeAcknowledgement) previewStamps.push({ id: 'ack-pre', type: 'Acknowledgement', date: new Date().toISOString(), x: ackPos.x, y: ackPos.y });
      if (includeJurat) previewStamps.push({ id: 'jur-pre', type: 'Jurat', date: new Date().toISOString(), x: juratPos.x, y: juratPos.y });
      if (includeSeal) previewStamps.push({ id: 'sea-pre', type: 'Seal', date: new Date().toISOString(), x: sealPos.x, y: sealPos.y });
      if (includeNotarySignature) previewStamps.push({ id: 'nsi-pre', type: 'NotarySignature', date: new Date().toISOString(), x: notarySigPos.x, y: notarySigPos.y, content: signature });
      if (includeElectronicNotarization) previewStamps.push({ id: 'eno-pre', type: 'ElectronicNotarization', date: new Date().toISOString(), x: electronicNotarizationPos.x, y: electronicNotarizationPos.y });
      if (includeDate) previewStamps.push({ id: 'dat-pre', type: 'Date', date: new Date().toISOString(), x: datePos.x, y: datePos.y, content: new Date().toLocaleDateString() });

      const pdfBytes = await generateFinalPdf(previewStamps);
      if (pdfBytes) {
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
            const base64data = reader.result;
            const dummyFile: ManagedFile = {
                id: 'preview',
                name: 'Preview.pdf',
                type: 'application/pdf',
                size: blob.size,
                content: base64data,
                parentId: null
            };
            setPreviewFile(dummyFile);
        };
      }
    } catch (err) {
      console.error('Draft preview failed:', err);
      setError(err instanceof Error ? `Preview failed: ${err.message}` : 'Failed to generate PDF draft preview.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFinalize = () => {
    if (!isConfirmed) {
      setError('You must accept the document terms to proceed.');
      return;
    }
    setStep('pin');
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsProcessing(true);

    setTimeout(() => {
      if (pin === (user.pin || '0000')) {
        const finalize = async () => {
          try {
            // Auto-numbering logic
            const signedCount = files.filter(f => f.name.startsWith('SIGNED_')).length;
            const docNum = `AMP-SIG-${(signedCount + 1).toString().padStart(4, '0')}`;

            // Create new document with signature and attachment stamps
            const newStamps: any[] = [...(selectedFile!.stamps || [])];
            const identity = user.name;
            if (signature) newStamps.push({ id: `sig-${Date.now()}`, type: 'Signature', date: new Date().toISOString(), x: sigPos.x, y: sigPos.y, content: signature, userIdentity: identity });
            if (attachment) newStamps.push({ id: `attach-${Date.now()}`, type: 'Attachment', date: new Date().toISOString(), x: attachPos.x, y: attachPos.y, content: attachment, scale: attachScale, userIdentity: identity });
            if (includeAcknowledgement) newStamps.push({ id: `ack-${Date.now()}`, type: 'Acknowledgement', date: new Date().toISOString(), x: ackPos.x, y: ackPos.y, userIdentity: identity });
            if (includeJurat) newStamps.push({ id: `jurat-${Date.now()}`, type: 'Jurat', date: new Date().toISOString(), x: juratPos.x, y: juratPos.y, userIdentity: identity });
            if (includeSeal) newStamps.push({ id: `seal-${Date.now()}`, type: 'Seal', date: new Date().toISOString(), x: sealPos.x, y: sealPos.y, userIdentity: identity });
            if (includeNotarySignature) newStamps.push({ id: `notary-sig-${Date.now()}`, type: 'NotarySignature', date: new Date().toISOString(), x: notarySigPos.x, y: notarySigPos.y, content: signature, userIdentity: identity });
            if (includeElectronicNotarization) newStamps.push({ id: `elec-notary-${Date.now()}`, type: 'ElectronicNotarization', date: new Date().toISOString(), x: electronicNotarizationPos.x, y: electronicNotarizationPos.y, userIdentity: identity });
            if (includeDate) newStamps.push({ id: `date-${Date.now()}`, type: 'Date', date: new Date().toISOString(), x: datePos.x, y: datePos.y, content: new Date().toLocaleDateString(), userIdentity: identity });
            newStamps.push({ id: `accepted-${Date.now()}`, type: 'Accepted', date: new Date().toISOString(), x: 0, y: 0, userIdentity: identity });

            const pdfBytes = await generateFinalPdf(newStamps);
            if (pdfBytes) {
              const base64 = await new Promise<string>((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result as string);
                reader.readAsDataURL(new Blob([pdfBytes], { type: 'application/pdf' }));
              });

              const newFile: ManagedFile = {
                ...selectedFile!,
                id: `signed-${Date.now()}`,
                name: `SIGNED_${docNum}_${selectedFile!.name}${selectedFile!.name.toLowerCase().endsWith('.pdf') ? '' : '.pdf'}`,
                type: 'application/pdf',
                docNumber: docNum,
                content: base64,
                stamps: newStamps
              };
              
              onSave(newFile);
            }
            setIsProcessing(false);
          } catch (err) {
            console.error('Finalize failed:', err);
            setError('Failed to finalize document.');
            setIsProcessing(false);
          }
        };

        finalize();
      } else {
        setError('Invalid Security Identifier (PIN)');
        setPin('');
        setIsProcessing(false);
      }
    }, 800);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/90 flex items-center justify-center p-4 z-[6000] backdrop-blur-md">
      <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-2xl overflow-hidden border-t-[12px] border-indigo-600 flex flex-col max-h-[90vh]">
        <header className="p-8 border-b flex flex-col gap-6 bg-slate-50 flex-shrink-0">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter flex items-center gap-3">
                <Signature className="text-indigo-600" /> Sign Document
              </h2>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">AMPENN Secure Document Finalization</p>
            </div>
            <button onClick={onClose} className="text-slate-300 hover:text-rose-500 transition-colors">
              <X size={32} strokeWidth={1} />
            </button>
          </div>
          
          <div className="flex gap-4 border-b border-slate-200">
            <button 
              onClick={() => setActiveTab('sign')}
              className={`pb-3 text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'sign' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Sign / Edit
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              className={`pb-3 text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'history' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Version History
            </button>
          </div>
        </header>

        {showNotationAlert && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[7000] w-full max-w-md animate-in fade-in slide-in-from-top-4">
            <div className="bg-amber-50 border-2 border-amber-200 p-4 rounded-2xl shadow-2xl flex items-start gap-4 mx-4">
              <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center text-amber-600 flex-shrink-0">
                <AlertCircle size={24} />
              </div>
              <div className="flex-1">
                <h4 className="text-[10px] font-black text-amber-900 uppercase tracking-widest mb-1">** NOTATION: Backup Resource</h4>
                <p className="text-[9px] text-amber-800 font-medium leading-tight">
                  This system is an alternative/backup resource. Please ensure you have attempted site-directed notarization via Weverify.works or ampnotarynow.website first.
                </p>
                <button 
                  onClick={() => setShowNotationAlert(false)}
                  className="mt-2 text-[8px] font-black text-amber-600 uppercase tracking-widest hover:underline"
                >Dismiss Notification</button>
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {activeTab === 'history' && (
              <motion.div
                key="history"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                {!selectedFile ? (
                  <div className="space-y-6">
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                      <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-2">Select Document for History</h3>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed">Choose a document to view its modification log.</p>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      {files.map(file => (
                        <button
                          key={file.id}
                          onClick={() => setSelectedFile(file)}
                          className="flex items-center gap-4 p-5 bg-white border-2 border-slate-100 rounded-2xl hover:border-indigo-400 hover:shadow-xl transition-all text-left group"
                        >
                          <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                            <FileText size={24} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-black text-slate-800 uppercase text-xs truncate">{file.name}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                              {file.stamps?.length || 0} modifications
                            </p>
                          </div>
                        </button>
                      ))}
                      {files.length === 0 && (
                        <div className="text-center py-12 opacity-20 grayscale">
                          <FileText size={64} className="mx-auto mb-4" />
                          <p className="font-black uppercase tracking-widest text-xs">No documents found</p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <button 
                      onClick={() => setSelectedFile(null)}
                      className="text-xs font-black text-indigo-600 uppercase tracking-widest hover:underline"
                    >
                      &larr; Back to documents
                    </button>
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                      <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-2">{selectedFile.name}</h3>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed">Modification and Signature Log</p>
                    </div>
                    
                    <div className="space-y-4">
                      {selectedFile.stamps && selectedFile.stamps.length > 0 ? (
                        [...selectedFile.stamps].reverse().map(stamp => (
                          <div key={stamp.id} className="p-4 bg-white border border-slate-200 rounded-2xl flex items-start gap-4">
                            <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                              <Check size={20} />
                            </div>
                            <div>
                              <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-1">{stamp.type}</h4>
                              <p className="text-[10px] text-slate-500 font-medium">Recorded at: {new Date(stamp.date).toLocaleString()}</p>
                              {stamp.userIdentity && (
                                <p className="text-[10px] text-slate-500 font-medium uppercase mt-1">Identity: <span className="font-bold text-indigo-600">{stamp.userIdentity}</span></p>
                              )}
                              {stamp.type === 'Signature' && (
                                <p className="text-[10px] text-slate-500 font-medium mt-1 uppercase">User Authentication Verified</p>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-100 border-dashed">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">No modifications recorded</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'sign' && step === 'select' && (
              <motion.div
                key="select"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="bg-indigo-50 p-6 rounded-3xl border border-indigo-100">
                  <h3 className="text-sm font-black text-indigo-900 uppercase tracking-widest mb-2">Select Document</h3>
                  <p className="text-xs text-indigo-700 font-medium leading-relaxed">Choose a document from your repository to initiate the secure signing sequence.</p>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {files.filter(f => f.type === 'application/pdf' || f.type.startsWith('text/')).map(file => (
                    <button
                      key={file.id}
                      onClick={() => handleFileSelect(file)}
                      className="flex items-center gap-4 p-5 bg-white border-2 border-slate-100 rounded-2xl hover:border-indigo-400 hover:shadow-xl transition-all text-left group"
                    >
                      <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                        <FileText size={24} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-black text-slate-800 uppercase text-xs truncate">{file.name}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Modified: {new Date().toLocaleDateString()}</p>
                      </div>
                    </button>
                  ))}
                  {files.length === 0 && (
                    <div className="text-center py-12 opacity-20 grayscale">
                      <FileText size={64} className="mx-auto mb-4" />
                      <p className="font-black uppercase tracking-widest text-xs">No compatible documents found</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'sign' && step === 'edit' && (
              <motion.div
                key="edit"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <FileText className="text-slate-400" />
                  <span className="text-xs font-black text-slate-600 uppercase tracking-widest truncate">{selectedFile?.name}</span>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <label className="block text-[10px] font-black text-indigo-600 uppercase tracking-widest">1. Place Official E-Signature (Signature Pad Required)</label>
                    <div className="flex bg-slate-100 p-1 rounded-lg">
                      <button 
                        onClick={() => setSignatureType('draw')}
                        className={`px-3 py-1 text-[8px] font-black uppercase rounded-md transition-all ${signatureType === 'draw' ? 'bg-indigo-600 text-white shadow-sm font-extrabold' : 'text-slate-500'}`}
                      >🖊️ Draw (Signature Pad)</button>
                      <button 
                        onClick={() => setSignatureType('type')}
                        className={`px-3 py-1 text-[8px] font-black uppercase rounded-md transition-all ${signatureType === 'type' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}
                      >Type Name (Digital Pad Convert)</button>
                      <button 
                        onClick={() => setSignatureType('upload')}
                        className={`px-3 py-1 text-[8px] font-black uppercase rounded-md transition-all ${signatureType === 'upload' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}
                      >Upload Image</button>
                    </div>
                  </div>
                  
                  {signatureType === 'draw' ? (
                    <div className="border-2 border-indigo-200 rounded-3xl p-3 bg-slate-50 shadow-inner">
                      <p className="text-[9px] font-extrabold text-indigo-900 mb-1 flex items-center gap-1">
                        <span>🖊️</span> Draw actual handwritten signature on signature pad below:
                      </p>
                      <canvas
                        ref={canvasRef}
                        width={600}
                        height={150}
                        className="w-full h-32 bg-white border border-slate-200 rounded-2xl touch-none cursor-crosshair shadow-sm"
                      />
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-[9px] text-slate-500 font-medium">Touch / Stylus / Mouse Enabled</span>
                        <button onClick={handleClearSignature} className="text-[10px] font-black text-rose-600 uppercase tracking-widest hover:underline bg-rose-50 px-2 py-0.5 rounded">Clear Signature Pad</button>
                      </div>
                    </div>
                  ) : signatureType === 'type' ? (
                    <div className="border-2 border-slate-100 rounded-3xl p-6 bg-white shadow-inner">
                      <p className="text-[9px] text-amber-700 font-bold mb-2 bg-amber-50 p-2 rounded-lg border border-amber-200">
                        Notice: Printed typed signatures are automatically wrapped with an official Signature Pad E-Sign Verification Seal to comply with audit regulations.
                      </p>
                      <input 
                        type="text"
                        value={typedSignature}
                        onChange={(e) => setTypedSignature(e.target.value)}
                        placeholder="Type full legal name..."
                        className="w-full text-2xl font-serif italic border-b-2 border-slate-200 focus:border-indigo-500 outline-none pb-2 text-center"
                      />
                      <p className="text-[8px] text-slate-400 text-center mt-3 uppercase font-black tracking-widest">Digital Signature Pad Conversion</p>
                    </div>
                  ) : (
                    <div 
                      onClick={() => sigUploadRef.current?.click()}
                      className="border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center hover:border-indigo-400 hover:bg-indigo-50 transition-all cursor-pointer group bg-white"
                    >
                      <input type="file" ref={sigUploadRef} onChange={handleSignatureUpload} accept="image/*" className="hidden" />
                      {signature && signatureType === 'upload' ? (
                        <div className="relative inline-block">
                          <img src={signature} alt="Signature" className="h-24 w-auto rounded-xl shadow-lg" />
                          <button 
                            onClick={(e) => { e.stopPropagation(); setSignature(null); }}
                            className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 shadow-lg"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <ImageIcon className="mx-auto text-slate-300 group-hover:text-indigo-400 transition-colors" size={32} />
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Click to upload signature image</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <label className="block text-[10px] font-black text-indigo-600 uppercase tracking-widest">2. Attach Supporting Image (Optional)</label>
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center hover:border-indigo-400 hover:bg-indigo-50 transition-all cursor-pointer group"
                  >
                    <input type="file" ref={fileInputRef} onChange={handleAttachmentUpload} accept="image/*" className="hidden" />
                    {attachment ? (
                      <div className="relative inline-block">
                        <img src={attachment} alt="Attachment" className="h-24 w-auto rounded-xl shadow-lg" />
                        <button 
                          onClick={(e) => { e.stopPropagation(); setAttachment(null); }}
                          className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 shadow-lg"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <ImageIcon className="mx-auto text-slate-300 group-hover:text-indigo-400 transition-colors" size={32} />
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Click to upload image attachment</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="block text-[10px] font-black text-indigo-600 uppercase tracking-widest">3. Notary Provisions & Seals</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => setIncludeAcknowledgement(!includeAcknowledgement)}
                      className={`p-4 rounded-2xl border-2 flex flex-col gap-2 transition-all ${includeAcknowledgement ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-600 hover:border-indigo-200'}`}
                    >
                      <span className="text-lg">📜</span>
                      <span className="text-[9px] font-black uppercase tracking-widest">Acknowledgement</span>
                    </button>
                    <button 
                      onClick={() => setIncludeJurat(!includeJurat)}
                      className={`p-4 rounded-2xl border-2 flex flex-col gap-2 transition-all ${includeJurat ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-600 hover:border-indigo-200'}`}
                    >
                      <span className="text-lg">⚖️</span>
                      <span className="text-[9px] font-black uppercase tracking-widest">Jurat</span>
                    </button>
                    <button 
                      onClick={() => {
                        const newVal = !includeSeal;
                        setIncludeSeal(newVal);
                        if (newVal) setIncludeNotarySignature(true);
                      }}
                      className={`p-4 rounded-2xl border-2 flex flex-col gap-2 transition-all ${includeSeal ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-600 hover:border-indigo-200'}`}
                    >
                      <span className="text-lg">🛡️</span>
                      <span className="text-[9px] font-black uppercase tracking-widest">Notary Seal Box</span>
                    </button>
                    <button 
                      onClick={() => setIncludeNotarySignature(!includeNotarySignature)}
                      className={`p-4 rounded-2xl border-2 flex flex-col gap-2 transition-all ${includeNotarySignature ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-600 hover:border-indigo-200'}`}
                    >
                      <span className="text-lg">✍️</span>
                      <span className="text-[9px] font-black uppercase tracking-widest">Notary Signature</span>
                    </button>
                    <button 
                      onClick={() => setIncludeElectronicNotarization(!includeElectronicNotarization)}
                      className={`p-4 rounded-2xl border-2 flex flex-col gap-2 transition-all ${includeElectronicNotarization ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-600 hover:border-indigo-200'}`}
                    >
                      <span className="text-lg">🛡️✨</span>
                      <span className="text-[9px] font-black uppercase tracking-widest">Electronic Notarization</span>
                    </button>
                    <button 
                      onClick={() => setIncludeDate(!includeDate)}
                      className={`p-4 rounded-2xl border-2 flex flex-col gap-2 transition-all ${includeDate ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-600 hover:border-indigo-200'}`}
                    >
                      <span className="text-lg">📅</span>
                      <span className="text-[9px] font-black uppercase tracking-widest">Insert Date</span>
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleProceedToLayout}
                  className="w-full py-5 bg-indigo-600 text-white font-black rounded-2xl uppercase tracking-widest text-xs shadow-2xl shadow-indigo-900/20 hover:bg-indigo-700 active:scale-95 transition-all"
                >
                  Proceed to Layout
                </button>
              </motion.div>
            )}

            {activeTab === 'sign' && step === 'layout' && (
              <motion.div
                key="layout"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100">
                  <h3 className="text-[10px] font-black text-indigo-900 uppercase tracking-widest mb-1">Position Elements</h3>
                  {attachment && (
                    <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-[10px] font-black text-indigo-900 uppercase tracking-widest">Attachment Scaling</p>
                        <span className="text-[10px] font-mono text-indigo-600">{Math.round(attachScale * 100)}%</span>
                      </div>
                      <input 
                        type="range" 
                        min="0.2" 
                        max="3.0" 
                        step="0.1" 
                        value={attachScale}
                        onChange={(e) => setAttachScale(parseFloat(e.target.value))}
                        className="w-full h-1 bg-indigo-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                      />
                    </div>
                  )}

                  <p className="text-[9px] text-indigo-700 font-medium">Drag the signature and attachment to their desired locations on the document draft.</p>
                </div>

                <div 
                  ref={layoutContainerRef}
                  className="relative w-full bg-white rounded-3xl overflow-hidden border-4 border-white shadow-2xl mx-auto"
                  style={{ aspectRatio: docAspectRatio, maxWidth: '100%' }}
                >
                  {/* Document Background */}
                  {isPreviewLoading ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50">
                      <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rendering Draft View...</p>
                    </div>
                  ) : previewUrl ? (
                    <img src={previewUrl} alt="Preview" className="absolute inset-0 w-full h-full object-contain select-none pointer-events-none" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-slate-400 opacity-20 select-none pointer-events-none">
                      <div className="text-center">
                        <FileText size={120} className="mx-auto mb-4" />
                        <p className="font-black uppercase tracking-[0.5em] text-xl">{selectedFile?.name}</p>
                      </div>
                    </div>
                  )}

                  {/* Draggable Signature */}
                  {signature && (
                    <motion.div
                      drag
                      dragConstraints={layoutContainerRef}
                      dragMomentum={false}
                      onDragEnd={(e) => {
                        const element = (e.target as HTMLElement).closest('.draggable-stamp') as HTMLElement;
                        const rect = element?.getBoundingClientRect();
                        const containerRect = layoutContainerRef.current?.getBoundingClientRect();
                        if (rect && containerRect) {
                          setSigPos({ 
                            x: (rect.left - containerRect.left) / containerRect.width, 
                            y: (rect.top - containerRect.top) / containerRect.height 
                          });
                        }
                      }}
                      className="absolute z-10 cursor-move draggable-stamp w-[20%]"
                      style={{ left: '10%', top: '10%' }}
                    >
                      <img src={signature} alt="Sig" className="w-full h-auto pointer-events-none" />
                      <div className="absolute -top-6 left-0 bg-indigo-600 text-white text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest preview-label">Signature</div>
                    </motion.div>
                  )}

                  {/* Draggable Attachment */}
                  {attachment && (
                    <motion.div
                      drag
                      dragConstraints={layoutContainerRef}
                      dragMomentum={false}
                      onDragEnd={(e) => {
                        const element = (e.target as HTMLElement).closest('.draggable-stamp') as HTMLElement;
                        const rect = element?.getBoundingClientRect();
                        const containerRect = layoutContainerRef.current?.getBoundingClientRect();
                        if (rect && containerRect) {
                          setAttachPos({ 
                            x: (rect.left - containerRect.left) / containerRect.width, 
                            y: (rect.top - containerRect.top) / containerRect.height 
                          });
                        }
                      }}
                      className="absolute z-10 cursor-move draggable-stamp w-[30%]"
                      style={{ 
                        left: '40%', 
                        top: '40%',
                        scale: attachScale
                      }}
                    >
                      <img src={attachment} alt="Attach" className="w-full h-auto pointer-events-none rounded shadow-lg" />
                      <div className="absolute -top-6 left-0 bg-teal-600 text-white text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest preview-label">Attachment</div>
                    </motion.div>
                  )}

                  {/* Draggable Acknowledgement */}
                  {includeAcknowledgement && (
                    <motion.div
                      drag
                      dragConstraints={layoutContainerRef}
                      dragMomentum={false}
                      onDragEnd={(e) => {
                        const element = (e.target as HTMLElement).closest('.draggable-stamp') as HTMLElement;
                        const rect = element?.getBoundingClientRect();
                        const containerRect = layoutContainerRef.current?.getBoundingClientRect();
                        if (rect && containerRect) {
                          setAckPos({ 
                            x: (rect.left - containerRect.left) / containerRect.width, 
                            y: (rect.top - containerRect.top) / containerRect.height 
                          });
                        }
                      }}
                      className="absolute z-10 cursor-move draggable-stamp bg-white p-4 border border-slate-300 shadow-xl w-[50%]"
                      style={{ left: '10%', top: '60%' }}
                    >
                      <p className="text-[6px] leading-tight text-slate-800 font-serif">
                        State of California, County of __________. On this ___ day of __________, 20___, before me, __________, Notary Public, personally appeared __________, who proved to me on the basis of satisfactory evidence to be the person(s) whose name(s) is/are subscribed to the within instrument and acknowledged to me that he/she/they executed the same in his/her/their authorized capacity(ies), and that by his/her/their signature(s) on the instrument the person(s), or the entity upon behalf of which the person(s) acted, executed the instrument. I certify under PENALTY OF PERJURY under the laws of the State of California that the foregoing paragraph is true and correct. WITNESS my hand and official seal.
                      </p>
                      <div className="absolute -top-6 left-0 bg-amber-600 text-white text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest preview-label">Acknowledgement</div>
                    </motion.div>
                  )}

                  {/* Draggable Jurat */}
                  {includeJurat && (
                    <motion.div
                      drag
                      dragConstraints={layoutContainerRef}
                      dragMomentum={false}
                      onDragEnd={(e) => {
                        const element = (e.target as HTMLElement).closest('.draggable-stamp') as HTMLElement;
                        const rect = element?.getBoundingClientRect();
                        const containerRect = layoutContainerRef.current?.getBoundingClientRect();
                        if (rect && containerRect) {
                          setJuratPos({ 
                            x: (rect.left - containerRect.left) / containerRect.width, 
                            y: (rect.top - containerRect.top) / containerRect.height 
                          });
                        }
                      }}
                      className="absolute z-10 cursor-move draggable-stamp bg-white p-4 border border-slate-300 shadow-xl w-[50%]"
                      style={{ left: '10%', top: '75%' }}
                    >
                      <p className="text-[6px] leading-tight text-slate-800 font-serif">
                        State of California, County of __________. Subscribed and sworn to (or affirmed) before me on this ___ day of __________, 20___, by __________, proved to me on the basis of satisfactory evidence to be the person(s) who appeared before me.
                      </p>
                      <div className="absolute -top-6 left-0 bg-orange-600 text-white text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest preview-label">Jurat</div>
                    </motion.div>
                  )}

                  {/* Draggable Seal Box */}
                  {includeSeal && (
                    <motion.div
                      drag
                      dragConstraints={layoutContainerRef}
                      dragMomentum={false}
                      onDragEnd={(e) => {
                        const element = (e.target as HTMLElement).closest('.draggable-stamp') as HTMLElement;
                        const rect = element?.getBoundingClientRect();
                        const containerRect = layoutContainerRef.current?.getBoundingClientRect();
                        if (rect && containerRect) {
                          setSealPos({ 
                            x: (rect.left - containerRect.left) / containerRect.width, 
                            y: (rect.top - containerRect.top) / containerRect.height 
                          });
                        }
                      }}
                      className="absolute z-10 cursor-move draggable-stamp border-2 border-dashed border-slate-400 w-[15%] aspect-square flex items-center justify-center bg-white/50"
                      style={{ left: '70%', top: '70%' }}
                    >
                      <p className="text-[8px] font-black text-slate-400 text-center uppercase tracking-tighter">Notary Seal<br/>Here</p>
                      <div className="absolute -top-6 left-0 bg-slate-800 text-white text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest preview-label">Seal Box</div>
                    </motion.div>
                  )}

                  {/* Draggable Notary Signature */}
                  {includeNotarySignature && (
                    <motion.div
                      drag
                      dragConstraints={layoutContainerRef}
                      dragMomentum={false}
                      onDragEnd={(e) => {
                        const element = (e.target as HTMLElement).closest('.draggable-stamp') as HTMLElement;
                        const rect = element?.getBoundingClientRect();
                        const containerRect = layoutContainerRef.current?.getBoundingClientRect();
                        if (rect && containerRect) {
                          setNotarySigPos({ 
                            x: (rect.left - containerRect.left) / containerRect.width, 
                            y: (rect.top - containerRect.top) / containerRect.height 
                          });
                        }
                      }}
                      className="absolute z-10 cursor-move draggable-stamp border-b-2 border-slate-400 w-[30%] pb-1 bg-white/30 backdrop-blur-[1px]"
                      style={{ left: '10%', top: '85%' }}
                    >
                      <div className="h-8 flex items-end justify-center">
                        {signature ? (
                          <img src={signature} alt="Notary Sig" className="h-full w-auto object-contain pointer-events-none" />
                        ) : (
                          <span className="text-[8px] text-slate-300 italic">Sign Here</span>
                        )}
                      </div>
                      <div className="text-[5px] font-black uppercase tracking-widest text-slate-400 mt-1 text-center">Notary Public Signature</div>
                      <div className="absolute -top-6 left-0 bg-indigo-600 text-white text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest preview-label">Notary Signature</div>
                    </motion.div>
                  )}

                  {/* Draggable Electronic Notarization */}
                  {includeElectronicNotarization && (
                    <motion.div
                      drag
                      dragConstraints={layoutContainerRef}
                      dragMomentum={false}
                      onDragEnd={(e) => {
                        const element = (e.target as HTMLElement).closest('.draggable-stamp') as HTMLElement;
                        const rect = element?.getBoundingClientRect();
                        const containerRect = layoutContainerRef.current?.getBoundingClientRect();
                        if (rect && containerRect) {
                          setElectronicNotarizationPos({ 
                            x: (rect.left - containerRect.left) / containerRect.width, 
                            y: (rect.top - containerRect.top) / containerRect.height 
                          });
                        }
                      }}
                      className="absolute z-10 cursor-move draggable-stamp bg-indigo-50 p-2 border border-indigo-200 shadow-md rounded-lg w-[50%]"
                      style={{ left: '10%', top: '90%' }}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-2 h-2 bg-indigo-600 rounded-full animate-pulse"></div>
                        <span className="text-[7px] font-black uppercase tracking-widest">Electronic Notarization Record</span>
                      </div>
                      <p className="text-[6px] leading-tight font-medium italic text-indigo-900">
                        This document was electronically notarized using the AMPENN Secure Administrative Shield.
                      </p>
                      <div className="mt-2 pt-2 border-t border-indigo-100">
                        <p className="text-[5px] leading-tight text-indigo-800 font-bold">
                          ** NOTATION: Although all security requirements for the implementation and use of this system are met; its use is limited as an alternative/backup resource after attempting the (site-directed) notarization routine with Proof network (#1 Rated Online Notary Service). Our platform’s notaries deliver exceptional service every day.
                        </p>
                        <div className="flex justify-between items-center mt-2 pt-1 border-t border-indigo-50">
                          <img src="/ampcgfoundationlogo.png" alt="AMPCG" className="h-3 w-auto grayscale opacity-40" />
                          <span className="text-[4px] text-indigo-300 font-black uppercase">Partnership</span>
                          <img src="/eho-logo.svg" alt="Equal Housing Opportunity" className="h-3 w-auto grayscale opacity-40" />
                        </div>
                      </div>
                      <div className="absolute -top-6 left-0 bg-indigo-800 text-white text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest preview-label">Electronic Record</div>
                    </motion.div>
                  )}

                  {/* Draggable Date */}
                  {includeDate && (
                    <motion.div
                      drag
                      dragConstraints={layoutContainerRef}
                      onDragEnd={(_, info) => {
                        const rect = layoutContainerRef.current?.getBoundingClientRect();
                        if (rect) {
                          setDatePos({ 
                            x: (info.point.x - rect.left) / rect.width, 
                            y: (info.point.y - rect.top) / rect.height 
                          });
                        }
                      }}
                      className="absolute z-10 cursor-move bg-white px-3 py-1 border border-slate-200 shadow-sm"
                      style={{ left: '70%', top: '10%' }}
                    >
                      <p className="text-[10px] font-bold text-slate-800">{new Date().toLocaleDateString()}</p>
                      <div className="absolute -top-6 left-0 bg-emerald-600 text-white text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest preview-label">Date</div>
                    </motion.div>
                  )}
                </div>

                <div className="flex flex-col gap-3">
                  <button 
                    onClick={handlePreviewDraft}
                    disabled={isProcessing}
                    className="w-full py-4 bg-slate-800 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-2 hover:bg-slate-900 transition-all disabled:opacity-50"
                  >
                    <FileText size={14} /> {isProcessing ? 'Generating Preview...' : 'Preview PDF Draft'}
                  </button>
                  <div className="flex gap-4">
                    <button onClick={() => setStep('edit')} className="flex-1 py-5 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-200 transition-all">Back</button>
                    <button onClick={handleProceedToConfirm} className="flex-1 py-5 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-2xl shadow-indigo-900/20 hover:bg-indigo-700 active:scale-95 transition-all">Confirm Layout</button>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'sign' && step === 'confirm' && (
              <motion.div
                key="confirm"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="space-y-8 text-center"
              >
                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Check size={40} />
                </div>
                <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Document Review</h3>
                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 text-left space-y-4">
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    By proceeding, you acknowledge that you have reviewed the document <span className="font-black text-slate-900">"{selectedFile?.name}"</span> and authorize the placement of your digital signature and any attached media. This action will generate a finalized record and dispatch a copy to the AMPENN archive.
                  </p>
                  <div className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-slate-200">
                    <input 
                      type="checkbox" 
                      id="confirm-check" 
                      checked={isConfirmed}
                      onChange={(e) => setIsConfirmed(e.target.checked)}
                      className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" 
                    />
                    <label htmlFor="confirm-check" className="text-[10px] font-black text-slate-500 uppercase tracking-widest cursor-pointer">I accept the document terms and conditions</label>
                  </div>
                </div>

                {error && <p className="text-rose-500 text-[10px] font-black uppercase tracking-widest animate-pulse">{error}</p>}

                <div className="flex gap-4">
                  <button onClick={() => setStep('edit')} className="flex-1 py-5 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-200 transition-all">Back</button>
                  <button onClick={handleFinalize} className="flex-1 py-5 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-2xl shadow-indigo-900/20 hover:bg-indigo-700 active:scale-95 transition-all">Finalize Document</button>
                </div>
              </motion.div>
            )}

            {activeTab === 'sign' && step === 'pin' && (
              <motion.div
                key="pin"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8 text-center"
              >
                <div className="w-20 h-20 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Lock size={40} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Security Verification</h3>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-2">Enter your Personal Identification Number to authorize dispatch</p>
                </div>

                <form onSubmit={handlePinSubmit} className="space-y-6">
                  <input
                    type="password"
                    pattern="\d*"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    className="w-full p-6 border-2 border-slate-100 rounded-3xl text-center text-5xl tracking-[0.5em] font-mono bg-slate-50 focus:border-indigo-600 focus:ring-0 outline-none transition-all shadow-inner"
                    autoFocus
                    placeholder="••••"
                    disabled={isProcessing}
                  />
                  
                  {error && (
                    <div className="p-3 bg-rose-50 rounded-xl border border-rose-100 flex items-center gap-2 justify-center">
                      <AlertCircle size={14} className="text-rose-500" />
                      <p className="text-rose-600 text-[10px] font-black uppercase tracking-widest">{error}</p>
                    </div>
                  )}

                  <div className="flex gap-4">
                    <button type="button" onClick={() => setStep('confirm')} className="flex-1 py-5 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-200 transition-all">Abort</button>
                    <button 
                      type="submit" 
                      disabled={isProcessing || pin.length < 4}
                      className="flex-1 py-5 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-2xl shadow-indigo-900/30 hover:bg-indigo-700 active:scale-95 transition-all disabled:opacity-50"
                    >
                      {isProcessing ? 'Processing...' : <span className="flex items-center justify-center gap-2"><Send size={14} /> Authorize & Save</span>}
                    </button>
                  </div>
                </form>

                <div className="pt-6 border-t border-slate-100">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Auto BCC: helpdesk@myampcg.online</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <footer className="p-6 bg-slate-50 border-t flex justify-center opacity-30">
          <video 
            src="https://www.ampcgfoundation.org/img/acgaanimation.mp4" 
            autoPlay 
            loop 
            muted 
            playsInline
            className="h-6 grayscale rounded" 
          />
        </footer>
      </div>
    </div>
  );
};

export default SignDocumentModal;
