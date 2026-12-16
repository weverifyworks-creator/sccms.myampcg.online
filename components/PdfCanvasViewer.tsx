import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { ZoomIn, ZoomOut, RotateCcw, RefreshCw, AlertCircle } from 'lucide-react';

let workerConfigured = false;
export function ensurePdfJsWorker() {
  if (!workerConfigured) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
    workerConfigured = true;
  }
  return pdfjsLib;
}

export async function resolveSourceToUint8Array(src: string | Uint8Array): Promise<Uint8Array> {
  if (src instanceof Uint8Array) {
    return src;
  }
  const trimmed = (src || '').trim();
  if (!trimmed || trimmed === '__IDB__') {
    throw new Error(
      trimmed === '__IDB__'
        ? 'PDF binary data is still loading from local storage. Please reopen the document.'
        : 'No PDF source data provided.'
    );
  }
  if (trimmed.startsWith('data:')) {
    const b64Idx = trimmed.indexOf('base64,');
    if (b64Idx !== -1) {
      const b64 = trimmed.substring(b64Idx + 7).replace(/\s/g, '');
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      return bytes;
    }
    const commaIdx = trimmed.indexOf(',');
    if (commaIdx !== -1) {
      const text = decodeURIComponent(trimmed.substring(commaIdx + 1));
      return new TextEncoder().encode(text);
    }
  }
  if (
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/')
  ) {
    try {
      const res = await fetch(trimmed);
      if (!res.ok) {
        throw new Error(`Unable to load PDF (${res.status}).`);
      }
      const buf = await res.arrayBuffer();
      return new Uint8Array(buf);
    } catch (fetchErr: any) {
      if (trimmed.startsWith('blob:')) {
        throw new Error(
          'This temporary PDF preview link expired or was closed. Please regenerate or reopen the document.'
        );
      }
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        throw new Error(
          'Unable to load external PDF inline due to network or cross-origin restrictions. Use Download or Open Tab instead.'
        );
      }
      throw new Error(fetchErr?.message || 'Unable to fetch PDF document.');
    }
  }

  // Fallback: plain base64 string
  const cleanB64 = trimmed.replace(/\s/g, '');
  const bin = atob(cleanB64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

interface PdfCanvasViewerProps {
  src: string | Uint8Array | null;
  title?: string;
  className?: string;
  compactToolbar?: boolean;
}

const PdfCanvasViewer: React.FC<PdfCanvasViewerProps> = ({
  src,
  title = 'PDF Document',
  className = 'w-full h-full',
  compactToolbar = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [zoomMultiplier, setZoomMultiplier] = useState<number>(1.0);
  const [containerWidth, setContainerWidth] = useState<number>(760);
  const [loading, setLoading] = useState<boolean>(true);
  const [rendering, setRendering] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.max(320, el.clientWidth - 40);
      setContainerWidth(next);
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let activeTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let loadedDoc: pdfjsLib.PDFDocumentProxy | null = null;

    const safeDestroy = (target: any) => {
      if (!target) return;
      try {
        if (typeof target.destroy === 'function') {
          const res = target.destroy();
          if (res && typeof res.catch === 'function') {
            res.catch(() => {});
          }
        } else if (typeof target.cleanup === 'function') {
          const res = target.cleanup();
          if (res && typeof res.catch === 'function') {
            res.catch(() => {});
          }
        }
      } catch {
        // Ignore cleanup errors during unmount/source change
      }
    };

    const loadDoc = async () => {
      if (!src) {
        setPdfDoc(null);
        setNumPages(0);
        setLoading(false);
        setError('No document selected.');
        return;
      }

      setLoading(true);
      setError(null);
      setPdfDoc(null);
      setNumPages(0);

      try {
        const lib = ensurePdfJsWorker();
        const bytes = await resolveSourceToUint8Array(src);
        if (cancelled) return;

        activeTask = lib.getDocument({ data: bytes });
        const doc = await activeTask.promise;
        if (cancelled) {
          safeDestroy(doc);
          return;
        }
        loadedDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
      } catch (err: any) {
        if (!cancelled) {
          console.warn('PdfCanvasViewer load warning:', err);
          setError(err?.message || 'Unable to render PDF document.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDoc();

    return () => {
      cancelled = true;
      safeDestroy(activeTask);
      safeDestroy(loadedDoc);
    };
  }, [src]);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host || !pdfDoc || numPages === 0) return;

    let cancelled = false;
    const renderTasks: pdfjsLib.RenderTask[] = [];

    const renderAllPages = async () => {
      setRendering(true);
      host.innerHTML = '';

      try {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        for (let pageIndex = 1; pageIndex <= numPages; pageIndex++) {
          if (cancelled) return;
          const page = await pdfDoc.getPage(pageIndex);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1.0 });
          const fitScale = Math.max(0.5, Math.min(2.2, containerWidth / baseViewport.width));
          const finalScale = fitScale * zoomMultiplier;
          const viewport = page.getViewport({ scale: finalScale });

          const pageWrapper = document.createElement('div');
          pageWrapper.className = 'flex flex-col items-center gap-1.5 w-full';

          const canvas = document.createElement('canvas');
          canvas.className = 'bg-white shadow-md rounded border border-slate-300 block';
          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;

          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          if (dpr !== 1) {
            ctx.scale(dpr, dpr);
          }

          pageWrapper.appendChild(canvas);

          if (numPages > 1) {
            const label = document.createElement('div');
            label.className = 'text-[11px] font-mono text-slate-500';
            label.textContent = `Page ${pageIndex} of ${numPages}`;
            pageWrapper.appendChild(label);
          }

          host.appendChild(pageWrapper);

          const task = page.render({ canvasContext: ctx, viewport, canvas });
          renderTasks.push(task);
          await task.promise;
        }
      } catch (err: any) {
        if (!cancelled && err?.name !== 'RenderingCancelledException') {
          console.error('PdfCanvasViewer render error:', err);
          setError(err?.message || 'Error rendering PDF pages.');
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    };

    renderAllPages();

    return () => {
      cancelled = true;
      renderTasks.forEach((t) => {
        try {
          t.cancel();
        } catch {
          // ignore
        }
      });
    };
  }, [pdfDoc, numPages, containerWidth, zoomMultiplier]);

  return (
    <div className={`flex flex-col bg-slate-200 overflow-hidden ${className}`} aria-label={title}>
      <div
        className={`flex items-center justify-between gap-2 px-3 ${
          compactToolbar ? 'py-1.5' : 'py-2'
        } bg-slate-800 text-slate-100 border-b border-slate-700 shrink-0 text-xs`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold truncate">{title}</span>
          {numPages > 0 && (
            <span className="px-2 py-0.5 rounded bg-slate-700 text-slate-200 font-mono text-[11px] shrink-0 tabular-nums">
              {numPages} {numPages === 1 ? 'Page' : 'Pages'}
            </span>
          )}
          {rendering && !loading && (
            <span className="text-[11px] text-blue-300 font-mono shrink-0">Rendering...</span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setZoomMultiplier((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
            className="p-1 rounded hover:bg-slate-700 text-slate-200"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] px-1.5 tabular-nums">
            {Math.round(zoomMultiplier * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoomMultiplier((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
            className="p-1 rounded hover:bg-slate-700 text-slate-200"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoomMultiplier(1.0)}
            className="p-1 rounded hover:bg-slate-700 text-slate-200 ml-1"
            title="Reset Fit Width"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div ref={containerRef} className="flex-1 overflow-auto p-4 flex flex-col items-center">
        {loading ? (
          <div className="my-auto flex flex-col items-center gap-2 text-slate-600 p-6">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
            <span className="text-xs font-semibold">Loading PDF Document...</span>
          </div>
        ) : error ? (
          <div className="my-auto max-w-md bg-white border border-rose-200 rounded-xl p-5 text-center space-y-2 shadow-sm">
            <AlertCircle className="w-7 h-7 text-rose-600 mx-auto" />
            <p className="text-sm font-bold text-slate-900">Unable to display PDF inline</p>
            <p className="text-xs text-slate-600">{error}</p>
          </div>
        ) : (
          <div ref={canvasHostRef} className="flex flex-col items-center gap-4 w-full" />
        )}
      </div>
    </div>
  );
};

export default PdfCanvasViewer;
