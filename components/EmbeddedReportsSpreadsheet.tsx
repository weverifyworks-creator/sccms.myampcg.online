import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from '../types';
import {
  COMPLIANCE_REVIEW_SPREADSHEET_EMBED_URL,
  COMPLIANCE_REVIEW_SPREADSHEET_URL,
  MissingAttachmentNotice,
  PORTAL_DATASET_META,
  PortalDatasetKey,
  exportAllPortalDataToSheet,
  exportPortalWorkbookToXlsx,
  fetchLiveComplianceReviewWorksheet,
  findMissingPacketAttachments,
  getComplianceRowAttachments,
  importAllPortalDataFromGoogleSheet,
  importAllPortalDataFromWorkbook,
  mergeComplianceQueueRows,
  parseSpreadsheetHyperlink,
  serializePortalDatasetToRows,
} from '../services/sheetsService';
import {
  BADGE_TONE_CLASSES,
  CELL_TONE_CLASSES,
  DOT_TONE_CLASSES,
  ROW_TONE_CLASSES,
  TrafficTone,
  classifyCellTone,
  classifyRowTone,
} from '../utils/statusColors';
import { AlertCircle, Bell, Download, ExternalLink, Eye, FileSpreadsheet, FileText, Paperclip, RefreshCw, Search, Table2, Upload } from 'lucide-react';
import WorksheetCategorySelect from './WorksheetCategorySelect';
import ReportErrorsTabPanel from './ReportErrorsTabPanel';

interface EmbeddedReportsSpreadsheetProps {
  state: AppState;
  onOpenFile?: (fileId: string) => void;
  onViewTicByRef?: (refId: string) => void;
  onUpdateComplianceStatus?: (refId: string, newStatus: string) => void;
  onImportPortalData?: (
    patch: Partial<AppState>,
    meta: { summaryText: string; missingAttachmentItems: MissingAttachmentNotice[] }
  ) => void;
  onNotify?: (message: string, type: 'success' | 'info' | 'warning') => void;
  initialDataset?: PortalDatasetKey;
  initialView?: 'portal' | 'googleSheet' | 'errors';
  compact?: boolean;
}

const COMPLIANCE_STATUS_OPTIONS = [
  'Pending Review',
  'Approved',
  'Awaiting Corrections',
  'Denied',
];

const EmbeddedReportsSpreadsheet: React.FC<EmbeddedReportsSpreadsheetProps> = ({
  state,
  onOpenFile,
  onViewTicByRef,
  onUpdateComplianceStatus,
  onImportPortalData,
  onNotify,
  initialDataset = 'ampSccmsQueue',
  initialView = 'portal',
  compact = false,
}) => {
  const [activeDataset, setActiveDataset] = useState<PortalDatasetKey>(initialDataset);
  const [searchQuery, setSearchQuery] = useState('');
  const [toneFilter, setToneFilter] = useState<'all' | Exclude<TrafficTone, 'neutral'>>('all');
  const [complianceViewMode, setComplianceViewMode] = useState<'portal' | 'googleSheet' | 'errors'>(initialView);
  const [liveGoogleRows, setLiveGoogleRows] = useState<string[][] | null>(null);
  const [writeSyncConfigured, setWriteSyncConfigured] = useState(false);
  const [isSyncingLiveSheet, setIsSyncingLiveSheet] = useState(false);
  const [isTransferringData, setIsTransferringData] = useState(false);
  const [transferNotice, setTransferNotice] = useState<{ type: 'success' | 'warning'; text: string } | null>(null);
  const importFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setComplianceViewMode(initialView);
  }, [initialView]);

  const missingAttachmentItems = useMemo(
    () => findMissingPacketAttachments(state),
    [state]
  );

  const errorNotificationCount =
    missingAttachmentItems.length > 0
      ? missingAttachmentItems.length
      : transferNotice?.type === 'warning'
      ? 1
      : 0;

  const handleExportAllToSheets = async () => {
    setIsTransferringData(true);
    try {
      const result = await exportAllPortalDataToSheet(state);
      setTransferNotice({
        type: result.missingAttachmentCount > 0 ? 'warning' : 'success',
        text: result.message,
      });
      onNotify?.(result.message, result.missingAttachmentCount > 0 ? 'warning' : 'success');
    } finally {
      setIsTransferringData(false);
    }
  };

  const handleImportFromGoogleSheet = async () => {
    setIsTransferringData(true);
    try {
      const result = await importAllPortalDataFromGoogleSheet(state);
      if (Object.keys(result.patch).length > 0 && onImportPortalData) {
        onImportPortalData(result.patch, {
          summaryText: result.summaryText,
          missingAttachmentItems: result.missingAttachmentItems,
        });
      }
      const hasAlert = result.missingAttachmentItems.length > 0 || result.importedSheets.length === 0;
      setTransferNotice({
        type: hasAlert ? 'warning' : 'success',
        text: result.summaryText,
      });
      onNotify?.(result.summaryText, hasAlert ? 'warning' : 'success');
    } finally {
      setIsTransferringData(false);
    }
  };

  const handleImportWorkbookFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsTransferringData(true);
    try {
      const result = await importAllPortalDataFromWorkbook(file, state);
      if (Object.keys(result.patch).length > 0 && onImportPortalData) {
        onImportPortalData(result.patch, {
          summaryText: result.summaryText,
          missingAttachmentItems: result.missingAttachmentItems,
        });
      }
      const hasAlert = result.missingAttachmentItems.length > 0;
      setTransferNotice({
        type: hasAlert ? 'warning' : 'success',
        text: result.summaryText,
      });
      onNotify?.(result.summaryText, hasAlert ? 'warning' : 'success');
    } catch {
      const msg = 'Unable to parse spreadsheet file. Please upload a valid .xlsx or .csv file.';
      setTransferNotice({ type: 'warning', text: msg });
      onNotify?.(msg, 'warning');
    } finally {
      if (importFileInputRef.current) importFileInputRef.current.value = '';
      setIsTransferringData(false);
    }
  };

  const syncLiveComplianceSheet = useCallback(async () => {
    setIsSyncingLiveSheet(true);
    try {
      const res = await fetchLiveComplianceReviewWorksheet(state);
      setWriteSyncConfigured(Boolean(res.writeAccessConfigured));
      if (res.source === 'google-sheet' && res.rows.length > 0) {
        setLiveGoogleRows(res.rows);
      } else {
        setLiveGoogleRows(null);
      }
    } finally {
      setIsSyncingLiveSheet(false);
    }
  }, [state]);

  useEffect(() => {
    if (activeDataset === 'ampSccmsQueue') {
      syncLiveComplianceSheet();
    }
  }, [activeDataset, syncLiveComplianceSheet]);

  const activeMeta = useMemo(
    () =>
      PORTAL_DATASET_META.find((d) => d.key === activeDataset) ||
      PORTAL_DATASET_META[0],
    [activeDataset]
  );

  const rawRows = useMemo(() => {
    const portalRows = serializePortalDatasetToRows(activeDataset, state);
    if (activeDataset === 'ampSccmsQueue' && liveGoogleRows && liveGoogleRows.length > 0) {
      return mergeComplianceQueueRows(portalRows, liveGoogleRows);
    }
    return portalRows;
  }, [activeDataset, liveGoogleRows, state]);

  const headers = useMemo(() => rawRows[0] || [], [rawRows]);

  const parsedRows = useMemo(() => {
    const fileIdColIdx = headers.findIndex((h) => {
      const l = h.toLowerCase();
      return (
        l.includes('file id') ||
        l.includes('packet id') ||
        l.includes('attachment id')
      );
    });
    const linkColIdx = headers.findIndex((h) => {
      const l = h.toLowerCase();
      return (
        l.includes('packet pdf link') ||
        l.includes('combined packet filename') ||
        l === 'filename'
      );
    });
    const refColIdx = headers.findIndex((h) => {
      const l = h.toLowerCase();
      return l.includes('file #') || l.includes('document id') || l.includes('client id code');
    });
    const supportsProfileAttachments =
      activeDataset === 'ampSccmsQueue' ||
      activeDataset === 'applicationOverview' ||
      activeDataset === 'clientProfiles';

    return rawRows.slice(1).map((cells, idx) => {
      const firstCell = (cells[0] || '').trim();
      const isPlaceholderRow =
        firstCell === 'No pending or review items' ||
        firstCell === 'No time clock entries recorded' ||
        firstCell === 'No records with packet attachments';
      const normalizedCellsForTone = cells.map((c) => parseSpreadsheetHyperlink(c).displayText || c);
      const rowTone = isPlaceholderRow ? 'neutral' : classifyRowTone(normalizedCellsForTone, headers);

      const parsedFileCol = fileIdColIdx >= 0 ? parseSpreadsheetHyperlink(cells[fileIdColIdx] || '') : null;
      const parsedLinkCol = linkColIdx >= 0 ? parseSpreadsheetHyperlink(cells[linkColIdx] || '') : null;
      const parsedAnyUrlId = cells.map((c) => parseSpreadsheetHyperlink(c).fileId).find(Boolean) || '';
      const rawFileId =
        parsedFileCol?.fileId ||
        parsedLinkCol?.fileId ||
        parsedAnyUrlId ||
        (fileIdColIdx >= 0
          ? (parsedFileCol?.displayText || '').trim()
          : cells.map((c) => parseSpreadsheetHyperlink(c).displayText.trim()).find((c) => /^(file-|att-|doc-|lihtc-|cp-ext-)/i.test(c)) || '');
      const fileId =
        rawFileId && rawFileId !== 'NO_PACKET' && !rawFileId.startsWith('No ')
          ? rawFileId
          : '';
      const rawRefId = refColIdx >= 0 ? (cells[refColIdx] || '').trim() : '';
      const refId = isPlaceholderRow ? '' : rawRefId;
      const attachments =
        !isPlaceholderRow && supportsProfileAttachments
          ? getComplianceRowAttachments(refId, state)
          : [];
      if (attachments.length === 0 && fileId) {
        attachments.push({ id: fileId, label: parsedLinkCol?.displayText || 'Open Packet', isPrimary: true });
      }
      return {
        rowNum: idx + 1,
        cells,
        rowTone,
        fileId,
        refId,
        attachments,
        isPlaceholderRow,
      };
    });
  }, [activeDataset, rawRows, headers, state]);

  const summaryCounts = useMemo(() => {
    let green = 0;
    let yellow = 0;
    let red = 0;
    for (const r of parsedRows) {
      if (r.rowTone === 'green') green++;
      else if (r.rowTone === 'yellow') yellow++;
      else if (r.rowTone === 'red') red++;
    }
    return { total: parsedRows.length, green, yellow, red };
  }, [parsedRows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return parsedRows.filter((row) => {
      if (toneFilter !== 'all' && row.rowTone !== toneFilter) return false;
      if (!q) return true;
      return row.cells.some((c) => (parseSpreadsheetHyperlink(c).displayText || c).toLowerCase().includes(q));
    });
  }, [parsedRows, searchQuery, toneFilter]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-visible flex flex-col">
      {/* Header Bar (No External Sheets Links) */}
      <div className="px-4 py-3.5 bg-slate-900 text-white rounded-t-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white truncate">
              {activeDataset === 'ampSccmsQueue'
                ? 'AMP SCCMS — Compliance Review & Packet Dashboard'
                : activeDataset === 'timeClock'
                ? 'AMP Time Clock Management & Shift Ledger'
                : 'Embedded Compliance & Application Spreadsheet'}
            </h2>
            <p className="text-[11px] text-slate-300 truncate">
              {activeMeta.description}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onImportPortalData && (
            <>
              <input
                ref={importFileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleImportWorkbookFile}
              />
              <button
                type="button"
                onClick={() => importFileInputRef.current?.click()}
                disabled={isTransferringData}
                className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Excel/CSV</span>
              </button>
              <button
                type="button"
                onClick={handleImportFromGoogleSheet}
                disabled={isTransferringData}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isTransferringData ? 'animate-spin' : ''}`} />
                <span>Import Sheet (gid=0)</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleExportAllToSheets}
            disabled={isTransferringData}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export All to Sheets Report</span>
          </button>
          <button
            type="button"
            onClick={() => exportPortalWorkbookToXlsx(state)}
            className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Workbook (.xlsx)</span>
          </button>
        </div>
      </div>

      {transferNotice && (
        <div
          className={`px-4 py-2.5 border-b text-xs flex items-center justify-between gap-3 ${
            transferNotice.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <span className="font-semibold">{transferNotice.text}</span>
          <button
            type="button"
            onClick={() => setTransferNotice(null)}
            className="font-bold opacity-70 hover:opacity-100 px-1"
          >
            &times;
          </button>
        </div>
      )}

      <div className="px-4 py-2 bg-slate-800 text-slate-100 border-b border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="font-bold tracking-wide uppercase text-emerald-300 truncate">
            {activeDataset === 'ampSccmsQueue'
              ? 'Pending & Compliance Review Queue'
              : activeMeta.defaultTabTitle}
          </span>
          {activeDataset === 'ampSccmsQueue' && (
            <span className="px-2 py-0.5 rounded bg-slate-700 text-[10px] font-mono text-slate-200 whitespace-nowrap">
              {writeSyncConfigured
                ? 'Live Google Sheet Two-Way Sync (gid=0)'
                : liveGoogleRows
                ? 'Portal Live Queue (Sheet Read-Only)'
                : 'Portal Live Queue'}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setComplianceViewMode('portal')}
            className={`px-2.5 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
              complianceViewMode === 'portal'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
            }`}
          >
            <Table2 className="w-3 h-3 shrink-0" />
            <span>Data Grid</span>
          </button>
          {activeDataset === 'ampSccmsQueue' && (
            <button
              type="button"
              onClick={() => setComplianceViewMode('googleSheet')}
              className={`px-2.5 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                complianceViewMode === 'googleSheet'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
              }`}
            >
              <FileSpreadsheet className="w-3 h-3 shrink-0" />
              <span>Google Sheet (gid=0)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setComplianceViewMode('errors')}
            aria-label={
              errorNotificationCount > 0
                ? `Errors tab, ${errorNotificationCount} record errors require attention`
                : 'Errors tab, 0 errors'
            }
            className={`px-2.5 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              complianceViewMode === 'errors'
                ? 'bg-rose-600 text-white'
                : errorNotificationCount > 0
                ? 'bg-rose-950/90 text-rose-100 border border-rose-500/60 hover:bg-rose-900'
                : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
            }`}
          >
            {errorNotificationCount > 0 ? (
              <Bell className="w-3 h-3 shrink-0 text-rose-200" />
            ) : (
              <AlertCircle className="w-3 h-3 shrink-0" />
            )}
            <span>Errors</span>
            <span
              className={`px-1.5 py-0.2 rounded font-mono text-[10px] tabular-nums ${
                complianceViewMode === 'errors'
                  ? 'bg-rose-800 text-white'
                  : errorNotificationCount > 0
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-600 text-slate-200'
              }`}
            >
              {errorNotificationCount}
            </span>
          </button>
          {activeDataset === 'ampSccmsQueue' && (
            <>
              <button
                type="button"
                onClick={syncLiveComplianceSheet}
                disabled={isSyncingLiveSheet}
                className="px-2.5 py-1 rounded text-[11px] font-bold bg-slate-700 hover:bg-slate-600 text-slate-100 inline-flex items-center gap-1 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3 h-3 shrink-0 ${isSyncingLiveSheet ? 'animate-spin' : ''}`} />
                <span>{isSyncingLiveSheet ? 'Syncing...' : 'Sync Sheet'}</span>
              </button>
              <a
                href={COMPLIANCE_REVIEW_SPREADSHEET_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded text-[11px] font-bold bg-slate-700 hover:bg-slate-600 text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3 h-3 shrink-0" />
                <span>Open Sheet</span>
              </a>
            </>
          )}
        </div>
      </div>

      {/* Color-Coded Summary Stats Strip (shown on Data Grid & Sheet views) */}
      {complianceViewMode !== 'errors' && (
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setToneFilter('all')}
              className={`px-2.5 py-1 rounded-md font-bold border transition-colors whitespace-nowrap shrink-0 ${
                toneFilter === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              All Entries: {summaryCounts.total}
            </button>
            <button
              type="button"
              onClick={() => setToneFilter(toneFilter === 'green' ? 'all' : 'green')}
              className={`px-2.5 py-1 rounded-md font-bold border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                toneFilter === 'green'
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 border border-white/60" />
              <span>Green (Approved / Complete): {summaryCounts.green}</span>
            </button>
            <button
              type="button"
              onClick={() => setToneFilter(toneFilter === 'yellow' ? 'all' : 'yellow')}
              className={`px-2.5 py-1 rounded-md font-bold border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                toneFilter === 'yellow'
                  ? 'bg-amber-500 text-white border-amber-600'
                  : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-500 border border-white/60" />
              <span>Yellow (Pending / Review): {summaryCounts.yellow}</span>
            </button>
            <button
              type="button"
              onClick={() => setToneFilter(toneFilter === 'red' ? 'all' : 'red')}
              className={`px-2.5 py-1 rounded-md font-bold border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                toneFilter === 'red'
                  ? 'bg-rose-600 text-white border-rose-700'
                  : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-rose-500 border border-white/60" />
              <span>Red (Over-Limit / Denied / Missing): {summaryCounts.red}</span>
            </button>
          </div>

          <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${activeMeta.defaultTabTitle}...`}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      )}

      {/* Categorized Worksheet Drop Select */}
      <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Worksheet
          </span>
          <WorksheetCategorySelect
            state={state}
            activeDataset={activeDataset}
            activeTabTitle={activeMeta.defaultTabTitle}
            onSelectDataset={(datasetKey) => {
              setActiveDataset(datasetKey);
              setComplianceViewMode('portal');
              setToneFilter('all');
              setSearchQuery('');
            }}
          />
        </div>
        <span className="text-[11px] text-slate-500 hidden md:inline">
          Organized by category ({PORTAL_DATASET_META.filter((m) => !m.hiddenFromSelector).length} worksheets)
        </span>
      </div>

      {/* Errors Tab, Embedded Google Sheet (gid=0) View, or Portal Data Table */}
      {complianceViewMode === 'errors' ? (
        <div className="rounded-b-xl overflow-hidden">
          <ReportErrorsTabPanel
            items={missingAttachmentItems}
            systemNotice={
              transferNotice?.type === 'warning'
                ? { type: 'warning', text: transferNotice.text }
                : null
            }
            onDismissSystemNotice={() => setTransferNotice(null)}
            onInspectRecord={onViewTicByRef ? (refId) => onViewTicByRef(refId) : undefined}
            maxHeightClass={compact ? 'max-h-[420px]' : 'max-h-[540px]'}
          />
        </div>
      ) : activeDataset === 'ampSccmsQueue' && complianceViewMode === 'googleSheet' ? (
        <div className="rounded-b-xl overflow-hidden bg-white border-t border-slate-200">
          <iframe
            src={COMPLIANCE_REVIEW_SPREADSHEET_EMBED_URL}
            title="AMP SCCMS Compliance Review Worksheet"
            className={`w-full border-0 ${compact ? 'h-[440px]' : 'h-[560px]'}`}
          />
        </div>
      ) : (
      <div className={`overflow-auto rounded-b-xl ${compact ? 'max-h-[420px]' : 'max-h-[540px]'}`}>
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-slate-800 text-white sticky top-0 z-10">
            <tr>
              <th className="py-2.5 px-3 font-mono text-[11px] font-bold border-r border-slate-700 w-12 text-center">
                #
              </th>
              {headers.map((header, idx) => (
                <th
                  key={idx}
                  className="py-2.5 px-3 font-bold whitespace-nowrap border-r border-slate-700"
                >
                  {header}
                </th>
              ))}
              {(onOpenFile || onViewTicByRef) && (
                <th className="py-2.5 px-3 font-bold text-right whitespace-nowrap">
                  Portal View
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={headers.length + (onOpenFile || onViewTicByRef ? 2 : 1)}
                  className="py-10 px-4 text-center text-slate-500 bg-white"
                >
                  No records match the selected worksheet or filter.
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => (
                <tr
                  key={row.rowNum}
                  className={`${ROW_TONE_CLASSES[row.rowTone]} transition-colors`}
                >
                  <td className="py-2 px-3 font-mono tabular-nums text-slate-600 border-r border-slate-200 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${DOT_TONE_CLASSES[row.rowTone]}`}
                      />
                      <span>{row.rowNum}</span>
                    </div>
                  </td>
                  {row.cells.map((cell, cIdx) => {
                    const headerLabel = headers[cIdx] || '';
                    const headerLower = headerLabel.toLowerCase();
                    const parsedLink = parseSpreadsheetHyperlink(cell);
                    const displayCell = parsedLink.displayText || cell;
                    const cellTone = row.isPlaceholderRow
                      ? 'neutral'
                      : classifyCellTone(headerLabel, displayCell);
                    const isHighlighted = cellTone !== 'neutral';
                    const isStatusSelectCell =
                      activeDataset === 'ampSccmsQueue' &&
                      !row.isPlaceholderRow &&
                      headerLower === 'status' &&
                      Boolean(onUpdateComplianceStatus) &&
                      Boolean(row.refId);
                    const resolvedCellFileId =
                      parsedLink.fileId || row.attachments[0]?.id || row.fileId;
                    const isAttachmentColumn =
                      headerLower === 'packet pdf link' ||
                      headerLower === 'combined packet filename' ||
                      headerLower === 'filename' ||
                      headerLower === 'attachment id' ||
                      headerLower === 'attachment file id' ||
                      headerLower === 'packet / file id' ||
                      headerLower === 'combined packet id' ||
                      headerLower === 'file id' ||
                      Boolean(parsedLink.fileId);
                    const isPacketLinkCell =
                      !row.isPlaceholderRow &&
                      isAttachmentColumn &&
                      Boolean(resolvedCellFileId) &&
                      Boolean(onOpenFile);

                    return (
                      <td
                        key={cIdx}
                        title={displayCell || cell}
                        className={`py-2 px-3 max-w-[260px] truncate border-r border-slate-300/60 ${
                          isHighlighted
                            ? CELL_TONE_CLASSES[cellTone]
                            : 'text-slate-900'
                        }`}
                      >
                        {isStatusSelectCell ? (
                          <select
                            aria-label={`Compliance status for ${row.refId}`}
                            value={displayCell || 'Pending Review'}
                            onChange={(e) => onUpdateComplianceStatus?.(row.refId, e.target.value)}
                            className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-slate-700 ${BADGE_TONE_CLASSES[cellTone]}`}
                          >
                            {!COMPLIANCE_STATUS_OPTIONS.includes(displayCell) && displayCell && (
                              <option value={displayCell}>{displayCell}</option>
                            )}
                            {COMPLIANCE_STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : isPacketLinkCell ? (
                          <button
                            type="button"
                            onClick={() => onOpenFile?.(resolvedCellFileId)}
                            className="inline-flex items-center gap-1 text-indigo-800 hover:text-indigo-950 font-semibold underline underline-offset-2 truncate max-w-full"
                          >
                            <Paperclip className="w-3 h-3 shrink-0" />
                            <span className="truncate">{displayCell || row.attachments[0]?.label || 'Open Packet'}</span>
                          </button>
                        ) : isHighlighted ? (
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${BADGE_TONE_CLASSES[cellTone]}`}
                          >
                            {displayCell}
                          </span>
                        ) : (
                          displayCell || <span className="text-slate-400">—</span>
                        )}
                      </td>
                    );
                  })}
                  {(onOpenFile || onViewTicByRef) && (
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1 max-w-[280px]">
                        {onOpenFile && (row.attachments.length > 0 || row.fileId) ? (
                          <button
                            type="button"
                            onClick={() => onOpenFile(row.attachments[0]?.id || row.fileId)}
                            title={row.attachments[0]?.label || 'Complete Packet PDF'}
                            className="px-2.5 py-1 text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded inline-flex items-center gap-1 shadow-2xs"
                          >
                            <Eye className="w-3 h-3" />
                            <span>View Complete Packet</span>
                          </button>
                        ) : null}
                        {onViewTicByRef && row.refId && (
                          <button
                            type="button"
                            onClick={() => onViewTicByRef(row.refId)}
                            className="px-2 py-1 text-[11px] font-bold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded inline-flex items-center gap-1"
                          >
                            <FileText className="w-3 h-3" />
                            <span>TIC</span>
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      )}
    </div>
  );
};

export default EmbeddedReportsSpreadsheet;
