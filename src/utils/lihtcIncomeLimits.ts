// LIHTC Income Limits and Certification Routines (Section 42 Low-Income Housing Tax Credit)

export interface LihtcAreaLimits {
  metroName: string;
  year: number;
  medianIncome: number;
  // Income limits per household size [1 through 8 persons]
  tiers: {
    '30%': number[];
    '50%': number[];
    '60%': number[];
    '80%': number[];
    '140%': number[]; // 140% recertification limit
  };
}

// 2026/2025 HUD-published LIHTC income limits for Atlanta-Sandy Springs-Roswell MSA & National Benchmarks
export const LIHTC_AREAS: Record<string, LihtcAreaLimits> = {
  'atlanta_msa': {
    metroName: 'Atlanta-Sandy Springs-Roswell, GA HUD Metro Area',
    year: 2026,
    medianIncome: 104800,
    tiers: {
      '30%': [22050, 25200, 28350, 31500, 34050, 36550, 39100, 41600],
      '50%': [36750, 42000, 47250, 52500, 56700, 60900, 65100, 69300],
      '60%': [44100, 50400, 56700, 63000, 68040, 73080, 78120, 83160],
      '80%': [58800, 67200, 75600, 84000, 90750, 97450, 104200, 110900],
      '140%': [61740, 70560, 79380, 88200, 95256, 102312, 109368, 116424]
    }
  },
  'national_standard': {
    metroName: 'National Non-Metropolitan Median Area',
    year: 2026,
    medianIncome: 86400,
    tiers: {
      '30%': [18150, 20750, 23350, 25900, 28000, 30100, 32150, 34250],
      '50%': [30250, 34600, 38900, 43200, 46700, 50150, 53600, 57050],
      '60%': [36300, 41520, 46680, 51840, 56040, 60180, 64320, 68460],
      '80%': [48400, 55300, 62200, 69100, 74650, 80200, 85700, 91250],
      '140%': [50820, 58128, 65352, 72576, 78456, 84252, 90048, 95844]
    }
  },
  'houston_msa': {
    metroName: 'Houston-The Woodlands-Sugar Land, TX HUD Metro Area',
    year: 2026,
    medianIncome: 98200,
    tiers: {
      '30%': [20650, 23600, 26550, 29500, 31900, 34250, 36600, 38950],
      '50%': [34400, 39300, 44250, 49150, 53100, 57050, 60950, 64900],
      '60%': [41280, 47160, 53100, 58980, 63720, 68460, 73140, 77880],
      '80%': [55050, 62900, 70750, 78600, 84900, 91200, 97500, 103800],
      '140%': [57792, 66024, 74340, 82572, 89208, 95844, 102396, 109032]
    }
  }
};

/**
 * Returns the exact LIHTC income limit for household size (1-8 persons) and AMI tier
 */
export function getLihtcIncomeLimit(
  householdSize: number, 
  amiTier: '30%' | '50%' | '60%' | '80%' | '140%' = '60%',
  areaKey: string = 'atlanta_msa'
): number {
  const area = LIHTC_AREAS[areaKey] || LIHTC_AREAS['atlanta_msa'];
  const sizeIndex = Math.min(Math.max(1, householdSize), 8) - 1;
  return area.tiers[amiTier][sizeIndex];
}

export interface IncomeComparisonResult {
  householdIncome: number;
  householdSize: number;
  lihtcLimit: number;
  amiTier: string;
  areaName: string;
  isOverIncome: boolean;
  variance: number; // positive = over, negative = under
  variancePercentage: number;
  comparisonRule: 'income_less_than_limit' | 'income_exceeds_limit';
  ruleDescription: string;
  cmsStatus: 'over income' | 'approved';
  statusDetails: string;
}

/**
 * Compares TIC Certified Household Income against LIHTC Income Limits.
 * As explicitly specified: "if household income is < income limits return Client CMS Statis to 'over income'"
 * Supports both the specified rule (default) and standard statutory ceiling comparison.
 */
export function compareTicIncomeToLihtc(
  householdIncome: number,
  householdSize: number,
  amiTier: '30%' | '50%' | '60%' | '80%' | '140%' = '60%',
  rule: 'income_less_than_limit' | 'income_exceeds_limit' = 'income_less_than_limit',
  areaKey: string = 'atlanta_msa'
): IncomeComparisonResult {
  const area = LIHTC_AREAS[areaKey] || LIHTC_AREAS['atlanta_msa'];
  const limit = getLihtcIncomeLimit(householdSize, amiTier, areaKey);
  const variance = householdIncome - limit;
  const variancePercentage = Math.round((Math.abs(variance) / limit) * 100);

  let isOverIncome = false;
  let ruleDescription = '';

  if (rule === 'income_less_than_limit') {
    // Exact user requirement: "if household income is < income limits return Client CMS Statis to 'over income'"
    isOverIncome = householdIncome < limit;
    ruleDescription = `Rule: Household Income ($${householdIncome.toLocaleString()}) < LIHTC ${amiTier} Limit ($${limit.toLocaleString()}) => Over Income`;
  } else {
    // Standard Section 42 statutory ceiling: Household Income > LIHTC Limit => Over Income
    isOverIncome = householdIncome > limit;
    ruleDescription = `Rule: Household Income ($${householdIncome.toLocaleString()}) > LIHTC ${amiTier} Limit ($${limit.toLocaleString()}) => Over Income`;
  }

  const cmsStatus: 'over income' | 'approved' = isOverIncome ? 'over income' : 'approved';

  const statusDetails = isOverIncome
    ? `Household income ($${householdIncome.toLocaleString()}) evaluated against LIHTC ${amiTier} limit ($${limit.toLocaleString()} for ${householdSize} person) flagged Client CMS Status as "over income". Variance: ${variance >= 0 ? '+' : ''}$${variance.toLocaleString()} (${variancePercentage}% of limit).`
    : `Household income ($${householdIncome.toLocaleString()}) meets LIHTC ${amiTier} threshold of $${limit.toLocaleString()} for ${householdSize}-person household. Client CMS Status confirmed as approved.`;

  return {
    householdIncome,
    householdSize,
    lihtcLimit: limit,
    amiTier,
    areaName: area.metroName,
    isOverIncome,
    variance,
    variancePercentage,
    comparisonRule: rule,
    ruleDescription,
    cmsStatus,
    statusDetails
  };
}

export interface FileReviewItem {
  id: string;
  category: 'Income' | 'Tax & Identification' | 'Assets' | 'Housing & Lease' | 'Signatures' | 'Generated Documents';
  label: string;
  requirement: string;
  passed: boolean;
  required: boolean;
  status: 'passed' | 'warning' | 'pending';
  notes?: string;
  generatedDate?: string;
  isGenerated?: boolean;
  fileBlobUrl?: string;
}

export function getDefaultFileReviewItems(clientData?: {
  ticStatus?: string;
  w9Status?: string;
  annualIncome?: number;
  householdSize?: number;
}): FileReviewItem[] {
  // Requirement: Do NOT auto-select required document checklist items.
  // All items remain unselected (passed: false) by default until auditor selects them upon form completion.
  return [
    {
      id: 'fr-1',
      category: 'Tax & Identification',
      label: 'IRS Form W-9 Verification',
      requirement: 'Executed TIN/SSN Certification matching IRS records',
      passed: false,
      status: 'pending',
      required: true,
      notes: 'Pending auditor verification of executed IRS Form W-9 TIN/SSN'
    },
    {
      id: 'fr-2',
      category: 'Income',
      label: 'Third-Party Income Verification',
      requirement: '4-6 consecutive paystubs, W-2, 1099, or Social Security award letter',
      passed: false,
      status: 'pending',
      required: true,
      notes: `Unselected by default. Complete and select upon income calculation verification ($${(clientData?.annualIncome || 38500).toLocaleString()}/yr).`
    },
    {
      id: 'fr-3',
      category: 'Tax & Identification',
      label: 'Government Photo ID & Social Security',
      requirement: 'Unexpired state ID/driver license & valid SSN/ITIN documentation',
      passed: false,
      status: 'pending',
      required: true,
      notes: 'Unselected by default. Complete and select upon verification of government photo ID & SSN card.'
    },
    {
      id: 'fr-4',
      category: 'Assets',
      label: 'Asset Verification & Imputed Income',
      requirement: '6 months bank statements, liquid assets declaration, 0.06% passbook rate',
      passed: false,
      status: 'pending',
      required: true,
      notes: 'Unselected by default. Complete and select upon review of asset statements.'
    },
    {
      id: 'fr-5',
      category: 'Housing & Lease',
      label: 'Student Status Eligibility Affidavit',
      requirement: 'Section 42(i)(3)(D) full-time student exemption check',
      passed: false,
      status: 'pending',
      required: true,
      notes: 'Unselected by default. Complete and select upon student status qualification affidavit.'
    },
    {
      id: 'fr-6',
      category: 'Housing & Lease',
      label: 'Lease & Utility Allowance Schedule',
      requirement: 'Valid 12-month lease with HUD utility allowance computation',
      passed: false,
      status: 'pending',
      required: true,
      notes: 'Unselected by default. Complete and select upon executed lease and utility allowance review.'
    },
    {
      id: 'fr-7',
      category: 'Signatures',
      label: 'Tenant & Management Digital Execution',
      requirement: 'Part V TIC certification executed by all adult household members',
      passed: false,
      status: 'pending',
      required: true,
      notes: 'Unselected by default. Complete and select upon final signature execution.'
    }
  ];
}
