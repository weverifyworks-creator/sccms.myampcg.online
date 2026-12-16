import { GrantApplication } from './types';

export const mockApplications: GrantApplication[] = [
  {
    id: 'APP-2026-001',
    applicantName: 'City of Springfield Housing Authority',
    uei: 'LKM9N8J7H6G5',
    grantType: 'CDBG',
    amount: 1500000,
    status: 'Ready for Closeout',
    samStatus: 'Active',
    submissionId: 'GRANT12345678',
    dateSubmitted: '2026-06-15T10:00:00Z',
    lastUpdated: '2026-07-01T14:30:00Z',
  },
  {
    id: 'APP-2026-002',
    applicantName: 'Shelbyville Community Services',
    uei: 'ABC1D2E3F4G5',
    grantType: 'HOME',
    amount: 750000,
    status: 'Batch Review',
    samStatus: 'Active',
    submissionId: 'GRANT87654321',
    dateSubmitted: '2026-07-02T09:15:00Z',
    lastUpdated: '2026-07-05T11:20:00Z',
  },
  {
    id: 'APP-2026-003',
    applicantName: 'Capital City Homeless Coalition',
    uei: 'XYZ9Y8X7W6V5',
    grantType: 'ESG',
    amount: 250000,
    status: 'SAM Verification Pending',
    dateSubmitted: '2026-07-07T16:45:00Z',
    lastUpdated: '2026-07-07T16:45:00Z',
  },
  {
    id: 'APP-2026-004',
    applicantName: 'Ogdenville Health Department',
    uei: 'MNO1P2Q3R4S5',
    grantType: 'HOPWA',
    amount: 500000,
    status: 'Grants.gov Submission Pending',
    samStatus: 'Active',
    dateSubmitted: '2026-07-06T13:10:00Z',
    lastUpdated: '2026-07-07T09:00:00Z',
  }
];
