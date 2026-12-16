export interface PaymentStandardEvaluation {
  bedroomKey: '0' | '1' | '2' | '3' | '4' | '5' | '6';
  bedroomLabel: string;
  monthlyStandard: number;
  annualStandard: number;
  monthlyIncome: number;
  annualIncome: number;
  isOverIncome: boolean;
  overIncomeComment: string;
}

// HCHA Payment Standard - Effective November 1, 2026 (100% Percentile)
export const PAYMENT_STANDARDS_NOV_2026: Record<'0' | '1' | '2' | '3' | '4' | '5' | '6', number> = {
  '0': 1233,
  '1': 1261,
  '2': 1497,
  '3': 2017,
  '4': 2639,
  '5': 3035,
  '6': 3431,
};

export const PAYMENT_STANDARDS_TABLE = [
  { bedrooms: '0', label: '0 bd', monthly: 1233, annual: 1233 * 12 },
  { bedrooms: '1', label: '1 bd', monthly: 1261, annual: 1261 * 12 },
  { bedrooms: '2', label: '2 bd', monthly: 1497, annual: 1497 * 12 },
  { bedrooms: '3', label: '3 bd', monthly: 2017, annual: 2017 * 12 },
  { bedrooms: '4', label: '4 bd', monthly: 2639, annual: 2639 * 12 },
  { bedrooms: '5', label: '5 bd', monthly: 3035, annual: 3035 * 12 },
  { bedrooms: '6', label: '6 bd', monthly: 3431, annual: 3431 * 12 },
] as const;

export function normalizeBedroomKey(bedroomsRaw: unknown): '0' | '1' | '2' | '3' | '4' | '5' | '6' {
  const digits = String(bedroomsRaw ?? '').replace(/\D/g, '');
  const parsed = digits === '' ? 1 : Number(digits);
  if (!Number.isFinite(parsed) || parsed <= 0) return '0';
  if (parsed >= 6) return '6';
  return String(Math.floor(parsed)) as '0' | '1' | '2' | '3' | '4' | '5' | '6';
}

export function evaluatePaymentStandardIncome(
  annualIncomeRaw: unknown,
  bedroomsRaw: unknown,
  currentIncomeLimitRaw?: unknown
): PaymentStandardEvaluation {
  const annualIncome = Math.max(0, Number(annualIncomeRaw) || 0);
  const monthlyIncome = annualIncome / 12;
  const bedroomKey = normalizeBedroomKey(bedroomsRaw);
  const bedroomLabel = `${bedroomKey} bd`;
  const monthlyStandard = PAYMENT_STANDARDS_NOV_2026[bedroomKey];
  const annualStandard = monthlyStandard * 12;
  const currentIncomeLimit = Math.max(0, Number(currentIncomeLimitRaw) || 0);

  const exceedsPaymentStandard = annualIncome > annualStandard || monthlyIncome > monthlyStandard;
  const exceedsProgramLimit = currentIncomeLimit > 0 && annualIncome > currentIncomeLimit;
  const isOverIncome = exceedsPaymentStandard || exceedsProgramLimit;

  let overIncomeComment = '';
  if (isOverIncome) {
    const parts: string[] = [];
    if (exceedsPaymentStandard) {
      parts.push(
        `Income $${annualIncome.toLocaleString('en-US', { maximumFractionDigits: 2 })}/yr ($${monthlyIncome.toLocaleString('en-US', { maximumFractionDigits: 2 })}/mo) exceeds ${bedroomLabel} Payment Standard of $${monthlyStandard.toLocaleString('en-US')}/mo ($${annualStandard.toLocaleString('en-US')}/yr)`
      );
    }
    if (exceedsProgramLimit) {
      parts.push(
        `exceeds program income limit ($${currentIncomeLimit.toLocaleString('en-US')}/yr)`
      );
    }
    overIncomeComment = `OVER INCOME: ${parts.join(' and ')}`;
  }

  return {
    bedroomKey,
    bedroomLabel,
    monthlyStandard,
    annualStandard,
    monthlyIncome,
    annualIncome,
    isOverIncome,
    overIncomeComment,
  };
}
