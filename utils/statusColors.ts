export type TrafficTone = 'green' | 'yellow' | 'red' | 'neutral';

export const ROW_TONE_CLASSES: Record<TrafficTone, string> = {
  green: 'bg-emerald-100/90 hover:bg-emerald-200/75 text-emerald-950 border-l-4 border-l-emerald-600',
  yellow: 'bg-amber-100/90 hover:bg-amber-200/75 text-amber-950 border-l-4 border-l-amber-500',
  red: 'bg-rose-100/90 hover:bg-rose-200/75 text-rose-950 border-l-4 border-l-rose-600',
  neutral: 'bg-white hover:bg-slate-50 text-slate-800 border-l-4 border-l-transparent',
};

export const CELL_TONE_CLASSES: Record<TrafficTone, string> = {
  green: 'text-emerald-950 font-semibold',
  yellow: 'text-amber-950 font-semibold',
  red: 'text-rose-950 font-bold',
  neutral: 'text-slate-700',
};

export const BADGE_TONE_CLASSES: Record<TrafficTone, string> = {
  green: 'bg-emerald-100 text-emerald-800 border border-emerald-300',
  yellow: 'bg-amber-100 text-amber-800 border border-amber-300',
  red: 'bg-rose-100 text-rose-800 border border-rose-300',
  neutral: 'bg-slate-100 text-slate-700 border border-slate-200',
};

export const DOT_TONE_CLASSES: Record<TrafficTone, string> = {
  green: 'bg-emerald-500',
  yellow: 'bg-amber-500',
  red: 'bg-rose-500',
  neutral: 'bg-slate-300',
};

export const TONE_LABELS: Record<TrafficTone, string> = {
  green: 'Approved / Complete / Compliant',
  yellow: 'Pending / In Review / Action Needed',
  red: 'Denied / Over-Limit / Missing / Cancelled',
  neutral: 'Standard Entry',
};

export function classifyStatusTone(rawValue: string | undefined | null): TrafficTone {
  const val = String(rawValue || '').trim().toLowerCase();
  if (!val) return 'neutral';

  // Red: Denied, overdue, rejected, cancelled, over-limit, missing, non-compliant
  if (
    /\b(denied|reject|rejected|not eligible|ineligible|overdue|cancel|cancelled|canceled|inactive|removed|archived|over income|over-income|exceed|exceeds|missing|urgent|fail|failed|error|suspended|flag|flagged|missing clock-out)\b/.test(
      val
    )
  ) {
    return 'red';
  }

  // Green: Approved, eligible, active, paid, signed, compliant, complete
  if (
    /\b(approved|eligible|paid|completed|completed shift|complete|verified|active|all signed|signed|within limit|within rent limit|compliant|accepted|resolved|closed|passed|yes \(complete\))\b/.test(
      val
    )
  ) {
    return 'green';
  }

  // Yellow: Pending, in review, awaiting corrections, submitted, in progress, new, prospect, draft, clocked in
  if (
    /\b(pending|review|awaiting|correction|corrections|submitted|in progress|progress|new|prospect|contacted|needs signature|sent|warning|interim|recertification|initial|draft|partial|action needed|open|clocked in)\b/.test(
      val
    )
  ) {
    return 'yellow';
  }

  return 'neutral';
}

export function classifyCellTone(
  header: string | undefined,
  rawValue: string | undefined | null
): TrafficTone {
  const h = String(header || '').trim().toLowerCase();
  const v = String(rawValue || '').trim().toLowerCase();
  if (!v) return 'neutral';

  if (h.includes('submission type')) {
    return 'neutral';
  }

  if (h.includes('over income') || h.includes('over-income')) {
    if (v.startsWith('yes') || v.includes('over')) return 'red';
    if (v.startsWith('no') || v.includes('within') || v.includes('eligible')) return 'green';
  }

  if (h.includes('income vs') || h.includes('rent vs') || h.includes('limit stat')) {
    if (v.includes('exceed') || v.includes('over')) return 'red';
    if (v.includes('near') || v.includes('caution')) return 'yellow';
    if (v.includes('within') || v.includes('ok') || v.includes('pass')) return 'green';
  }

  if (h.includes('signature')) {
    if (v.includes('signed') || v.includes('executed') || v.includes('complete')) return 'green';
    if (v.includes('pending') || v.includes('needed') || v.includes('partial')) return 'yellow';
    if (v.includes('missing') || v.includes('unsigned') || v === 'no') return 'red';
  }

  if (h.includes('attachment') && (h.includes('count') || h.includes('files'))) {
    const count = parseInt(v, 10);
    if (!Number.isNaN(count)) {
      if (count === 0) return 'red';
      if (count >= 1) return 'green';
    }
  }

  if (h.includes('submitted to compliance')) {
    if (v.startsWith('yes')) return 'green';
    if (v.startsWith('no')) return 'yellow';
  }

  if (h.includes('shift status')) {
    if (v.includes('missing') || v.includes('>12h') || v.includes('overdue')) return 'red';
    if (v.includes('clocked in') || v.includes('active')) return 'yellow';
    if (v.includes('completed')) return 'green';
  }

  if (
    h.includes('status') ||
    h.includes('decision') ||
    h.includes('eligibility') ||
    h.includes('packet') ||
    h.includes('review') ||
    h.includes('severity') ||
    h.includes('priority')
  ) {
    if (h.includes('severity') || h.includes('priority')) {
      if (v.includes('high') || v.includes('urgent') || v.includes('critical')) return 'red';
      if (v.includes('medium')) return 'yellow';
      if (v.includes('low')) return 'green';
    }
    return classifyStatusTone(v);
  }

  // Fallback check if value itself clearly carries a traffic state
  return classifyStatusTone(v);
}

export function classifyRowTone(row: string[], headers: string[]): TrafficTone {
  // 1. Primary status selection column dictates the complete row color
  for (let i = 0; i < row.length; i++) {
    const header = headers[i] || '';
    const h = header.toLowerCase();
    if (
      h === 'status' ||
      h === 'packet status' ||
      h === 'compliance decision' ||
      h === 'shift status' ||
      h === 'review status' ||
      h.includes('status')
    ) {
      const statusTone = classifyCellTone(header, row[i]);
      if (statusTone !== 'neutral') {
        return statusTone;
      }
    }
  }

  // 2. Fallback to secondary stat/decision columns when Status column is neutral/absent
  let hasRed = false;
  let hasYellow = false;
  let hasGreen = false;

  for (let i = 0; i < row.length; i++) {
    const header = headers[i] || '';
    const h = header.toLowerCase();
    const isStatCol =
      h.includes('decision') ||
      h.includes('eligibility') ||
      h.includes('over income') ||
      h.includes('over-income') ||
      h.includes('signature') ||
      h.includes('rent vs') ||
      h.includes('income vs') ||
      h.includes('submitted') ||
      h.includes('attachment');

    if (!isStatCol && i > 0) continue;

    const tone = classifyCellTone(header, row[i]);
    if (tone === 'red') hasRed = true;
    else if (tone === 'yellow') hasYellow = true;
    else if (tone === 'green') hasGreen = true;
  }

  if (hasRed) return 'red';
  if (hasYellow) return 'yellow';
  if (hasGreen) return 'green';
  return 'neutral';
}
