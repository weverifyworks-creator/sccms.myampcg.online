import { Client, ComplianceDocStatus } from './types';
import { useState, useEffect } from 'react';

// Initial mock data with TIC and W-9 document compliance tracking
export const initialClients: Client[] = [
  {
    id: 'C-88392',
    firstName: 'Marcus',
    lastName: 'Johnson',
    ssnLast4: '4829',
    dob: '1985-04-12',
    email: 'mjohnson.test@example.com',
    phone: '(555) 123-4567',
    address: '142 East Main St',
    city: 'Atlanta',
    state: 'GA',
    zip: '30303',
    householdSize: 4,
    annualIncome: 38500,
    status: 'pending',
    program: 'LIHTC § 42',
    programs: ['LIHTC § 42', 'HUD Section 8'],
    unitNumber: 'Unit 402B',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    ticStatus: 'submitted',
    w9Status: 'verified',
    complianceNotes: 'TIC awaiting applicant signature; W-9 tax ID verified.',
    documents: [
      { id: 'd-101', type: 'W-9', name: 'IRS Form W-9 (TIN Verified)', status: 'verified', uploadedAt: '2026-09-10', verifiedAt: '2026-09-11', fileSize: '240 KB' },
      { id: 'd-102', type: 'TIC', name: 'Tenant Income Certification (TIC)', status: 'pending', uploadedAt: '2026-09-12', notes: 'Sent for digital signing', fileSize: '480 KB' }
    ]
  },
  {
    id: 'C-72101',
    firstName: 'Sarah',
    lastName: 'Chen',
    ssnLast4: '9912',
    dob: '1992-11-05',
    email: 'schen.test@example.com',
    phone: '(555) 987-6543',
    address: '884 Peachtree Rd',
    city: 'Atlanta',
    state: 'GA',
    zip: '30309',
    householdSize: 1,
    annualIncome: 42000,
    status: 'approved',
    program: 'LIHTC',
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    samVerification: {
      status: 'passed',
      verifiedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      details: 'No exclusions found on SAM.gov.',
      referenceId: 'SAM-882912'
    },
    hudVerification: {
      status: 'passed',
      verifiedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      details: 'Income verified within HUD limits.',
      referenceId: 'HUD-991823'
    },
    ticStatus: 'verified',
    w9Status: 'verified',
    complianceNotes: 'Annual certification complete. Both TIC and W-9 fully cleared.',
    documents: [
      { id: 'd-103', type: 'TIC', name: 'Tenant Income Certification (TIC)', status: 'verified', uploadedAt: '2026-09-08', verifiedAt: '2026-09-09', fileSize: '520 KB' },
      { id: 'd-104', type: 'W-9', name: 'IRS Form W-9', status: 'verified', uploadedAt: '2026-09-08', verifiedAt: '2026-09-09', fileSize: '195 KB' }
    ]
  },
  {
    id: 'C-64920',
    firstName: 'David',
    lastName: 'Rodriguez',
    ssnLast4: '3119',
    dob: '1979-08-23',
    email: 'drodriguez.test@example.com',
    phone: '(555) 345-6789',
    address: '520 Piedmont Ave',
    city: 'Atlanta',
    state: 'GA',
    zip: '30308',
    householdSize: 3,
    annualIncome: 31200,
    status: 'needs_review',
    program: 'Emergency Housing Voucher (EHV)',
    programs: ['Emergency Housing Voucher (EHV)', 'LIHTC § 42'],
    unitNumber: 'Unit 114A',
    createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
    ticStatus: 'submitted',
    w9Status: 'missing',
    complianceNotes: 'TIC submitted under review. Form W-9 missing from applicant packet.',
    documents: [
      { id: 'd-105', type: 'TIC', name: 'Tenant Income Certification (TIC)', status: 'submitted', uploadedAt: '2026-09-11', notes: 'Auditor reviewing salary schedules', fileSize: '610 KB' }
    ]
  },
  {
    id: 'C-91024',
    firstName: 'Elena',
    lastName: 'Vasquez',
    ssnLast4: '7504',
    dob: '1990-02-14',
    email: 'evasquez.test@example.com',
    phone: '(555) 456-7890',
    address: '1090 Northside Dr',
    city: 'Atlanta',
    state: 'GA',
    zip: '30318',
    householdSize: 2,
    annualIncome: 29800,
    status: 'approved',
    program: 'HOME Investment Partnerships',
    createdAt: new Date(Date.now() - 86400000 * 12).toISOString(),
    samVerification: {
      status: 'passed',
      verifiedAt: new Date(Date.now() - 86400000 * 11).toISOString(),
      details: 'Cleared SAM exclusion check.',
      referenceId: 'SAM-710423'
    },
    hudVerification: {
      status: 'passed',
      verifiedAt: new Date(Date.now() - 86400000 * 11).toISOString(),
      details: 'Income verified within designated area median income.',
      referenceId: 'HUD-334190'
    },
    ticStatus: 'verified',
    w9Status: 'verified',
    complianceNotes: 'Audit-ready file with active certifications through 2027.',
    documents: [
      { id: 'd-106', type: 'TIC', name: 'Tenant Income Certification (TIC)', status: 'verified', uploadedAt: '2026-09-01', verifiedAt: '2026-09-02', fileSize: '440 KB' },
      { id: 'd-107', type: 'W-9', name: 'IRS Form W-9', status: 'verified', uploadedAt: '2026-09-01', verifiedAt: '2026-09-02', fileSize: '210 KB' }
    ]
  },
  {
    id: 'C-55831',
    firstName: 'Jamal',
    lastName: 'Washington',
    ssnLast4: '1832',
    dob: '1988-10-30',
    email: 'jwashington.test@example.com',
    phone: '(555) 678-9012',
    address: '320 Ralph David Abernathy Blvd',
    city: 'Atlanta',
    state: 'GA',
    zip: '30312',
    householdSize: 5,
    annualIncome: 45000,
    status: 'pending',
    program: 'HOPWA Housing Assistance',
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    ticStatus: 'missing',
    w9Status: 'submitted',
    complianceNotes: 'W-9 uploaded and pending TIN verification; TIC document has not been uploaded.',
    documents: [
      { id: 'd-108', type: 'W-9', name: 'IRS Form W-9', status: 'submitted', uploadedAt: '2026-09-12', fileSize: '230 KB' }
    ]
  },
  {
    id: 'C-44219',
    firstName: 'Aaliyah',
    lastName: 'Taylor',
    ssnLast4: '6105',
    dob: '1995-07-19',
    email: 'ataylor.test@example.com',
    phone: '(555) 789-0123',
    address: '775 Memorial Dr SE',
    city: 'Atlanta',
    state: 'GA',
    zip: '30316',
    unitNumber: 'Unit 104',
    householdSize: 2,
    annualIncome: 34100,
    status: 'pending',
    program: 'Tax-Exempt Bond',
    programs: ['Tax-Exempt Bond', 'LIHTC § 42'],
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    ticStatus: 'submitted',
    w9Status: 'verified',
    complianceNotes: 'TIC in Pending Review status. 50% AMI tax-exempt bond eligibility queued for sign-off.',
    documents: [
      { id: 'd-110', type: 'TIC', name: 'Tenant Income Certification (TIC)', status: 'submitted', uploadedAt: '2026-09-11', notes: 'Awaiting supervisor approval', fileSize: '495 KB' }
    ]
  }
];

const STORAGE_KEY = 'wv_clients';

function loadPersistedClients(): Client[] {
  if (typeof window === 'undefined') return initialClients;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Merge with initial clients if any are missing
        const existingIds = new Set(parsed.map((c: any) => c.id));
        const merged = [...parsed];
        initialClients.forEach(c => {
          if (!existingIds.has(c.id)) {
            merged.push(c);
          }
        });
        return merged;
      }
    }
  } catch (e) {
    console.warn('Failed to load clients from localStorage:', e);
  }
  return initialClients;
}

function persistClients(data: Client[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new Event('wv-clients-updated'));
  } catch (e) {
    console.warn('Failed to persist clients to localStorage:', e);
  }
}

export let clients: Client[] = loadPersistedClients();

type Listener = () => void;
const listeners: Set<Listener> = new Set();

export const subscribeClients = (listener: Listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const notify = () => {
  persistClients(clients);
  listeners.forEach(fn => fn());
};

// Global cross-window and event listener for client updates
if (typeof window !== 'undefined') {
  const syncFromStorage = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          clients = parsed;
          listeners.forEach(fn => fn());
        }
      }
    } catch (e) {}
  };

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      syncFromStorage();
    }
  });

  window.addEventListener('wv-clients-updated', () => {
    // Already in memory, just ensure subscribers have latest reference
    listeners.forEach(fn => fn());
  });
}

export const addClient = (client: Client) => {
  clients = [client, ...clients];
  notify();
};

export const updateClient = (id: string, data: Partial<Client>) => {
  const index = clients.findIndex(c => c.id === id);
  if (index >= 0) {
    clients = clients.map(c => (c.id === id ? { ...c, ...data } : c));
  } else {
    // If client wasn't found (e.g. from external intake), create it
    const newEntry: Client = {
      id,
      firstName: (data as any).firstName || 'Applicant',
      lastName: (data as any).lastName || '',
      email: data.email || 'applicant@domain.com',
      phone: data.phone || '(555) 000-0000',
      address: data.address || '100 Main St',
      city: data.city || 'Atlanta',
      state: data.state || 'GA',
      zip: data.zip || '30303',
      ssnLast4: data.ssnLast4 || '0000',
      dob: data.dob || '1990-01-01',
      householdSize: data.householdSize || 1,
      annualIncome: data.annualIncome || 35000,
      program: data.program || 'HUD Section 8',
      status: (data.status as any) || 'pending',
      createdAt: data.createdAt || new Date().toISOString(),
      ticStatus: data.ticStatus || 'verified',
      w9Status: data.w9Status || 'verified',
      complianceNotes: data.complianceNotes || 'Auto-created from TIC certification process',
      ticCertification: data.ticCertification
    };
    clients = [newEntry, ...clients];
  }
  notify();
};

/**
 * Quick action to update a required document status (TIC or W-9) for a client.
 * Synchronizes the document record array as well as the quick-access status field.
 */
export const updateDocumentStatus = (
  clientId: string,
  docType: 'TIC' | 'W-9',
  newStatus: ComplianceDocStatus,
  notes?: string
) => {
  clients = clients.map(client => {
    if (client.id !== clientId) return client;

    const statusField = docType === 'TIC' ? 'ticStatus' : 'w9Status';
    const existingDocs = client.documents || [];
    const docIndex = existingDocs.findIndex(d => d.type === docType);

    let updatedDocs = [...existingDocs];
    const now = new Date().toISOString().split('T')[0];

    if (docIndex >= 0) {
      updatedDocs[docIndex] = {
        ...updatedDocs[docIndex],
        status: newStatus,
        verifiedAt: newStatus === 'verified' ? now : updatedDocs[docIndex].verifiedAt,
        notes: notes || updatedDocs[docIndex].notes
      };
    } else {
      updatedDocs.push({
        id: `d-${Date.now()}`,
        type: docType,
        name: docType === 'TIC' ? 'Tenant Income Certification (TIC)' : 'IRS Form W-9',
        status: newStatus,
        uploadedAt: now,
        verifiedAt: newStatus === 'verified' ? now : undefined,
        notes: notes || `Updated to ${newStatus}`
      });
    }

    return {
      ...client,
      [statusField]: newStatus,
      documents: updatedDocs
    };
  });

  notify();
};

/**
 * Update the compliance programs assigned to a client.
 */
export const updateClientPrograms = (clientId: string, programs: string[]) => {
  clients = clients.map(client => {
    if (client.id !== clientId) return client;
    return {
      ...client,
      programs,
      program: programs[0] || client.program
    };
  });
  notify();
};

/**
 * Dynamically appends a newly generated compliance verification document or form
 * under the client's file review checklist.
 * The item displays its generation date and begins unselected (passed: false)
 * so it can be selected upon form completion.
 */
export const addGeneratedDocumentToChecklist = (
  clientId: string,
  docItem: {
    label: string;
    category?: 'Income' | 'Tax & Identification' | 'Assets' | 'Housing & Lease' | 'Signatures' | 'Generated Documents';
    requirement?: string;
    generatedDate?: string;
    fileBlobUrl?: string;
    notes?: string;
  }
) => {
  const generatedDate = docItem.generatedDate || new Date().toLocaleDateString();
  const newItem = {
    id: `gen-doc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    category: docItem.category || 'Generated Documents',
    label: docItem.label,
    requirement: docItem.requirement || `Generated compliance document verification (${generatedDate})`,
    passed: false, // Must be unselected by default, selected upon completion of form
    required: true,
    status: 'pending' as const,
    generatedDate,
    isGenerated: true,
    fileBlobUrl: docItem.fileBlobUrl,
    notes: docItem.notes || `Generated on ${generatedDate} at ${new Date().toLocaleTimeString()}. Select checkbox upon completion of form.`
  };

  clients = clients.map(client => {
    if (client.id !== clientId) return client;
    const existingGenerated = client.generatedChecklistItems || [];
    return {
      ...client,
      generatedChecklistItems: [newItem, ...existingGenerated]
    };
  });

  notify();
  return newItem;
};

/**
 * Submit client application/file to compliance queue for formal review.
 */
export const submitClientToCompliance = (clientId: string, notes?: string) => {
  const timestamp = new Date().toISOString();
  clients = clients.map(client => {
    if (client.id !== clientId) return client;
    const currentNotes = client.complianceNotes || '';
    const newNote = notes ? `${notes} (Submitted to compliance on ${new Date().toLocaleString()})` : `Submitted to compliance review on ${new Date().toLocaleString()}`;
    return {
      ...client,
      status: 'needs_review' as const,
      submittedToComplianceAt: timestamp,
      complianceSubmissionNotes: notes || 'File packet submitted for supervisor review and determination',
      complianceNotes: currentNotes ? `${currentNotes} | ${newNote}` : newNote,
      participationStatus: 'Pending Review' as const
    };
  });
  notify();
};

/**
 * Record supervisor compliance decision (approval / denial / needs review).
 */
export const updateClientComplianceDecision = (
  clientId: string,
  decision: 'approved' | 'denied' | 'needs_review',
  notes?: string
) => {
  clients = clients.map(client => {
    if (client.id !== clientId) return client;
    const currentNotes = client.complianceNotes || '';
    const decisionNote = notes || `Compliance decision recorded: ${decision.toUpperCase()} on ${new Date().toLocaleString()}`;
    const partStatus = decision === 'approved' ? 'Active' : decision === 'denied' ? 'Terminated' : 'Pending Review';
    const partRate = decision === 'approved' ? 100 : decision === 'denied' ? 15 : 65;
    
    return {
      ...client,
      status: decision,
      complianceNotes: currentNotes ? `${currentNotes} | ${decisionNote}` : decisionNote,
      participationStatus: partStatus as any,
      participationRate: partRate
    };
  });
  notify();
};

/**
 * Toggle passed status of a generated document checklist item.
 */
export const toggleClientChecklistItem = (clientId: string, itemId: string) => {
  clients = clients.map(client => {
    if (client.id !== clientId) return client;
    const items = client.generatedChecklistItems || [];
    const updated = items.map(item => {
      if (item.id === itemId) {
        const nextPassed = !item.passed;
        return {
          ...item,
          passed: nextPassed,
          status: (nextPassed ? 'passed' : 'pending') as any
        };
      }
      return item;
    });
    return {
      ...client,
      generatedChecklistItems: updated
    };
  });
  notify();
};

/**
 * Record supervisor decision for a specific reviewed document:
 * 'approved' | 'denied' | 'corrections_requested'
 */
export const recordDocumentReviewDecision = (
  clientId: string,
  docType: string,
  decision: 'approved' | 'denied' | 'corrections_requested',
  notes?: string,
  verifiedChecklistItems?: string[]
) => {
  const timestamp = new Date().toLocaleString();
  clients = clients.map(client => {
    if (client.id !== clientId) return client;
    
    let newTicStatus = client.ticStatus;
    let newW9Status = client.w9Status;
    let newStatus = client.status;
    const noteSummary = notes || `Document ${docType} marked ${decision.toUpperCase()} on ${timestamp}`;

    if (decision === 'approved') {
      if (docType === 'TIC' || docType.toLowerCase().includes('tenant income') || docType.toLowerCase().includes('tic')) {
        newTicStatus = 'verified';
      }
      if (docType === 'W-9' || docType.toLowerCase().includes('w-9') || docType.toLowerCase().includes('w9')) {
        newW9Status = 'verified';
      }
      if (newTicStatus === 'verified' && newW9Status === 'verified') {
        newStatus = 'approved';
      }
    } else if (decision === 'denied') {
      if (docType === 'TIC' || docType.toLowerCase().includes('tenant income') || docType.toLowerCase().includes('tic')) {
        newTicStatus = 'rejected';
      }
      if (docType === 'W-9' || docType.toLowerCase().includes('w-9') || docType.toLowerCase().includes('w9')) {
        newW9Status = 'rejected';
      }
      newStatus = 'denied';
    } else if (decision === 'corrections_requested') {
      if (docType === 'TIC' || docType.toLowerCase().includes('tenant income') || docType.toLowerCase().includes('tic')) {
        newTicStatus = 'pending';
      }
      if (docType === 'W-9' || docType.toLowerCase().includes('w-9') || docType.toLowerCase().includes('w9')) {
        newW9Status = 'missing';
      }
      newStatus = 'needs_review';
    }

    // Also update any matching generated checklist item
    const updatedGenItems = (client.generatedChecklistItems || []).map(g => {
      if (g.label.toLowerCase().includes(docType.toLowerCase()) || docType.toLowerCase().includes(g.label.toLowerCase())) {
        return {
          ...g,
          passed: decision === 'approved',
          status: (decision === 'approved' ? 'passed' : 'pending') as any,
          notes: `${noteSummary} (Items verified: ${verifiedChecklistItems?.length || 0})`
        };
      }
      return g;
    });

    return {
      ...client,
      ticStatus: newTicStatus,
      w9Status: newW9Status,
      status: newStatus,
      generatedChecklistItems: updatedGenItems,
      complianceNotes: client.complianceNotes ? `${client.complianceNotes} | ${noteSummary}` : noteSummary,
      participationStatus: (decision === 'approved' ? 'Active' : decision === 'denied' ? 'Terminated' : 'Pending Review') as any
    };
  });
  notify();
};

/**
 * Custom React hook to subscribe to reactive clients state.
 */
export function useClients(): Client[] {
  const [data, setData] = useState<Client[]>(clients);

  useEffect(() => {
    return subscribeClients(() => {
      setData([...clients]);
    });
  }, []);

  return data;
}
