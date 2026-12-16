import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  ClientProgramProfile,
  CustomComplianceChecklistTemplate,
  User,
} from '../types';
import {
  APPS_SCRIPT_SETUP_SNIPPET,
  COMPLIANCE_REVIEW_SPREADSHEET_EMBED_URL,
  COMPLIANCE_REVIEW_SPREADSHEET_GID,
  COMPLIANCE_REVIEW_SPREADSHEET_ID,
  COMPLIANCE_REVIEW_SPREADSHEET_URL,
  MissingAttachmentNotice,
  PORTAL_DATASET_META,
  PortalDatasetKey,
  SheetsBackendStatus,
  SheetsRequestContext,
  SpreadsheetMetadata,
  addSheetTab,
  createPortalWorkbookMetadata,
  detectDatasetFromRows,
  ensurePacketPdfsCachedOnServer,
  exportAllPortalDataToSheet,
  exportPortalWorkbookToXlsx,
  findMissingPacketAttachments,
  getComplianceRowAttachments,
  getSheetsBackendStatus,
  getSpreadsheetMetadata,
  importAllPortalDataFromGoogleSheet,
  importAllPortalDataFromWorkbook,
  mergeComplianceQueueRows,
  normalizeComplianceReviewSheetRows,
  overwriteSheetValues,
  parseChecklistRowsFromSheet,
  parseClientProfileUpdatesFromSheet,
  parseSpreadsheetHyperlink,
  readSheetValues,
  resolveAppsScriptEndpoint,
  resolvePacketPdfBaseUrl,
  serializePortalDatasetToRows,
  testAppsScriptConnection,
} from '../services/sheetsService';

import {
  BADGE_TONE_CLASSES,
  CELL_TONE_CLASSES,
  ROW_TONE_CLASSES,
  TrafficTone,
  classifyCellTone,
  classifyRowTone,
} from '../utils/statusColors';
import { AlertCircle, Bell } from 'lucide-react';
import WorksheetCategorySelect from './WorksheetCategorySelect';
import ReportErrorsTabPanel from './ReportErrorsTabPanel';

interface SheetsDataManagerProps {
  state: AppState;
  currentUser?: User | null;
  onUpdateState: <K extends keyof AppState>(key: K, value: AppState[K]) => void;
  onImportAllPortalData?: (
    patch: Partial<AppState>,
    meta: { summaryText: string; missingAttachmentItems: MissingAttachmentNotice[] }
  ) => void;
  onLogAction: (category: string, details: string) => void;
  onNotify: (message: string, type: 'success' | 'info' | 'warning') => void;
  onClose?: () => void;
  onOpenFile?: (fileId: string) => void;
  onUpdateComplianceStatus?: (refId: string, newStatus: string) => void;
  initialView?: 'grid' | 'googleSheet' | 'errors';
}

const COMPLIANCE_STATUS_OPTIONS = [
  'Pending Review',
  'Approved',
  'Awaiting Corrections',
  'Denied',
];

interface PendingConfirmAction {
  title: string;
  description: string;
  affectedSummary: string[];
  confirmLabel: string;
  tone: 'primary' | 'danger';
  execute: () => Promise<void>;
}

const SheetsDataManager: React.FC<SheetsDataManagerProps> = ({
  state,
  onUpdateState,
  onImportAllPortalData,
  onLogAction,
  onNotify,
  onClose,
  onOpenFile,
  onUpdateComplianceStatus,
  initialView = 'grid',
}) => {
  const [backendStatus, setBackendStatus] = useState<SheetsBackendStatus>({
    serviceAccountConfigured: false,
    serviceAccountEmail: null,
  });

  const [spreadsheet, setSpreadsheet] = useState<SpreadsheetMetadata>(() =>
    createPortalWorkbookMetadata()
  );
  const [isPortalFallback, setIsPortalFallback] = useState(true);
  const [activeTabTitle, setActiveTabTitle] = useState<string>(
    PORTAL_DATASET_META[0].defaultTabTitle
  );
  const [remoteRows, setRemoteRows] = useState<string[][]>([]);
  const [isLoadingRows, setIsLoadingRows] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toneFilter, setToneFilter] = useState<'all' | Exclude<TrafficTone, 'neutral'>>('all');

  const [selectedDataset, setSelectedDataset] =
    useState<PortalDatasetKey>('ampSccmsQueue');
  const [complianceViewMode, setComplianceViewMode] = useState<'grid' | 'googleSheet' | 'errors'>(initialView);
  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmAction | null>(null);
  const importFileRef = useRef<HTMLInputElement>(null);

  const [showScriptPanel, setShowScriptPanel] = useState(false);
  const [scriptUrlDraft, setScriptUrlDraft] = useState(state.sheetsServiceEndpoint || '');
  const [isTestingScript, setIsTestingScript] = useState(false);
  const [scriptCopied, setScriptCopied] = useState(false);
  const [showScriptCode, setShowScriptCode] = useState(false);
  const [scriptTestStatus, setScriptTestStatus] = useState<{
    type: 'success' | 'error';
    message: string;
    tabs?: string[];
  } | null>(null);

  useEffect(() => {
    setScriptUrlDraft(state.sheetsServiceEndpoint || '');
  }, [state.sheetsServiceEndpoint]);

  const missingAttachmentItems = useMemo(
    () => findMissingPacketAttachments(state),
    [state]
  );

  const errorBadgeCount =
    missingAttachmentItems.length > 0
      ? missingAttachmentItems.length
      : apiError
      ? 1
      : 0;

  const handleFullPortalExport = async () => {
    setIsMutating(true);
    setApiError(null);
    try {
      const res = await exportAllPortalDataToSheet(state);
      onLogAction('Google Sheets', res.message);
      onNotify(res.message, res.missingAttachmentCount > 0 ? 'warning' : 'success');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Full portal export failed.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleFullImportFromGoogleSheet = async () => {
    setIsMutating(true);
    setApiError(null);
    try {
      const res = await importAllPortalDataFromGoogleSheet(state);
      if (Object.keys(res.patch).length > 0) {
        if (onImportAllPortalData) {
          onImportAllPortalData(res.patch, {
            summaryText: res.summaryText,
            missingAttachmentItems: res.missingAttachmentItems,
          });
        } else {
          (Object.keys(res.patch) as Array<keyof AppState>).forEach((k) => {
            onUpdateState(k, res.patch[k] as any);
          });
        }
      }
      onLogAction('Google Sheets', res.summaryText);
      onNotify(
        res.summaryText,
        res.missingAttachmentItems.length > 0 || res.importedSheets.length === 0 ? 'warning' : 'success'
      );
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Import from Google Sheet failed.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleFullImportFromFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsMutating(true);
    setApiError(null);
    try {
      const res = await importAllPortalDataFromWorkbook(file, state);
      if (Object.keys(res.patch).length > 0) {
        if (onImportAllPortalData) {
          onImportAllPortalData(res.patch, {
            summaryText: res.summaryText,
            missingAttachmentItems: res.missingAttachmentItems,
          });
        } else {
          (Object.keys(res.patch) as Array<keyof AppState>).forEach((k) => {
            onUpdateState(k, res.patch[k] as any);
          });
        }
      }
      onLogAction('Google Sheets', res.summaryText);
      onNotify(
        res.summaryText,
        res.missingAttachmentItems.length > 0 ? 'warning' : 'success'
      );
    } catch {
      setApiError('Unable to parse imported spreadsheet file. Use .xlsx, .xls, or .csv.');
    } finally {
      if (importFileRef.current) importFileRef.current.value = '';
      setIsMutating(false);
    }
  };

  const handleSaveAndTestAppsScript = async (shouldSave = true) => {
    const trimmedUrl = scriptUrlDraft.trim();
    if (shouldSave) {
      onUpdateState('sheetsServiceEndpoint', trimmedUrl);
      if (!state.linkedGoogleSheetId) {
        onUpdateState('linkedGoogleSheetId', COMPLIANCE_REVIEW_SPREADSHEET_ID);
      }
    }
    setIsTestingScript(true);
    setScriptTestStatus(null);
    try {
      const targetId = (state.linkedGoogleSheetId || backendStatus.linkedSheetId || COMPLIANCE_REVIEW_SPREADSHEET_ID).trim();
      const testRes = await testAppsScriptConnection(trimmedUrl || '__SERVER_ENV__', targetId);
      setScriptTestStatus({
        type: 'success',
        message: testRes.message,
        tabs: testRes.tabs,
      });
      if (testRes.metadata) {
        setSpreadsheet(testRes.metadata);
        setIsPortalFallback(false);
      }
      onLogAction('Google Sheets', `Apps Script verified: ${testRes.message}`);
      onNotify(testRes.message, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Apps Script Web App.';
      setScriptTestStatus({ type: 'error', message: msg });
    } finally {
      setIsTestingScript(false);
    }
  };

  useEffect(() => {
    let active = true;
    getSheetsBackendStatus()
      .then(async (status) => {
        if (!active) return;
        setBackendStatus(status);

        const targetSheetId = (status.linkedSheetId || state.linkedGoogleSheetId || COMPLIANCE_REVIEW_SPREADSHEET_ID).trim();
        const resolvedScriptUrl = resolveAppsScriptEndpoint(state, status);
        const mode = status.serviceAccountConfigured
          ? 'service-account'
          : resolvedScriptUrl
          ? 'apps-script'
          : targetSheetId
          ? 'public-read'
          : 'embedded';

        if (mode === 'embedded' || !targetSheetId) {
          setSpreadsheet(createPortalWorkbookMetadata());
          setIsPortalFallback(true);
          return;
        }

        const ctx: SheetsRequestContext = {
          mode,
          endpointUrl: resolvedScriptUrl || undefined,
        };

        try {
          const result = await getSpreadsheetMetadata(
            ctx,
            targetSheetId,
            PORTAL_DATASET_META[0].defaultTabTitle
          );
          if (!active) return;
          setSpreadsheet(result.metadata);
          setIsPortalFallback(Boolean(result.isPortalFallback));
          const defaultTab =
            result.metadata.sheets.find(
              (s) => s.title.toLowerCase() === PORTAL_DATASET_META[0].defaultTabTitle.toLowerCase()
            )?.title ||
            result.metadata.sheets[0]?.title ||
            PORTAL_DATASET_META[0].defaultTabTitle;
          setActiveTabTitle(defaultTab);
          if (result.initialRows && !result.isPortalFallback) {
            setRemoteRows(result.initialRows);
          }
        } catch {
          if (!active) return;
          setSpreadsheet(createPortalWorkbookMetadata());
          setIsPortalFallback(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setSpreadsheet(createPortalWorkbookMetadata());
        setIsPortalFallback(true);
      });

    return () => {
      active = false;
    };
  }, [state.linkedGoogleSheetId, state.sheetsServiceEndpoint]);

  const resolvedAppsScriptUrl = useMemo(
    () => resolveAppsScriptEndpoint(state, backendStatus),
    [state.sheetsServiceEndpoint, backendStatus]
  );

  const reqCtx: SheetsRequestContext = useMemo(() => {
    if (isPortalFallback || spreadsheet.spreadsheetId === 'portal-embedded-workbook') {
      return { mode: 'embedded' };
    }
    if (backendStatus.serviceAccountConfigured) {
      return { mode: 'service-account' };
    }
    if (resolvedAppsScriptUrl) {
      return { mode: 'apps-script', endpointUrl: resolvedAppsScriptUrl };
    }
    return { mode: 'public-read' };
  }, [
    resolvedAppsScriptUrl,
    backendStatus.serviceAccountConfigured,
    isPortalFallback,
    spreadsheet.spreadsheetId,
  ]);

  const canWriteRemote =
    !isPortalFallback &&
    (reqCtx.mode === 'service-account' || reqCtx.mode === 'apps-script');

  const loadRemoteTabRows = useCallback(
    async (ctx: SheetsRequestContext, spreadsheetId: string, tabTitle: string) => {
      if (!tabTitle || ctx.mode === 'embedded' || spreadsheetId === 'portal-embedded-workbook') {
        return;
      }
      setIsLoadingRows(true);
      setApiError(null);
      try {
        const fetched = await readSheetValues(ctx, spreadsheetId, tabTitle, state);
        setRemoteRows(fetched);
      } catch {
        // Fallback gracefully to live embedded rows without showing backend metadata errors
        setIsPortalFallback(true);
      } finally {
        setIsLoadingRows(false);
      }
    },
    [state]
  );

  // Derive live rows directly from portal state when viewing embedded workbook or matching a portal dataset
  const activeDatasetMeta = useMemo(
    () =>
      PORTAL_DATASET_META.find(
        (m) => m.defaultTabTitle.toLowerCase() === activeTabTitle.trim().toLowerCase()
      ) || PORTAL_DATASET_META.find((m) => m.key === selectedDataset),
    [activeTabTitle, selectedDataset]
  );

  const rows: string[][] = useMemo(() => {
    const datasetKey = activeDatasetMeta?.key || 'ampSccmsQueue';
    const portalRows = serializePortalDatasetToRows(datasetKey, state);
    if (!isPortalFallback && remoteRows.length > 0) {
      const normalized = normalizeComplianceReviewSheetRows(remoteRows);
      const effectiveRemote = normalized.length > 0 ? normalized : remoteRows;
      if (datasetKey === 'ampSccmsQueue') {
        return mergeComplianceQueueRows(portalRows, effectiveRemote);
      }
      const detected = detectDatasetFromRows(activeTabTitle, effectiveRemote);
      if (canWriteRemote && detected === datasetKey) {
        return effectiveRemote;
      }
    }
    return portalRows;
  }, [activeDatasetMeta, activeTabTitle, canWriteRemote, isPortalFallback, remoteRows, state]);

  const headers: string[] = useMemo(() => {
    if (rows.length === 0) return [];
    const maxCols = rows.reduce((max, r) => Math.max(max, r.length), 0);
    const rawHeader = rows[0] || [];
    return Array.from({ length: maxCols }, (_, idx) => {
      const label = (rawHeader[idx] || '').trim();
      return label || `Column ${idx + 1}`;
    });
  }, [rows]);

  const dataRows = useMemo(() => {
    if (rows.length <= 1) return [];
    const fileColIdx = headers.findIndex((h) => {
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
    const datasetKey = activeDatasetMeta?.key || 'ampSccmsQueue';
    const supportsProfileAttachments =
      datasetKey === 'ampSccmsQueue' ||
      datasetKey === 'applicationOverview' ||
      datasetKey === 'clientProfiles';

    return rows.slice(1).map((r, i) => {
      const cells = headers.map((_, colIdx) => r[colIdx] ?? '');
      const firstCell = (cells[0] || '').trim();
      const isPlaceholder =
        firstCell === 'No pending or review items' ||
        firstCell === 'No time clock entries recorded' ||
        firstCell === 'No records with packet attachments';
      const normalizedCellsForTone = cells.map((c) => parseSpreadsheetHyperlink(c).displayText || c);
      const rowTone = isPlaceholder ? 'neutral' : classifyRowTone(normalizedCellsForTone, headers);

      const parsedFileCol = fileColIdx >= 0 ? parseSpreadsheetHyperlink(cells[fileColIdx] || '') : null;
      const parsedLinkCol = linkColIdx >= 0 ? parseSpreadsheetHyperlink(cells[linkColIdx] || '') : null;
      const parsedAnyUrlId = cells.map((c) => parseSpreadsheetHyperlink(c).fileId).find(Boolean) || '';
      const rawFileId =
        parsedFileCol?.fileId ||
        parsedLinkCol?.fileId ||
        parsedAnyUrlId ||
        (fileColIdx >= 0
          ? (parsedFileCol?.displayText || '').trim()
          : cells.map((c) => parseSpreadsheetHyperlink(c).displayText.trim()).find((c) => /^(file-|att-|doc-|lihtc-|cp-ext-)/i.test(c)) || '');
      const cellFileId =
        rawFileId && rawFileId !== 'NO_PACKET' && !rawFileId.startsWith('No ')
          ? rawFileId
          : '';
      const rawRefId = refColIdx >= 0 ? (cells[refColIdx] || '').trim() : '';
      const refId = isPlaceholder ? '' : rawRefId;
      const attachments =
        !isPlaceholder && supportsProfileAttachments ? getComplianceRowAttachments(refId, state) : [];
      if (attachments.length === 0 && cellFileId) {
        attachments.push({ id: cellFileId, label: parsedLinkCol?.displayText || 'Open Packet', isPrimary: true });
      }
      return {
        rowNumber1Based: i + 2,
        rowIndex0Based: i + 1,
        cells,
        rowTone,
        fileId: cellFileId,
        refId,
        attachments,
        isPlaceholder,
      };
    });
  }, [activeDatasetMeta?.key, rows, headers, state]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dataRows.filter((item) => {
      if (toneFilter !== 'all' && item.rowTone !== toneFilter) return false;
      if (!q) return true;
      return item.cells.some((c) => (parseSpreadsheetHyperlink(c).displayText || c).toLowerCase().includes(q));
    });
  }, [dataRows, searchQuery, toneFilter]);

  const requestSyncDatasetToTab = (datasetKey: PortalDatasetKey) => {
    if (!canWriteRemote) return;
    const meta = PORTAL_DATASET_META.find((d) => d.key === datasetKey)!;
    const previewRows = serializePortalDatasetToRows(datasetKey, state);
    const gid0Tab =
      spreadsheet.sheets.find((s) => String(s.sheetId) === COMPLIANCE_REVIEW_SPREADSHEET_GID)?.title ||
      spreadsheet.sheets[0]?.title;
    const matchingTab =
      spreadsheet.sheets.find(
        (s) => s.title.toLowerCase() === meta.defaultTabTitle.toLowerCase()
      )?.title ||
      (datasetKey === 'ampSccmsQueue' && gid0Tab ? gid0Tab : activeTabTitle);

    if (!matchingTab) return;

    const recordCount = Math.max(0, previewRows.length - 1);
    setPendingConfirm({
      title: `Sync "${meta.label}" to Connected Google Sheet?`,
      description: `This will update the "${matchingTab}" worksheet with ${recordCount} current portal record(s) and clickable packet PDF links.`,
      affectedSummary: [
        `Workbook: ${spreadsheet.title}`,
        `Target Tab: ${matchingTab}`,
        `Dataset: ${meta.label} (${recordCount} rows)`,
      ],
      confirmLabel: 'Sync Worksheet',
      tone: 'primary',
      execute: async () => {
        await ensurePacketPdfsCachedOnServer(state);
        const baseUrl = resolvePacketPdfBaseUrl(backendStatus);
        const rowsToWrite = serializePortalDatasetToRows(datasetKey, state, {
          includeHyperlinks: Boolean(baseUrl),
          baseUrl,
        });
        await overwriteSheetValues(
          reqCtx,
          spreadsheet.spreadsheetId,
          matchingTab,
          rowsToWrite
        );
        setActiveTabTitle(matchingTab);
        await loadRemoteTabRows(reqCtx, spreadsheet.spreadsheetId, matchingTab);
        onLogAction(
          'Google Sheets',
          `Synced ${recordCount} ${meta.label} rows to "${spreadsheet.title}" -> "${matchingTab}".`
        );
        onNotify(
          `Synced ${recordCount} ${meta.label} record(s) to "${matchingTab}".`,
          'success'
        );
      },
    });
  };

  const requestSyncAllDatasets = () => {
    if (!canWriteRemote) return;
    const previewPlan = PORTAL_DATASET_META.filter((meta) => !meta.hiddenFromSelector).map((meta) => {
      const serialized = serializePortalDatasetToRows(meta.key, state);
      return {
        meta,
        recordCount: Math.max(0, serialized.length - 1),
      };
    });

    setPendingConfirm({
      title: 'Sync All Portal Worksheets to Google Sheets?',
      description: `This updates all ${previewPlan.length} organized portal worksheets (including AMP SCCMS Queue & Time Clock Management) with clickable packet PDF links and Red/Yellow/Green formatting.`,
      affectedSummary: previewPlan.map(
        (p) => `${p.meta.defaultTabTitle}: ${p.recordCount} row(s)`
      ),
      confirmLabel: 'Sync All Tabs',
      tone: 'primary',
      execute: async () => {
        await ensurePacketPdfsCachedOnServer(state);
        const baseUrl = resolvePacketPdfBaseUrl(backendStatus);
        const serializeOpts = {
          includeHyperlinks: Boolean(baseUrl),
          baseUrl,
        };
        let currentMeta = spreadsheet;
        const gid0Tab =
          currentMeta.sheets.find((s) => String(s.sheetId) === COMPLIANCE_REVIEW_SPREADSHEET_GID) ||
          currentMeta.sheets[0];

        for (const item of previewPlan) {
          const rowsToWrite = serializePortalDatasetToRows(item.meta.key, state, serializeOpts);
          let existingTab = currentMeta.sheets.find(
            (s) =>
              s.title.toLowerCase() === item.meta.defaultTabTitle.toLowerCase()
          );
          if (!existingTab && item.meta.key === 'ampSccmsQueue' && gid0Tab) {
            existingTab = gid0Tab;
          }
          if (!existingTab) {
            const added = await addSheetTab(
              reqCtx,
              currentMeta.spreadsheetId,
              item.meta.defaultTabTitle
            );
            currentMeta = {
              ...currentMeta,
              sheets: [...currentMeta.sheets, added],
            };
            existingTab = added;
          }
          await overwriteSheetValues(
            reqCtx,
            currentMeta.spreadsheetId,
            existingTab.title,
            rowsToWrite
          );
        }
        setSpreadsheet(currentMeta);
        const tabToView = activeTabTitle || currentMeta.sheets[0]?.title || '';
        if (tabToView) {
          setActiveTabTitle(tabToView);
          await loadRemoteTabRows(reqCtx, currentMeta.spreadsheetId, tabToView);
        }
        onLogAction(
          'Google Sheets',
          `Full workbook sync completed for "${currentMeta.title}".`
        );
        onNotify('All portal worksheets synced to Google Sheets.', 'success');
      },
    });
  };

  const requestImportActiveTabToPortal = () => {
    if (!rows || rows.length < 2 || !activeTabTitle) return;

    const lowerTitle = activeTabTitle.toLowerCase();
    const isChecklistImport =
      lowerTitle.includes('checklist') || selectedDataset === 'checklistItems';

    if (isChecklistImport) {
      const parsed = parseChecklistRowsFromSheet(rows);
      if (parsed.length === 0) {
        setApiError('No valid checklist rows with a Title column were found.');
        return;
      }
      setPendingConfirm({
        title: 'Import Checklist Configuration into Portal?',
        description:
          'This updates the portal Custom Compliance Checklist items using the rows loaded in this worksheet.',
        affectedSummary: [
          `Source Tab: ${activeTabTitle}`,
          `Checklist Items Found: ${parsed.length}`,
        ],
        confirmLabel: 'Import Checklist Items',
        tone: 'primary',
        execute: async () => {
          const existing = state.customComplianceChecklistItems || [];
          const mergedMap = new Map<string, CustomComplianceChecklistTemplate>();
          existing.forEach((item) => mergedMap.set(item.key, item));
          parsed.forEach((item) => mergedMap.set(item.key, item));
          onUpdateState('customComplianceChecklistItems', Array.from(mergedMap.values()));
          onLogAction(
            'Google Sheets',
            `Imported ${parsed.length} custom checklist item(s) from "${activeTabTitle}".`
          );
          onNotify(`Imported ${parsed.length} checklist item(s).`, 'success');
        },
      });
      return;
    }

    const { updated, addedCount, updatedCount } =
      parseClientProfileUpdatesFromSheet(rows, state.clientProgramProfiles || []);
    if (addedCount === 0 && updatedCount === 0) {
      setApiError(
        'No matching Client Profile rows were detected on this worksheet.'
      );
      return;
    }
    setPendingConfirm({
      title: 'Import Client Profiles into Portal?',
      description:
        'Matching profiles will be updated and new rows will be added to AMPCAP CMS Client Profiles.',
      affectedSummary: [
        `Source Tab: ${activeTabTitle}`,
        `Profiles to Update: ${updatedCount}`,
        `New Profiles to Create: ${addedCount}`,
      ],
      confirmLabel: 'Apply Import',
      tone: 'primary',
      execute: async () => {
        onUpdateState('clientProgramProfiles', updated as ClientProgramProfile[]);
        onLogAction(
          'Google Sheets',
          `Imported from "${activeTabTitle}": ${updatedCount} updated, ${addedCount} created.`
        );
        onNotify(
          `Sheet import complete: ${updatedCount} updated, ${addedCount} added.`,
          'success'
        );
      },
    });
  };

  const runConfirmedAction = async () => {
    if (!pendingConfirm) return;
    setIsMutating(true);
    setApiError(null);
    try {
      await pendingConfirm.execute();
      setPendingConfirm(null);
    } catch (err) {
      setPendingConfirm(null);
      setApiError(
        err instanceof Error ? err.message : 'Google Sheets update failed.'
      );
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1440px] mx-auto">
      {/* Top Header (Server-Managed, No Frontend Configurations) */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Portal Data</span>
            <span>/</span>
            <span className="font-semibold text-emerald-700">
              AMP SCCMS &amp; Sheets Workbook
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-0.5">
            {spreadsheet.title}
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Embedded portal workbook featuring AMP SCCMS Compliance Review Queue, Time Clock Management, Generated Documents, and live Red/Yellow/Green status tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={importFileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleFullImportFromFile}
          />
          <button
            type="button"
            onClick={() => importFileRef.current?.click()}
            disabled={isMutating}
            className="px-3 py-2 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            Import Excel/CSV
          </button>
          <button
            type="button"
            onClick={handleFullImportFromGoogleSheet}
            disabled={isMutating}
            className="px-3 py-2 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            Import All from Sheet (gid=0)
          </button>
          <button
            type="button"
            onClick={handleFullPortalExport}
            disabled={isMutating}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            Export All to Sheets Report
          </button>
          {canWriteRemote && (
            <button
              type="button"
              onClick={requestSyncAllDatasets}
              disabled={isMutating}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              Sync All Tabs
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowScriptPanel((v) => !v)}
            className={`px-3 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 ${
              showScriptPanel || resolvedAppsScriptUrl
                ? 'text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border-emerald-300'
                : 'text-amber-900 bg-amber-50 hover:bg-amber-100 border-amber-300'
            }`}
          >
            {resolvedAppsScriptUrl ? 'Apps Script Bridge (Active)' : 'Configure Apps Script Bridge'}
          </button>
          <button
            type="button"
            onClick={() => {
              exportPortalWorkbookToXlsx(state);
              onLogAction('Google Sheets', 'Downloaded full portal workbook (.xlsx).');
              onNotify(`Downloaded AMPCG_Portal_Data.xlsx.`, 'success');
            }}
            className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg whitespace-nowrap shrink-0"
          >
            Download Workbook (.xlsx)
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg whitespace-nowrap shrink-0"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {showScriptPanel && (
        <div className="bg-slate-900 text-slate-100 border border-slate-700 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-white">
                Google Apps Script Bridge Configuration — Target Spreadsheet gid=0
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Pre-configured for Spreadsheet ID{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">
                  {COMPLIANCE_REVIEW_SPREADSHEET_ID}
                </code>{' '}
                (gid=0). Deploy the script below in Extensions &rarr; Apps Script as a Web App (&ldquo;Execute as: Me&rdquo;, &ldquo;Who has access: Anyone&rdquo;).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={COMPLIANCE_REVIEW_SPREADSHEET_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-emerald-300"
              >
                Open Target Sheet (gid=0) ↗
              </a>
              <button
                type="button"
                onClick={() => setShowScriptPanel(false)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
              >
                Close
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-end">
            <div className="lg:col-span-2">
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Google Apps Script Web App URL (/exec)
              </label>
              <input
                type="url"
                value={scriptUrlDraft}
                onChange={(e) => setScriptUrlDraft(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isTestingScript}
                onClick={() => handleSaveAndTestAppsScript(true)}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold"
              >
                {isTestingScript ? 'Testing...' : 'Save & Test Connection'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(APPS_SCRIPT_SETUP_SNIPPET);
                  setScriptCopied(true);
                  setTimeout(() => setScriptCopied(false), 2500);
                }}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-100"
              >
                {scriptCopied ? 'Copied Bridge v10.3!' : 'Copy .gs Script'}
              </button>
              <button
                type="button"
                onClick={() => setShowScriptCode((v) => !v)}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200"
              >
                {showScriptCode ? 'Hide Code' : 'View Code'}
              </button>
            </div>
          </div>

          {scriptTestStatus && (
            <div
              className={`p-3 rounded-lg border text-xs font-medium ${
                scriptTestStatus.type === 'success'
                  ? 'bg-emerald-950/60 border-emerald-700 text-emerald-200'
                  : 'bg-rose-950/60 border-rose-700 text-rose-200'
              }`}
            >
              <p className="font-bold">{scriptTestStatus.message}</p>
              {scriptTestStatus.tabs && scriptTestStatus.tabs.length > 0 && (
                <p className="mt-1 text-[11px] text-emerald-300">
                  Detected Tabs: {scriptTestStatus.tabs.join(', ')}
                </p>
              )}
            </div>
          )}

          {showScriptCode && (
            <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-emerald-200 overflow-x-auto max-h-64">
              {APPS_SCRIPT_SETUP_SNIPPET}
            </pre>
          )}
        </div>
      )}

      {apiError && complianceViewMode !== 'errors' && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-rose-900">{apiError}</p>
          <button
            type="button"
            onClick={() => setApiError(null)}
            className="text-xs font-semibold text-rose-700 hover:underline whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Embedded Spreadsheet Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-visible">
        {/* Categorized Worksheet Selector Header */}
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 rounded-t-xl">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Portal Worksheet (By Category)
              </span>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <WorksheetCategorySelect
                  state={state}
                  activeDataset={selectedDataset}
                  activeTabTitle={activeTabTitle}
                  onSelectDataset={(datasetKey, tabTitle) => {
                    setSelectedDataset(datasetKey);
                    setActiveTabTitle(tabTitle);
                    setComplianceViewMode('grid');
                    setToneFilter('all');
                    setSearchQuery('');
                    if (!isPortalFallback) {
                      loadRemoteTabRows(reqCtx, spreadsheet.spreadsheetId, tabTitle);
                    }
                  }}
                  remoteTabs={spreadsheet.sheets}
                  onSelectRemoteTab={(tabTitle) => {
                    setActiveTabTitle(tabTitle);
                    setComplianceViewMode('grid');
                    setToneFilter('all');
                    setSearchQuery('');
                    if (!isPortalFallback) {
                      loadRemoteTabRows(reqCtx, spreadsheet.spreadsheetId, tabTitle);
                    }
                  }}
                  canWriteRemote={canWriteRemote}
                  isMutating={isMutating}
                  onSyncDatasetToTab={requestSyncDatasetToTab}
                />
                {canWriteRemote && activeDatasetMeta && (
                  <button
                    type="button"
                    onClick={() => requestSyncDatasetToTab(activeDatasetMeta.key)}
                    disabled={isMutating}
                    className="px-3 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    Sync Active Worksheet
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setComplianceViewMode('grid')}
                className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  complianceViewMode === 'grid'
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Data Grid
              </button>
              {activeDatasetMeta?.key === 'ampSccmsQueue' && (
                <button
                  type="button"
                  onClick={() => setComplianceViewMode('googleSheet')}
                  className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    complianceViewMode === 'googleSheet'
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Google Sheet (gid=0)
                </button>
              )}
              <button
                type="button"
                onClick={() => setComplianceViewMode('errors')}
                aria-label={
                  errorBadgeCount > 0
                    ? `Errors tab, ${errorBadgeCount} attachment errors detected`
                    : 'Errors tab, 0 errors'
                }
                className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  complianceViewMode === 'errors'
                    ? 'bg-rose-700 text-white'
                    : errorBadgeCount > 0
                    ? 'bg-rose-50 text-rose-800 hover:bg-rose-100'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {errorBadgeCount > 0 ? (
                  <Bell className="w-3 h-3 shrink-0" />
                ) : (
                  <AlertCircle className="w-3 h-3 shrink-0" />
                )}
                <span>Errors</span>
                <span
                  className={`px-1.5 py-0.2 rounded font-mono text-[10px] tabular-nums ${
                    complianceViewMode === 'errors'
                      ? 'bg-rose-900 text-white'
                      : errorBadgeCount > 0
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {errorBadgeCount}
                </span>
              </button>
            </div>
            {activeDatasetMeta?.key === 'ampSccmsQueue' && (
              <a
                href={COMPLIANCE_REVIEW_SPREADSHEET_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 rounded-md text-[11px] font-bold bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 whitespace-nowrap shrink-0"
              >
                Open Sheet ↗
              </a>
            )}
            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap shrink-0">
              {canWriteRemote
                ? 'Two-Way Synced Google Workbook'
                : 'Portal Live Data (Google Sheet Read-Only)'}
            </span>
          </div>
        </div>

        {/* Grid Toolbar (hidden on Errors tab) */}
        {complianceViewMode !== 'errors' && (
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Filter rows in "${activeTabTitle}"...`}
                className="w-full max-w-xs px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px] font-semibold">
                {(['all', 'green', 'yellow', 'red'] as const).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => setToneFilter(tone)}
                    className={`px-2 py-1 rounded-md capitalize transition-colors ${
                      toneFilter === tone
                        ? tone === 'green'
                          ? 'bg-emerald-600 text-white'
                          : tone === 'yellow'
                          ? 'bg-amber-500 text-white'
                          : tone === 'red'
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tone}
                  </button>
                ))}
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
                {filteredRows.filter((r) => !r.isPlaceholder).length} row(s)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isPortalFallback && (
                <button
                  type="button"
                  onClick={() =>
                    activeTabTitle &&
                    loadRemoteTabRows(reqCtx, spreadsheet.spreadsheetId, activeTabTitle)
                  }
                  disabled={isLoadingRows}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg whitespace-nowrap shrink-0"
                >
                  {isLoadingRows ? 'Refreshing...' : 'Refresh'}
                </button>
              )}
              {dataRows.some((r) => !r.isPlaceholder) &&
                (activeTabTitle.toLowerCase().includes('profile') ||
                  activeTabTitle.toLowerCase().includes('checklist')) && (
                  <button
                    type="button"
                    onClick={requestImportActiveTabToPortal}
                    disabled={isMutating}
                    className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg whitespace-nowrap shrink-0"
                  >
                    Import Tab into Portal
                  </button>
                )}
            </div>
          </div>
        )}

        {/* Data Table, Live Google Sheet Embed, or Errors Tab */}
        {complianceViewMode === 'errors' ? (
          <div className="rounded-b-xl overflow-hidden">
            <ReportErrorsTabPanel
              items={missingAttachmentItems}
              systemNotice={apiError ? { type: 'error', text: apiError } : null}
              onDismissSystemNotice={() => setApiError(null)}
              maxHeightClass="max-h-[520px]"
            />
          </div>
        ) : activeDatasetMeta?.key === 'ampSccmsQueue' && complianceViewMode === 'googleSheet' ? (
          <div className="rounded-b-xl overflow-hidden bg-white">
            <iframe
              src={COMPLIANCE_REVIEW_SPREADSHEET_EMBED_URL}
              title="AMP SCCMS Compliance Review Google Sheet"
              className="w-full h-[560px] border-0"
            />
          </div>
        ) : isLoadingRows ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-10 bg-slate-100 rounded animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[520px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                <tr>
                  <th className="py-2.5 px-3 font-mono text-[11px] font-semibold text-slate-500 border-r border-slate-200 text-right w-12">
                    #
                  </th>
                  {headers.map((header, idx) => (
                    <th
                      key={idx}
                      className="py-2.5 px-3 font-semibold text-slate-700 whitespace-nowrap border-r border-slate-200/70"
                    >
                      {header}
                    </th>
                  ))}
                  {onOpenFile && (
                    <th className="py-2.5 px-3 font-semibold text-slate-700 text-right whitespace-nowrap">
                      In-Portal View
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={headers.length + (onOpenFile ? 2 : 1)}
                      className="py-8 px-4 text-center text-slate-500"
                    >
                      No rows match current filters.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr
                      key={row.rowNumber1Based}
                      className={`${ROW_TONE_CLASSES[row.rowTone]} transition-colors`}
                    >
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500 border-r border-slate-200 text-right">
                        {row.rowNumber1Based - 1}
                      </td>
                      {row.cells.map((cell, cIdx) => {
                        const headerLabel = headers[cIdx] || '';
                        const headerLower = headerLabel.toLowerCase();
                        const parsedLink = parseSpreadsheetHyperlink(cell);
                        const displayCell = parsedLink.displayText || cell;
                        const cellTone = row.isPlaceholder
                          ? 'neutral'
                          : classifyCellTone(headerLabel, displayCell);
                        const isHighlightedCol = cellTone !== 'neutral';
                        const isComplianceQueue = activeDatasetMeta?.key === 'ampSccmsQueue';
                        const isStatusSelectCell =
                          isComplianceQueue &&
                          !row.isPlaceholder &&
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
                          !row.isPlaceholder &&
                          isAttachmentColumn &&
                          Boolean(resolvedCellFileId) &&
                          Boolean(onOpenFile);

                        return (
                          <td
                            key={cIdx}
                            className={`py-2.5 px-3 max-w-[260px] truncate border-r border-slate-300/60 ${
                              isHighlightedCol
                                ? CELL_TONE_CLASSES[cellTone]
                                : 'text-slate-900'
                            }`}
                            title={displayCell || cell}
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
                                className="text-indigo-800 hover:text-indigo-950 font-semibold underline underline-offset-2 truncate max-w-full"
                              >
                                {displayCell || row.attachments[0]?.label || 'Open Packet'}
                              </button>
                            ) : isHighlightedCol ? (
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
                      {onOpenFile && (
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1 max-w-[260px]">
                            {(row.attachments.length > 0 || row.fileId) ? (
                              <button
                                type="button"
                                onClick={() => onOpenFile(row.attachments[0]?.id || row.fileId)}
                                title={row.attachments[0]?.label || 'Complete Packet PDF'}
                                className="px-2.5 py-1 text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded shadow-2xs"
                              >
                                View Complete Packet
                              </button>
                            ) : null}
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

      {/* Confirmation Dialog */}
      {pendingConfirm && (
        <div
          className="fixed inset-0 bg-slate-950/70 flex items-center justify-center p-4 z-[7000]"
          onClick={() => !isMutating && setPendingConfirm(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl shadow-2xl max-w-md w-full overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                {pendingConfirm.title}
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                {pendingConfirm.description}
              </p>
            </div>
            <div className="px-5 py-4 bg-slate-50 space-y-1.5">
              {pendingConfirm.affectedSummary.map((line, idx) => (
                <p
                  key={idx}
                  className="text-xs font-mono text-slate-700 truncate"
                  title={line}
                >
                  • {line}
                </p>
              ))}
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                disabled={isMutating}
                onClick={() => setPendingConfirm(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isMutating}
                onClick={runConfirmedAction}
                className={`px-4 py-2 text-xs font-semibold text-white rounded-lg disabled:opacity-50 ${
                  pendingConfirm.tone === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                {isMutating ? 'Applying...' : pendingConfirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SheetsDataManager;
