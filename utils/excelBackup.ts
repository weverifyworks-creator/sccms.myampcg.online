import * as XLSX from 'xlsx';
import { LihtcDocument, LihtcProperty, ManagedFile, ClientProgramProfile, User } from '../types';

interface ExcelBackupData {
  documents: LihtcDocument[];
  properties: LihtcProperty[];
  files: ManagedFile[];
  clientProfiles: ClientProgramProfile[];
  users: User[];
}

export function exportAllDataToExcel(data: ExcelBackupData, filenamePrefix: string = 'AMPCG_Compliance_Backup'): void {
  const { documents = [], properties = [], files = [], clientProfiles = [], users = [] } = data;

  const propertyMap = properties.reduce((acc, p) => { acc[p.id] = p.name; return acc; }, {} as Record<string, string>);
  const fileMap = files.reduce((acc, f) => { acc[f.id] = f.name; return acc; }, {} as Record<string, string>);
  const userMap = users.reduce((acc, u) => { acc[u.id] = u.name; return acc; }, {} as Record<number, string>);

  const wb = XLSX.utils.book_new();

  // 1. TIC Certifications Sheet
  const ticRows = documents.map(doc => {
    const formData = doc.formData;
    const clientFileNum = doc.data?.clientFileNumber || (doc as any)?.clientFileNumber || formData?.clientFileNumber || 'CF-2026-8804';
    const propertyName = propertyMap[doc.propertyId] || formData?.propertyName || 'N/A';
    const totalIncome = formData?.incomes?.reduce((s, i) => s + (i.employmentWages + i.socSecurityPensions + i.publicAssistance + i.otherIncome), 0) || 0;
    const totalAssets = formData?.assets?.reduce((s, a) => s + (a.cashValue || 0), 0) || 0;

    return {
      'Document ID': doc.id,
      'Client File #': clientFileNum,
      'Property Name': propertyName,
      'Unit #': doc.unitId || formData?.unitNumber || 'N/A',
      'Tenant Last Name': doc.lastName || formData?.householdMembers?.[0]?.lastName || 'N/A',
      'Effective Date': doc.effectiveDate || formData?.effectiveDate || 'N/A',
      'Document Type': doc.documentType || 'TIC',
      'Certification Type': doc.certificationType || formData?.certificationType || 'Initial Certification',
      'Status': doc.status || 'Pending Review',
      'Total Annual Income ($)': totalIncome,
      'Income Limit ($)': formData?.currentIncomeLimit || 0,
      'Total Net Assets ($)': totalAssets,
      'Submitted By': doc.submittedByUserId ? (userMap[doc.submittedByUserId] || doc.submittedByUserName || 'User') : 'System',
      'Attached File': fileMap[doc.fileId] || 'N/A',
      'Upload Date': doc.uploadDate || new Date().toISOString(),
      'Supervisor Notes': doc.notes || doc.correctionNotes || 'None'
    };
  });

  const ticSheet = XLSX.utils.json_to_sheet(ticRows.length > 0 ? ticRows : [{ 'Info': 'No TIC Certifications Recorded' }]);
  XLSX.utils.book_append_sheet(wb, ticSheet, 'TIC_Certifications');

  // 2. Household Members, Income & Assets Sheet
  const incomeRows: any[] = [];
  documents.forEach(doc => {
    const formData = doc.formData;
    const clientFileNum = doc.data?.clientFileNumber || (doc as any)?.clientFileNumber || formData?.clientFileNumber || 'CF-2026-8804';
    const unitNum = doc.unitId || formData?.unitNumber || 'N/A';
    const propName = propertyMap[doc.propertyId] || formData?.propertyName || 'N/A';

    if (formData && formData.householdMembers) {
      formData.householdMembers.forEach((member, idx) => {
        const incomeItem = formData.incomes?.[idx] || { employmentWages: 0, socSecurityPensions: 0, publicAssistance: 0, otherIncome: 0 };
        const assetItem = formData.assets?.[idx] || { cashValue: 0, actualAnnualIncome: 0 };

        incomeRows.push({
          'Client File #': clientFileNum,
          'Property Name': propName,
          'Unit #': unitNum,
          'Member Name': `${member.firstName} ${member.lastName}`,
          'Relationship': member.relationship || 'Member',
          'DOB': member.dob || 'N/A',
          'SSN (Last 4)': member.ssnLastFour ? `***-**-${member.ssnLastFour}` : 'N/A',
          'Student Status': member.studentStatus || 'NA',
          'Employment Wages ($)': incomeItem.employmentWages || 0,
          'Social Security / Pension ($)': incomeItem.socSecurityPensions || 0,
          'Public Assistance ($)': incomeItem.publicAssistance || 0,
          'Other Income ($)': incomeItem.otherIncome || 0,
          'Total Member Income ($)': (incomeItem.employmentWages || 0) + (incomeItem.socSecurityPensions || 0) + (incomeItem.publicAssistance || 0) + (incomeItem.otherIncome || 0),
          'Cash Assets ($)': assetItem.cashValue || 0,
          'Actual Asset Income ($)': assetItem.actualAnnualIncome || 0
        });
      });
    }
  });

  const incomeSheet = XLSX.utils.json_to_sheet(incomeRows.length > 0 ? incomeRows : [{ 'Info': 'No Detailed Household Income Breakdown Available' }]);
  XLSX.utils.book_append_sheet(wb, incomeSheet, 'Household_Income_&_Assets');

  // 3. Client Program Profiles Sheet
  const profileRows = clientProfiles.map(p => ({
    'Profile ID': p.id,
    'Client Name': p.clientName,
    'Client File #': p.clientFileNumber,
    'Program Name': p.programName,
    'Status': p.status,
    'Unit #': p.unitNumber || p.ticData?.unitNumber || 'N/A',
    'Effective Date': p.effectiveDate || 'N/A',
    'Total Household Income ($)': p.householdIncome || 0,
    'Tenant Rent ($)': p.tenantRent || 0,
    'Utility Allowance ($)': p.utilityAllowance || 0,
    'Assistance Payment ($)': p.assistancePayment || 0,
    'Last Audit Date': p.lastAuditDate || 'N/A',
    'Document Count': p.documents ? Object.keys(p.documents).length : 0
  }));

  const profileSheet = XLSX.utils.json_to_sheet(profileRows.length > 0 ? profileRows : [{ 'Info': 'No Client Program Profiles' }]);
  XLSX.utils.book_append_sheet(wb, profileSheet, 'Client_Program_Profiles');

  // 4. Properties & Units Sheet
  const propertyRows = properties.map(p => ({
    'Property ID': p.id,
    'Property Name': p.name,
    'BIN / Building ID': p.bin || 'N/A',
    'Address': p.address || 'N/A',
    'Total Units': p.totalUnits || 0,
    'Occupied Units': p.occupiedUnits || 0,
    'Compliance Rate (%)': p.totalUnits ? Math.round(((p.occupiedUnits || 0) / p.totalUnits) * 100) : 100
  }));

  const propertySheet = XLSX.utils.json_to_sheet(propertyRows.length > 0 ? propertyRows : [{ 'Info': 'No Properties Configured' }]);
  XLSX.utils.book_append_sheet(wb, propertySheet, 'Properties');

  // 5. Managed Compliance Files & Attachments Sheet
  const fileRows = files.map(f => ({
    'File ID': f.id,
    'File Name': f.name,
    'File Type': f.type,
    'Size (KB)': (f.size / 1024).toFixed(1),
    'Is Public': f.isPublic ? 'Yes' : 'No',
    'Has Data Payload': f.content ? 'Yes (Base64 PDF/Image stored)' : 'No'
  }));

  const fileSheet = XLSX.utils.json_to_sheet(fileRows.length > 0 ? fileRows : [{ 'Info': 'No Managed Files Stored' }]);
  XLSX.utils.book_append_sheet(wb, fileSheet, 'Compliance_Files');

  // Download XLSX
  const timestamp = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `${filenamePrefix}_${timestamp}.xlsx`);
}
