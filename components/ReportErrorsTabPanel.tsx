import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  FileWarning,
  Search,
} from 'lucide-react';
import { MissingAttachmentNotice } from '../services/sheetsService';

interface ReportErrorsTabPanelProps {
  items: MissingAttachmentNotice[];
  systemNotice?: { type: 'warning' | 'error'; text: string } | null;
  onDismissSystemNotice?: () => void;
  onInspectRecord?: (refId: string, item: MissingAttachmentNotice) => void;
  maxHeightClass?: string;
}

const SOURCE_LABELS: Record<MissingAttachmentNotice['source'], string> = {
  profile: 'Client Profile',
  document: 'Compliance Document',
  sheet: 'Sheet Import Row',
};

function formatDateDisplay(raw?: string): string {
  if (!raw) return '—';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

const ReportErrorsTabPanel: React.FC<ReportErrorsTabPanelProps> = ({
  items,
  systemNotice,
  onDismissSystemNotice,
  onInspectRecord,
  maxHeightClass = 'max-h-[520px]',
}) => {
  const [query, setQuery] = useState('');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      [
        item.refId,
        item.clientName,
        item.propertyName,
        item.unitNumber,
        item.recordStatus,
        item.errorCode,
        item.errorDetail,
        item.remediation,
        SOURCE_LABELS[item.source],
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }, [items, query]);

  const totalCount = items.length + (systemNotice ? 1 : 0);

  return (
    <div className="bg-white flex flex-col">
      {/* Errors Summary Header & Search */}
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          {totalCount > 0 ? (
            <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
              <FileWarning className="w-4 h-4 text-rose-700" />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Report Exclusion &amp; Attachment Errors
              </h3>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-mono font-bold tabular-nums whitespace-nowrap shrink-0 ${
                  totalCount > 0
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                {totalCount > 0 ? (
                  <>
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span>
                      {totalCount} {totalCount === 1 ? 'Error' : 'Errors'}
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>0 Errors</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Records without an associated Complete Packet PDF attachment are excluded from report tables until a packet is attached.
            </p>
          </div>
        </div>

        <div className="relative min-w-[220px] sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by File #, client, or error..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
        </div>
      </div>

      {/* Optional Transfer / Sync System Error inside Errors Tab */}
      {systemNotice && (
        <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-3 text-xs text-amber-950">
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="font-bold">Sync / Transfer Notice: </span>
              <span>{systemNotice.text}</span>
            </div>
          </div>
          {onDismissSystemNotice && (
            <button
              type="button"
              onClick={onDismissSystemNotice}
              className="px-2 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 rounded whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Detailed Error Records Table */}
      {items.length === 0 ? (
        <div className="py-12 px-6 text-center">
          <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto mb-2.5" />
          <p className="text-sm font-bold text-slate-900">
            No packet or attachment errors detected
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            All client profiles and compliance records currently have a verified Complete Packet PDF linked in File Manager.
          </p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-10 px-6 text-center text-xs text-slate-500">
          No error records match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className={`overflow-auto ${maxHeightClass}`}>
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-200 sticky top-0 z-10">
              <tr>
                <th className="py-2.5 px-3 font-mono text-[11px] font-bold border-r border-slate-200 text-right w-10">
                  #
                </th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap border-r border-slate-200">
                  Record ID
                </th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap border-r border-slate-200">
                  Client &amp; Property
                </th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap border-r border-slate-200">
                  Source &amp; Status
                </th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap border-r border-slate-200">
                  Error Type
                </th>
                <th className="py-2.5 px-3 font-bold border-r border-slate-200">
                  Error Details &amp; Resolution
                </th>
                {onInspectRecord && (
                  <th className="py-2.5 px-3 font-bold text-right whitespace-nowrap">
                    Action
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredItems.map((item, idx) => (
                <tr key={item.id} className="hover:bg-rose-50/40 transition-colors align-top">
                  <td className="py-3 px-3 font-mono tabular-nums text-slate-500 border-r border-slate-200 text-right">
                    {idx + 1}
                  </td>
                  <td className="py-3 px-3 border-r border-slate-200 whitespace-nowrap">
                    <div className="font-mono font-bold text-slate-900">
                      {item.refId}
                    </div>
                    {item.expectedPacketRef && (
                      <div
                        className="text-[11px] font-mono text-slate-500 mt-0.5 max-w-[150px] truncate"
                        title={`Missing file ref: ${item.expectedPacketRef}`}
                      >
                        Ref: {item.expectedPacketRef}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 border-r border-slate-200 min-w-[160px]">
                    <div className="font-semibold text-slate-900">
                      {item.clientName}
                    </div>
                    {(item.propertyName || item.unitNumber) && (
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {[
                          item.propertyName,
                          item.unitNumber ? `Unit ${item.unitNumber}` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 border-r border-slate-200 whitespace-nowrap">
                    <div className="font-semibold text-slate-800">
                      {SOURCE_LABELS[item.source]}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {item.recordStatus || 'Pending'}
                      {item.submittedAt ? ` · ${formatDateDisplay(item.submittedAt)}` : ''}
                    </div>
                  </td>
                  <td className="py-3 px-3 border-r border-slate-200 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-bold">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>{item.alertMessage}</span>
                    </span>
                    <div className="text-[10px] font-mono text-rose-700 mt-1">
                      {item.errorCode || 'ERR_MISSING_PACKET_PDF'}
                    </div>
                  </td>
                  <td className="py-3 px-3 border-r border-slate-200 min-w-[260px] max-w-md space-y-1">
                    <p className="text-slate-800 leading-relaxed">
                      {item.errorDetail ||
                        'Records without an associated Complete Packet PDF attachment are hidden from report tables until a packet is attached.'}
                    </p>
                    {item.remediation && (
                      <p className="text-[11px] text-slate-600">
                        <span className="font-semibold text-slate-700">Resolution: </span>
                        {item.remediation}
                      </p>
                    )}
                  </td>
                  {onInspectRecord && (
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectRecord(item.refId, item)}
                        className="px-2.5 py-1 text-[11px] font-bold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <FileText className="w-3 h-3 shrink-0" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ReportErrorsTabPanel;
