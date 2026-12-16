import React from 'react';
import type { PortalDatasetKey } from '../services/sheetsService';

interface WorksheetCategoryVisual {
  bg: string;
  text: string;
  border: string;
  accentHex: string;
  shortLabel: string;
}

export const WORKSHEET_CATEGORY_VISUALS: Record<PortalDatasetKey, WorksheetCategoryVisual> = {
  complianceDocs: {
    bg: 'bg-amber-100',
    text: 'text-amber-800',
    border: 'border-amber-300',
    accentHex: '#D97706',
    shortLabel: 'Compliance Review',
  },
  applicationOverview: {
    bg: 'bg-indigo-100',
    text: 'text-indigo-800',
    border: 'border-indigo-300',
    accentHex: '#4338CA',
    shortLabel: 'Applications',
  },
  generatedDocuments: {
    bg: 'bg-sky-100',
    text: 'text-sky-800',
    border: 'border-sky-300',
    accentHex: '#0284C7',
    shortLabel: 'Documents & PDFs',
  },
  clientProfiles: {
    bg: 'bg-teal-100',
    text: 'text-teal-800',
    border: 'border-teal-300',
    accentHex: '#0F766E',
    shortLabel: 'Client Profiles',
  },
  invoices: {
    bg: 'bg-emerald-100',
    text: 'text-emerald-800',
    border: 'border-emerald-300',
    accentHex: '#059669',
    shortLabel: 'Open Invoices',
  },
  workLogs: {
    bg: 'bg-lime-100',
    text: 'text-lime-800',
    border: 'border-lime-300',
    accentHex: '#4D7C0F',
    shortLabel: 'Work Logs',
  },
  weeklyActivity: {
    bg: 'bg-violet-100',
    text: 'text-violet-800',
    border: 'border-violet-300',
    accentHex: '#6D28D9',
    shortLabel: 'Weekly Activity',
  },
  directivesSignatures: {
    bg: 'bg-cyan-100',
    text: 'text-cyan-800',
    border: 'border-cyan-300',
    accentHex: '#0E7490',
    shortLabel: 'Directives & Signs',
  },
  irReports: {
    bg: 'bg-rose-100',
    text: 'text-rose-800',
    border: 'border-rose-300',
    accentHex: '#E11D48',
    shortLabel: 'IR Reports',
  },
  checklistItems: {
    bg: 'bg-slate-200',
    text: 'text-slate-800',
    border: 'border-slate-300',
    accentHex: '#334155',
    shortLabel: 'Checklist Config',
  },
  leads: {
    bg: 'bg-orange-100',
    text: 'text-orange-800',
    border: 'border-orange-300',
    accentHex: '#C2410C',
    shortLabel: 'Leads & Intake',
  },
};

export const WorksheetCategoryIcon: React.FC<{
  datasetKey: PortalDatasetKey;
  size?: 'xs' | 'sm' | 'md';
}> = ({ datasetKey, size = 'sm' }) => {
  const visual = WORKSHEET_CATEGORY_VISUALS[datasetKey] || WORKSHEET_CATEGORY_VISUALS.applicationOverview;
  const boxSize =
    size === 'xs' ? 'w-4 h-4 rounded' : size === 'md' ? 'w-7 h-7 rounded-md' : 'w-5 h-5 rounded';
  const svgSize = size === 'xs' ? 'w-2.5 h-2.5' : size === 'md' ? 'w-4 h-4' : 'w-3 h-3';

  const renderGlyph = () => {
    switch (datasetKey) {
      case 'complianceDocs':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={svgSize}>
            <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" strokeLinejoin="round" />
            <path d="M9.5 12.5l1.7 1.7 3.5-3.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      case 'applicationOverview':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={svgSize}>
            <rect x="4" y="3" width="16" height="18" rx="2" />
            <path d="M8 8h8M8 12h8M8 16h5" strokeLinecap="round" />
          </svg>
        );
      case 'generatedDocuments':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={svgSize}>
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <path d="M14 2v6h6M9 14h6M9 17h4" strokeLinecap="round" />
          </svg>
        );
      case 'clientProfiles':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={svgSize}>
            <circle cx="9" cy="8" r="3.5" />
            <path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5" strokeLinecap="round" />
            <circle cx="17.5" cy="9.5" r="2.5" />
            <path d="M17.5 14.5c2 0 3.5 1.1 3.5 3.5" strokeLinecap="round" />
          </svg>
        );
      case 'invoices':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={svgSize}>
            <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z" strokeLinejoin="round" />
            <path d="M12 7v8M14.5 9.2c0-1-1.1-1.7-2.5-1.7s-2.5.7-2.5 1.7 1.1 1.6 2.5 1.8 2.5.8 2.5 1.8-1.1 1.7-2.5 1.7-2.5-.7-2.5-1.7" strokeLinecap="round" />
          </svg>
        );
      case 'workLogs':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={svgSize}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3.5 2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      case 'weeklyActivity':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={svgSize}>
            <rect x="3" y="4" width="18" height="17" rx="2" />
            <path d="M8 2v4M16 2v4M3 10h18M8 15l2.5 2.5L16 13" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      case 'directivesSignatures':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={svgSize}>
            <path d="M16.5 3.5a2.1 2.1 0 013 3L8 18l-4 1 1-4 11.5-11.5z" strokeLinejoin="round" />
            <path d="M4 21h16" strokeLinecap="round" />
          </svg>
        );
      case 'irReports':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={svgSize}>
            <path d="M12 3L2 20h20L12 3z" strokeLinejoin="round" />
            <path d="M12 9v5M12 17.5h.01" strokeLinecap="round" />
          </svg>
        );
      case 'checklistItems':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={svgSize}>
            <path d="M4 7l2 2 3-3M12 7h8M4 13l2 2 3-3M12 13h8M4 19l2 2 3-3M12 19h8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      case 'leads':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={svgSize}>
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M20 8v6M17 11h6" strokeLinecap="round" />
          </svg>
        );
    }
  };

  return (
    <span
      className={`inline-flex items-center justify-center border shrink-0 ${boxSize} ${visual.bg} ${visual.text} ${visual.border}`}
      aria-hidden="true"
    >
      {renderGlyph()}
    </span>
  );
};

/**
 * Small crisp visual emblem representing "In Review — Current Compliance Review"
 */
export const InReviewEmblem: React.FC<{ label?: string; compact?: boolean }> = ({
  label = 'In Review',
  compact = false,
}) => (
  <span
    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-amber-400 bg-amber-100 text-amber-950 font-bold text-[10px] whitespace-nowrap shrink-0 shadow-2xs"
    title="Current Compliance Review — Active In-Review File"
  >
    <svg
      viewBox="0 0 20 20"
      className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="11" height="14" rx="1.8" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.5" />
      <path d="M4.5 6h6M4.5 9h4.5M4.5 12h3" stroke="#92400E" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="13.5" cy="13.5" r="4" fill="#F59E0B" stroke="#78350F" strokeWidth="1.4" />
      <path d="M13.5 11.7v2l1.2.8" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
    <span>{label}</span>
  </span>
);
