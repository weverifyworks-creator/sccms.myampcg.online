
import { IRReport, LihtcTicFormData } from '../types';

/**
 * =================================================================================
 * IMPORTANT: GOOGLE SHEETS INTEGRATION (v8.1 - Unified Script)
 * =================================================================================
 * This service uses the consolidated backend script. The full source code and
 * deployment instructions are now centralized.
 *
 * Please refer to the documentation block in the following file for the latest
 * script and complete setup instructions:
 *
 *   --> /services/emailService.ts <--
 *
 * =================================================================================
 */

export async function appendIrReportToSheet(endpoint: string, report: IRReport): Promise<{ success: boolean; message: string }> {
  if (!endpoint || endpoint.includes('YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE')) {
    return { success: false, message: 'The Google Sheets service is not configured. Please contact an administrator.' };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'logIrReport',
        report: {
            ...report,
            attachment: report.attachment ? { name: report.attachment.name } : null
        }
      }),
      redirect: 'follow',
    });

    if (response.ok) {
        const result = await response.json();
        return { success: result.success, message: result.message || 'An unspecified error occurred.' };
    } else {
        const errorText = await response.text();
        return { success: false, message: `The spreadsheet service returned an HTTP error: ${response.status}. Details: ${errorText}` };
    }
  } catch (error) {
    console.error("Error submitting IR report to Google Sheet:", error);
    const userFriendlyMessage = 'Action failed due to a network or configuration issue. Please contact your supervisor and ask them to check the browser\'s developer console for error details.';
    return { success: false, message: userFriendlyMessage };
  }
}

export async function appendTicToSheet(endpoint: string, ticData: LihtcTicFormData, totalAnnualIncome: number, approvedBy: string): Promise<{ success: boolean; message: string }> {
  if (!endpoint || endpoint.includes('YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE')) {
    return { success: false, message: 'The Google Sheets service is not configured.' };
  }

  try {
    const headOfHousehold = ticData.householdMembers[0] ? `${ticData.householdMembers[0].firstName} ${ticData.householdMembers[0].lastName}` : 'N/A';
    
    const payload = {
      action: 'logTic',
      timestamp: new Date().toISOString(),
      propertyName: ticData.propertyName,
      unitNumber: ticData.unitNumber,
      effectiveDate: ticData.effectiveDate,
      headOfHousehold: headOfHousehold,
      householdSize: ticData.householdMembers.length,
      totalAnnualIncome: totalAnnualIncome,
      approvedBy: approvedBy,
      fullDataJson: JSON.stringify(ticData),
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    if (response.ok) {
        const result = await response.json();
        return { success: result.success, message: result.message || 'An unspecified error occurred.' };
    } else {
        const errorText = await response.text();
        return { success: false, message: `The spreadsheet service returned an HTTP error: ${response.status}. Details: ${errorText}` };
    }
  } catch (error) {
    console.error("Error submitting TIC to Google Sheet:", error);
    const userFriendlyMessage = 'Action failed due to a network or configuration issue. Please check your developer console for details.';
    return { success: false, message: userFriendlyMessage };
  }
}

export async function appendSubsidySyncLog(endpoint: string, logData: {
    timestamp: string;
    unitNumber: string;
    tenantName: string;
    propertyName: string;
    packetFileName: string;
    agentName: string;
}): Promise<{ success: boolean; message: string }> {
  if (!endpoint || endpoint.includes('YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE')) {
    return { success: false, message: 'The Google Sheets service is not configured.' };
  }

  try {
    const payload = {
      action: 'logSubsidySync',
      ...logData
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });

    if (response.ok) {
        const result = await response.json();
        const success = result.success !== false && result.error === undefined;
        return { success, message: result.message || 'Log recorded successfully.' };
    } else {
        const errorText = await response.text();
        return { success: false, message: `The spreadsheet service returned an HTTP error: ${response.status}. Details: ${errorText}` };
    }
  } catch (error) {
    console.error("Error submitting SubsidySync log to Google Sheet:", error);
    return { success: false, message: 'Network error while logging to sheet.' };
  }
}

export async function getSheetData(endpoint: string, sheetUrl: string): Promise<{ success: boolean; data?: any; message: string }> {
  if (!endpoint || endpoint.includes('YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE')) {
    return { success: false, message: 'The Google Sheets service is not configured.' };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'getSheetData',
        url: sheetUrl,
      }),
      redirect: 'follow',
    });

    if (response.ok) {
      return await response.json();
    } else {
      const errorText = await response.text();
      return { success: false, message: `Service returned an HTTP error: ${response.status}. Details: ${errorText}` };
    }
  } catch (error) {
    console.error("Error getting sheet data from Google Sheet:", error);
    return { success: false, message: 'Action failed due to a network or configuration issue. Check the sheet URL and sharing permissions.' };
  }
}
