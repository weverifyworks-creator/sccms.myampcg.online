import { Client, ComplianceDocStatus, ComplianceReadinessMetrics, DocumentStats } from '../types';

/**
 * Weights assigned to each document status for readiness scoring.
 * Verified: 100%
 * Submitted/Under Review: 60%
 * Pending Signature/Action: 25%
 * Missing/Rejected: 0%
 */
const STATUS_WEIGHTS: Record<ComplianceDocStatus, number> = {
  verified: 100,
  submitted: 60,
  pending: 25,
  missing: 0,
  rejected: 0,
  expired: 0
};

/**
 * Calculate client readiness score from 0 to 100.
 * TIC is 50% of the core document weight, W-9 is 50%.
 */
export function calculateClientScore(client: Client): number {
  const ticWeight = STATUS_WEIGHTS[client.ticStatus || 'missing'] ?? 0;
  const w9Weight = STATUS_WEIGHTS[client.w9Status || 'missing'] ?? 0;
  return Math.round((ticWeight * 0.5) + (w9Weight * 0.5));
}

function computeDocumentStats(clients: Client[], docType: 'ticStatus' | 'w9Status'): DocumentStats {
  const total = clients.length;
  let verified = 0;
  let submitted = 0;
  let pending = 0;
  let missing = 0;
  let rejected = 0;

  for (const client of clients) {
    const status = client[docType] || 'missing';
    if (status === 'verified') verified++;
    else if (status === 'submitted') submitted++;
    else if (status === 'pending') pending++;
    else if (status === 'rejected' || status === 'expired') rejected++;
    else missing++;
  }

  // Compliance rate counts fully verified documents
  const complianceRate = total > 0 ? Math.round((verified / total) * 100) : 0;

  return {
    total,
    verified,
    submitted,
    pending,
    missing,
    rejected,
    complianceRate
  };
}

/**
 * Computes comprehensive compliance readiness score and analytics
 * based on required documents (Tenant Income Certification - TIC and IRS Form W-9).
 */
export function computeComplianceReadiness(clients: Client[]): ComplianceReadinessMetrics {
  const totalClients = clients.length;
  if (totalClients === 0) {
    return {
      overallScore: 0,
      readinessTier: 'Action Required',
      tierColor: 'rose',
      ticStats: { total: 0, verified: 0, submitted: 0, pending: 0, missing: 0, rejected: 0, complianceRate: 0 },
      w9Stats: { total: 0, verified: 0, submitted: 0, pending: 0, missing: 0, rejected: 0, complianceRate: 0 },
      totalClients: 0,
      fullyCompliantCount: 0,
      actionRequiredCount: 0
    };
  }

  const ticStats = computeDocumentStats(clients, 'ticStatus');
  const w9Stats = computeDocumentStats(clients, 'w9Status');

  // Weighted total score across all clients
  const scores = clients.map(calculateClientScore);
  const totalSum = scores.reduce((sum, s) => sum + s, 0);
  const overallScore = Math.round(totalSum / totalClients);

  // Fully compliant means both TIC and W-9 are verified
  const fullyCompliantCount = clients.filter(
    c => c.ticStatus === 'verified' && c.w9Status === 'verified'
  ).length;

  // Action required means at least one doc is missing or rejected or pending
  const actionRequiredCount = clients.filter(
    c => c.ticStatus === 'missing' || c.w9Status === 'missing' ||
         c.ticStatus === 'rejected' || c.w9Status === 'rejected' ||
         c.ticStatus === 'pending' || c.w9Status === 'pending'
  ).length;

  let readinessTier: 'Audit-Ready' | 'Moderate Readiness' | 'Action Required';
  let tierColor: 'emerald' | 'amber' | 'rose';

  if (overallScore >= 85) {
    readinessTier = 'Audit-Ready';
    tierColor = 'emerald';
  } else if (overallScore >= 70) {
    readinessTier = 'Moderate Readiness';
    tierColor = 'amber';
  } else {
    readinessTier = 'Action Required';
    tierColor = 'rose';
  }

  return {
    overallScore,
    readinessTier,
    tierColor,
    ticStats,
    w9Stats,
    totalClients,
    fullyCompliantCount,
    actionRequiredCount
  };
}
