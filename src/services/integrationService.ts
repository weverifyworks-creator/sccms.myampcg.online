import { Client, VerificationResult } from "../types";

// Mock service representing integration with SAM.gov and HUD.gov APIs
export const IntegrationService = {
  async verifySAM(client: Client): Promise<VerificationResult> {
    // Simulate network delay for API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Mock logic: randomly flag some records, mostly pass
    const isFlagged = Math.random() > 0.8;
    
    if (isFlagged) {
      return {
        verifiedAt: new Date().toISOString(),
        status: 'flagged',
        details: 'Entity or individual found on SAM.gov exclusion list. Manual review required.',
        referenceId: `SAM-${Math.floor(Math.random() * 1000000)}`
      };
    }

    return {
      verifiedAt: new Date().toISOString(),
      status: 'passed',
      details: 'No exclusions found on SAM.gov. Cleared for federal assistance.',
      referenceId: `SAM-${Math.floor(Math.random() * 1000000)}`
    };
  },

  async verifyHUD(client: Client): Promise<VerificationResult> {
    // Simulate network delay for HUD API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Mock HUD Income Limits check based on household size and income
    // Very simplified mock thresholds for demonstration
    const baseLimit = 30000;
    const perPersonLimit = 10000;
    const threshold = baseLimit + (client.householdSize * perPersonLimit);

    if (client.annualIncome > threshold) {
      return {
        verifiedAt: new Date().toISOString(),
        status: 'failed',
        details: `Income exceeds HUD threshold for household size of ${client.householdSize}. (Limit: $${threshold.toLocaleString()})`,
        referenceId: `HUD-${Math.floor(Math.random() * 1000000)}`
      };
    }

    return {
      verifiedAt: new Date().toISOString(),
      status: 'passed',
      details: `Income verified within HUD limits for designated area.`,
      referenceId: `HUD-${Math.floor(Math.random() * 1000000)}`
    };
  }
};
