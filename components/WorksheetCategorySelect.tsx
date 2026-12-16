import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Check,
  CheckSquare,
  ChevronDown,
  ClipboardList,
  Clock,
  CreditCard,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  LayoutList,
  Receipt,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { AppState } from '../types';
import {
  PORTAL_DATASET_META,
  PORTAL_WORKSHEET_CATEGORIES,
  PortalDatasetKey,
  SheetTabInfo,
  WorksheetCategoryId,
  WorksheetIconKey,
  serializePortalDatasetToRows,
} from '../services/sheetsService';

interface WorksheetCategorySelectProps {
  state: AppState;
  activeDataset: PortalDatasetKey;
  activeTabTitle?: string;
  onSelectDataset: (datasetKey: PortalDatasetKey, tabTitle: string) => void;
  remoteTabs?: SheetTabInfo[];
  onSelectRemoteTab?: (tabTitle: string) => void;
  canWriteRemote?: boolean;
  isMutating?: boolean;
  onSyncDatasetToTab?: (datasetKey: PortalDatasetKey) => void;
  className?: string;
}

const ICON_COMPONENTS: Record<WorksheetIconKey, React.FC<{ className?: string }>> = {
  'clipboard-list': ClipboardList,
  'file-check': FileCheck2,
  'check-square': CheckSquare,
  'layout-list': LayoutList,
  'file-text': FileText,
  users: Users,
  clock: Clock,
  'alert-triangle': AlertTriangle,
  receipt: Receipt,
  'user-plus': UserPlus,
  'shield-check': ShieldCheck,
  'folder-kanban': FolderKanban,
  briefcase: Briefcase,
  'credit-card': CreditCard,
};

const CATEGORY_ACCENTS: Record<WorksheetCategoryId, { badge: string; iconBox: string }> = {
  compliance: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    iconBox: 'bg-emerald-100 text-emerald-700',
  },
  applications: {
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    iconBox: 'bg-indigo-100 text-indigo-700',
  },
  operations: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    iconBox: 'bg-amber-100 text-amber-700',
  },
  billing: {
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
    iconBox: 'bg-sky-100 text-sky-700',
  },
};

export function renderWorksheetIcon(iconKey: WorksheetIconKey, className = 'w-4 h-4') {
  const IconComp = ICON_COMPONENTS[iconKey] || FileSpreadsheet;
  return <IconComp className={className} />;
}

const WorksheetCategorySelect: React.FC<WorksheetCategorySelectProps> = ({
  state,
  activeDataset,
  activeTabTitle,
  onSelectDataset,
  remoteTabs,
  onSelectRemoteTab,
  canWriteRemote = false,
  isMutating = false,
  onSyncDatasetToTab,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'all' | WorksheetCategoryId>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const visibleDatasetMeta = useMemo(
    () => PORTAL_DATASET_META.filter((m) => !m.hiddenFromSelector),
    []
  );

  const countsByKey = useMemo(() => {
    const map = new Map<PortalDatasetKey, number>();
    for (const meta of visibleDatasetMeta) {
      const serialized = serializePortalDatasetToRows(meta.key, state);
      const firstCell = (serialized[1]?.[0] || '').trim();
      const count =
        serialized.length <= 1 ||
        firstCell === 'No pending or review items' ||
        firstCell === 'No time clock entries recorded'
          ? 0
          : serialized.length - 1;
      map.set(meta.key, count);
    }
    return map;
  }, [state, visibleDatasetMeta]);

  const activeMeta = useMemo(() => {
    if (activeTabTitle) {
      const byTitle = visibleDatasetMeta.find(
        (m) => m.defaultTabTitle.toLowerCase() === activeTabTitle.trim().toLowerCase()
      );
      if (byTitle) return byTitle;
    }
    return (
      visibleDatasetMeta.find((m) => m.key === activeDataset) ||
      visibleDatasetMeta[0] ||
      PORTAL_DATASET_META[0]
    );
  }, [activeDataset, activeTabTitle, visibleDatasetMeta]);

  const isCustomRemoteTab = useMemo(() => {
    if (!activeTabTitle) return false;
    return !visibleDatasetMeta.some(
      (m) => m.defaultTabTitle.toLowerCase() === activeTabTitle.trim().toLowerCase()
    );
  }, [activeTabTitle, visibleDatasetMeta]);

  const activeCategory = useMemo(
    () =>
      PORTAL_WORKSHEET_CATEGORIES.find((c) => c.id === activeMeta.category) ||
      PORTAL_WORKSHEET_CATEGORIES[0],
    [activeMeta.category]
  );

  const extraRemoteTabs = useMemo(() => {
    if (!remoteTabs || remoteTabs.length === 0) return [];
    const knownTitles = new Set(
      PORTAL_DATASET_META.map((m) => m.defaultTabTitle.toLowerCase())
    );
    return remoteTabs.filter((t) => !knownTitles.has(t.title.trim().toLowerCase()));
  }, [remoteTabs]);

  const categoriesWithItems = useMemo(
    () =>
      PORTAL_WORKSHEET_CATEGORIES.filter((cat) =>
        visibleDatasetMeta.some((m) => m.category === cat.id)
      ),
    [visibleDatasetMeta]
  );

  const visibleCategories = useMemo(() => {
    if (categoryFilter === 'all') return categoriesWithItems;
    return categoriesWithItems.filter((c) => c.id === categoryFilter);
  }, [categoriesWithItems, categoryFilter]);

  const activeCount = countsByKey.get(activeMeta.key) ?? 0;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full sm:w-auto min-w-[300px] max-w-full bg-white hover:bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-left flex items-center justify-between gap-3 shadow-2xs transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-600"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
              isCustomRemoteTab
                ? 'bg-slate-100 text-slate-700'
                : CATEGORY_ACCENTS[activeMeta.category].iconBox
            }`}
          >
            {isCustomRemoteTab ? (
              <FileSpreadsheet className="w-4 h-4" />
            ) : (
              renderWorksheetIcon(activeMeta.icon, 'w-4 h-4')
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                  isCustomRemoteTab
                    ? 'bg-slate-100 text-slate-700 border-slate-200'
                    : CATEGORY_ACCENTS[activeMeta.category].badge
                }`}
              >
                {!isCustomRemoteTab && renderWorksheetIcon(activeCategory.icon, 'w-2.5 h-2.5')}
                <span>{isCustomRemoteTab ? 'Remote Sheet Tab' : activeCategory.label}</span>
              </span>
              {!isCustomRemoteTab && (
                <span className="text-[10px] font-mono font-bold tabular-nums text-slate-500">
                  {activeCount} row{activeCount === 1 ? '' : 's'}
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-900 truncate mt-0.5">
              {isCustomRemoteTab ? activeTabTitle : activeMeta.defaultTabTitle}
            </p>
          </div>
        </div>

        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 mt-1.5 w-[min(92vw,440px)] bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden"
        >
          {/* Category Filter Strip */}
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                categoryFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              All Categories
            </button>
            {categoriesWithItems.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors ${
                    active
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {renderWorksheetIcon(cat.icon, 'w-3 h-3')}
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Grouped Worksheet Options */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
            {visibleCategories.map((cat) => {
              const items = visibleDatasetMeta.filter((m) => m.category === cat.id);
              const accent = CATEGORY_ACCENTS[cat.id];
              return (
                <div key={cat.id} className="py-1.5">
                  <div className="px-3 py-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      {renderWorksheetIcon(cat.icon, 'w-3.5 h-3.5 text-slate-600')}
                      <span>{cat.label}</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {items.length} sheet{items.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="px-1.5 space-y-0.5">
                    {items.map((item) => {
                      const isSelected =
                        !isCustomRemoteTab && item.key === activeMeta.key;
                      const count = countsByKey.get(item.key) ?? 0;
                      return (
                        <div
                          key={item.key}
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            onSelectDataset(item.key, item.defaultTabTitle);
                            setIsOpen(false);
                          }}
                          className={`px-2.5 py-2 rounded-lg cursor-pointer flex items-center justify-between gap-2.5 transition-colors ${
                            isSelected
                              ? 'bg-emerald-50 text-slate-900 border border-emerald-200'
                              : 'hover:bg-slate-50 text-slate-800 border border-transparent'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div
                              className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${accent.iconBox}`}
                            >
                              {renderWorksheetIcon(item.icon, 'w-3.5 h-3.5')}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-900 truncate">
                                  {item.defaultTabTitle}
                                </span>
                                {isSelected && (
                                  <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 line-clamp-1">
                                {item.description}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {canWriteRemote && onSyncDatasetToTab && (
                              <button
                                type="button"
                                disabled={isMutating}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setIsOpen(false);
                                  onSyncDatasetToTab(item.key);
                                }}
                                className="px-2 py-0.5 text-[10px] font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded disabled:opacity-50"
                              >
                                Sync
                              </button>
                            )}
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold tabular-nums ${
                                isSelected
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-slate-100 text-slate-700 border border-slate-200'
                              }`}
                            >
                              {count}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {categoryFilter === 'all' && extraRemoteTabs.length > 0 && onSelectRemoteTab && (
              <div className="py-1.5">
                <div className="px-3 py-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-slate-600" />
                    <span>Connected Sheet Tabs</span>
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {extraRemoteTabs.length}
                  </span>
                </div>
                <div className="px-1.5 space-y-0.5">
                  {extraRemoteTabs.map((tab) => {
                    const isSelected =
                      activeTabTitle?.trim().toLowerCase() === tab.title.trim().toLowerCase();
                    return (
                      <button
                        key={tab.sheetId}
                        type="button"
                        onClick={() => {
                          onSelectRemoteTab(tab.title);
                          setIsOpen(false);
                        }}
                        className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors ${
                          isSelected
                            ? 'bg-emerald-50 border border-emerald-200'
                            : 'hover:bg-slate-50 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {tab.title}
                          </span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WorksheetCategorySelect;
