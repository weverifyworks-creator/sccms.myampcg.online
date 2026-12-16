import { Subsidy } from './types';

export const mockSubsidies: Subsidy[] = [
  {
    id: 'SUB-2026-001',
    name: 'Green Energy Transition Grant',
    recipient: 'EcoCorp Renewables',
    amount: 1500000,
    awardedDate: '2025-11-15',
    deadline: '2026-11-15',
    status: 'Compliant',
    riskLevel: 'Low',
    documents: [
      { id: 'd1', name: 'Initial Project Plan', status: 'Approved', uploadedAt: '2025-11-20' },
      { id: 'd2', name: 'Q1 Financial Report', status: 'Approved', uploadedAt: '2026-04-05' },
      { id: 'd3', name: 'Q2 Financial Report', status: 'Submitted', uploadedAt: '2026-07-10' }
    ],
    recentActivity: [
      { id: 'a1', date: '2026-07-12', action: 'Q2 Report reviewed and pending approval', actor: 'System' },
      { id: 'a2', date: '2026-07-10', action: 'Document uploaded: Q2 Financial Report', actor: 'Jane Doe' }
    ]
  },
  {
    id: 'SUB-2026-002',
    name: 'Urban Agriculture Initiative',
    recipient: 'City Farms Coop',
    amount: 350000,
    awardedDate: '2026-01-10',
    deadline: '2027-01-10',
    status: 'In Review',
    riskLevel: 'Medium',
    documents: [
      { id: 'd4', name: 'Site Procurement Agreement', status: 'Approved', uploadedAt: '2026-02-15' },
      { id: 'd5', name: 'Environmental Impact Study', status: 'Missing' }
    ],
    recentActivity: [
      { id: 'a3', date: '2026-07-15', action: 'Sent reminder for Environmental Impact Study', actor: 'M. Smith' },
      { id: 'a4', date: '2026-05-10', action: 'Status changed to In Review', actor: 'System' }
    ]
  },
  {
    id: 'SUB-2026-003',
    name: 'Tech Workforce Training Fund',
    recipient: 'FutureCoders Org',
    amount: 850000,
    awardedDate: '2025-08-01',
    deadline: '2026-08-01',
    status: 'Non-Compliant',
    riskLevel: 'High',
    documents: [
      { id: 'd6', name: 'Curriculum Approval', status: 'Approved', uploadedAt: '2025-08-20' },
      { id: 'd7', name: 'Mid-Year Progress Report', status: 'Rejected', uploadedAt: '2026-02-10' },
      { id: 'd8', name: 'Revised Mid-Year Report', status: 'Missing' }
    ],
    recentActivity: [
      { id: 'a5', date: '2026-07-01', action: 'Flagged as Non-Compliant due to missing revised report', actor: 'System' },
      { id: 'a6', date: '2026-06-01', action: 'Final warning issued for overdue document', actor: 'M. Smith' }
    ]
  },
  {
    id: 'SUB-2026-004',
    name: 'Rural Broadband Expansion',
    recipient: 'ConnectNet LLC',
    amount: 4200000,
    awardedDate: '2026-03-20',
    deadline: '2028-03-20',
    status: 'Pending',
    riskLevel: 'Low',
    documents: [
      { id: 'd9', name: 'Contract Agreement', status: 'Submitted', uploadedAt: '2026-03-25' },
      { id: 'd10', name: 'Phase 1 Timeline', status: 'Missing' }
    ],
    recentActivity: [
      { id: 'a7', date: '2026-04-01', action: 'Awaiting Phase 1 Timeline submission', actor: 'System' }
    ]
  },
  {
    id: 'SUB-2026-005',
    name: 'Clean Water Infrastructure',
    recipient: 'AquaTech Solutions',
    amount: 2100000,
    awardedDate: '2025-05-10',
    deadline: '2027-05-10',
    status: 'Compliant',
    riskLevel: 'Low',
    documents: [
      { id: 'd11', name: 'Engineering Assessment', status: 'Approved', uploadedAt: '2025-06-15' },
      { id: 'd12', name: 'Annual Progress Report', status: 'Approved', uploadedAt: '2026-05-12' }
    ],
    recentActivity: [
      { id: 'a8', date: '2026-05-15', action: 'Annual review completed successfully', actor: 'J. Davis' }
    ]
  }
];

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};
