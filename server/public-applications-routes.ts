import express, { type Request, type Response } from 'express';
import { getDoc, getDocs, setDoc } from './db.ts';
import { DEFAULT_HELPDESK_EMAIL, escapeHtml, getMailConfig, sendMailViaConfiguredSmtp } from './mail-config.ts';
import { hashPortalPassword, stripSensitiveApplicationFields } from './portal-auth.ts';

const router = express.Router();

const COLLECTION_NAME = 'public_applications';

function cleanStr(val: unknown, maxLen = 300): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanNum(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function normalizeWaitlistStatus(status: unknown): string {
  const s = typeof status === 'string' ? status.trim() : '';
  if (s === 'Submitted *New Application*' || s === 'Submitted New Application') {
    return 'Submitted New Application';
  }
  if (s === '*Application Review*' || s === 'Application Review') {
    return 'Application Review';
  }
  return s || 'Submitted New Application';
}

// Public endpoint so the external 0059 TIC form can list active programs, properties & admin custom checklist items
router.get('/programs', async (_req, res) => {
  try {
    const appState = await getDoc('system', 'app_state');
    const activePrograms = Array.isArray(appState?.activePrograms) ? appState.activePrograms : [];
    const lihtcProperties = Array.isArray(appState?.lihtcProperties) ? appState.lihtcProperties : [];
    const customChecklistItems = Array.isArray(appState?.customComplianceChecklistItems)
      ? appState.customComplianceChecklistItems
      : [];
    const stripeCreditCheckConfig = appState?.stripeCreditCheckConfig || {
      enabled: true,
      requiredInChecklist: true,
      feeCents: 100,
      minimumPassScore: 580,
      currency: 'usd',
      description: 'Stripe Credit & Financial Screening Verification ($1.00 authorization)',
    };

    res.json({
      success: true,
      programs: activePrograms.map((p: any) => ({
        id: cleanStr(p.id, 120),
        name: cleanStr(p.name, 200),
        awardAmount: cleanStr(p.awardAmount, 200),
        requirements: cleanStr(p.requirements, 500),
      })),
      properties: lihtcProperties.map((prop: any) => ({
        id: cleanStr(prop.id, 120),
        name: cleanStr(prop.name, 200),
        address: cleanStr(prop.address, 300),
      })),
      customChecklistItems,
      stripeCreditCheckConfig,
    });
  } catch (err: any) {
    console.error('[Public Programs] Failed to fetch programs:', err);
    res.json({ success: true, programs: [], properties: [], customChecklistItems: [] });
  }
});

// Compliance Admin custom checklist configuration (GET public for external intake + POST from admin panel)
router.get('/checklist-config', async (_req, res) => {
  try {
    const appState = await getDoc('system', 'app_state');
    const items = Array.isArray(appState?.customComplianceChecklistItems)
      ? appState.customComplianceChecklistItems
      : [];
    res.json({ success: true, items });
  } catch (err: any) {
    console.error('[Checklist Config] Failed to fetch custom checklist items:', err);
    res.json({ success: true, items: [] });
  }
});

router.post('/checklist-config', async (req, res) => {
  try {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const sanitized = rawItems
      .slice(0, 30)
      .filter((item: any) => item && typeof item.title === 'string' && item.title.trim())
      .map((item: any, idx: number) => ({
        id: cleanStr(item.id, 100) || `custom-chk-${Date.now()}-${idx}`,
        key: cleanStr(item.key, 80) || `custom_${Date.now()}_${idx}`,
        title: cleanStr(item.title, 200),
        category: cleanStr(item.category, 100) || 'Admin Requirement',
        description: cleanStr(item.description, 400),
        required: Boolean(item.required),
        createdAt: cleanStr(item.createdAt, 60) || new Date().toISOString(),
        createdBy: cleanStr(item.createdBy, 120) || 'Compliance Admin',
      }));

    const appState = (await getDoc('system', 'app_state')) || {};
    await setDoc('system', 'app_state', {
      ...appState,
      customComplianceChecklistItems: sanitized,
    });
    res.json({ success: true, items: sanitized });
  } catch (err: any) {
    console.error('[Checklist Config] Failed to save custom checklist items:', err);
    res.status(500).json({ success: false, error: 'Failed to save custom checklist items.' });
  }
});

// Staff portal fetch: all externally submitted 0059 TIC applications / waitlist entries
router.get('/tic-applications', async (_req, res) => {
  try {
    const docs = await getDocs(COLLECTION_NAME);
    const list = (Array.isArray(docs) ? docs : []).map((item: any) =>
      stripSensitiveApplicationFields({
        ...item,
        status: normalizeWaitlistStatus(item.status),
      })
    );
    list.sort((a: any, b: any) => {
      const da = new Date(a.submittedAt || a.certificationDate || 0).getTime();
      const db = new Date(b.submittedAt || b.certificationDate || 0).getTime();
      return db - da;
    });
    res.json({ success: true, applications: list });
  } catch (err: any) {
    console.error('[Public 0059 TIC] Error loading applications:', err);
    res.status(500).json({ success: false, error: 'Failed to load waitlist applications.' });
  }
});

// Public submission endpoint: External Client 0059 Tenant Income Certification Application
router.post('/tic-applications', async (req, res) => {
  try {
    const body = req.body || {};
    const applicantEmail = cleanStr(body.applicantEmail, 200).toLowerCase();
    const applicantPhone = cleanStr(body.applicantPhone, 50);
    const programId = cleanStr(body.programId, 120) || 'prog-lihtc-0059';
    const programName = cleanStr(body.programName, 200) || '0059 Tenant Income Certification (LIHTC / HUD)';
    const rawTic = body.ticData || {};

    const rawMembers = Array.isArray(rawTic.householdMembers) ? rawTic.householdMembers.slice(0, 7) : [];
    if (rawMembers.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'At least one household member (Head of Household) is required for Form 0059.',
      });
    }

    const sanitizedMembers = rawMembers.map((m: any, idx: number) => ({
      id: cleanStr(m.id, 64) || `m-${Date.now()}-${idx + 1}`,
      lastName: cleanStr(m.lastName, 100),
      firstName: cleanStr(m.firstName, 100),
      relationship: idx === 0 ? 'HEAD' : (cleanStr(m.relationship, 60) || 'Household Member'),
      dob: cleanStr(m.dob, 30),
      email: cleanStr(m.email, 200).toLowerCase() || undefined,
      studentStatus: (['FT', 'PT', 'NA'].includes(m.studentStatus) ? m.studentStatus : 'NA') as 'FT' | 'PT' | 'NA',
      ssnLastFour: cleanStr(m.ssnLastFour, 10).replace(/\D/g, '').slice(0, 4),
      sex: (['M', 'F', ''].includes(m.sex) ? m.sex : '') as 'M' | 'F' | '',
      ethnicity: (['1', '2', '3', ''].includes(m.ethnicity) ? m.ethnicity : '') as '1' | '2' | '3' | '',
      race: Array.isArray(m.race) ? m.race.slice(0, 10).map((r: any) => cleanStr(r, 20)) : [],
      disabled: (['1', '2', '3', ''].includes(m.disabled) ? m.disabled : '') as '1' | '2' | '3' | '',
    }));

    const headMember = sanitizedMembers[0];
    const derivedName = `${headMember.firstName} ${headMember.lastName}`.trim();
    const applicantName = cleanStr(body.applicantName, 160) || derivedName;

    if (!applicantName || !headMember.firstName || !headMember.lastName) {
      return res.status(400).json({
        success: false,
        error: 'Head of Household first and last name are required.',
      });
    }

    if (!applicantEmail || !isValidEmail(applicantEmail)) {
      return res.status(400).json({
        success: false,
        error: 'A valid applicant email address is required so confirmation can be delivered.',
      });
    }

    const certificationOption = ['Initial Certification', 'Recertification', 'Other'].includes(rawTic.certificationOption)
      ? rawTic.certificationOption
      : 'Initial Certification';
    const effectiveDate = cleanStr(rawTic.effectiveDate, 30) || new Date().toISOString().split('T')[0];
    const moveInDate = cleanStr(rawTic.moveInDate, 30) || effectiveDate;
    const propertyName = cleanStr(rawTic.propertyName, 200);
    const unitNumber = cleanStr(rawTic.unitNumber, 50);

    if (!propertyName || !unitNumber) {
      return res.status(400).json({
        success: false,
        error: 'Property/Development Name and Unit Number are required for Form 0059.',
      });
    }

    const sanitizedIncomes = (Array.isArray(rawTic.incomes) ? rawTic.incomes : []).map((inc: any, idx: number) => ({
      memberId: cleanStr(inc.memberId, 64) || sanitizedMembers[idx]?.id || `m-${idx + 1}`,
      employmentWages: cleanNum(inc.employmentWages),
      socSecurityPensions: cleanNum(inc.socSecurityPensions),
      publicAssistance: cleanNum(inc.publicAssistance),
      otherIncome: cleanNum(inc.otherIncome),
    }));

    const sanitizedAssets = (Array.isArray(rawTic.assets) ? rawTic.assets : []).slice(0, 30).map((a: any, idx: number) => ({
      id: cleanStr(a.id, 64) || `a-${Date.now()}-${idx}`,
      memberId: cleanStr(a.memberId, 64) || headMember.id,
      type: cleanStr(a.type, 100),
      cd: (['C', 'D', ''].includes(a.cd) ? a.cd : '') as 'C' | 'D' | '',
      nr: (['N', 'R', ''].includes(a.nr) ? a.nr : '') as 'N' | 'R' | '',
      cashValue: cleanNum(a.cashValue),
      ai: cleanNum(a.ai),
    }));

    const rawFileNo = cleanStr(body.fileNumber, 30);
    const fileNumber = /^CF-\d{6}$/.test(rawFileNo)
      ? rawFileNo
      : `CF-${Math.floor(100000 + Math.random() * 900000)}`;
    const profileId = `cp-ext-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const submittedAt = new Date().toISOString();
    const readableTimestamp = new Date(submittedAt).toLocaleString();

    const totalAnnualIncome = sanitizedIncomes.reduce(
      (sum: number, i: any) => sum + i.employmentWages + i.socSecurityPensions + i.publicAssistance + i.otherIncome,
      0
    );

    const tenantSignatureUrl =
      typeof rawTic.tenantSignatureUrl === 'string' && rawTic.tenantSignatureUrl.startsWith('data:image/')
        ? rawTic.tenantSignatureUrl.slice(0, 500000)
        : undefined;

    const rawSubmitter = body.submitterInfo || rawTic.submitterInfo || {};
    const submitterInfo = {
      submittedByType: (['Applicant (Self)', 'Authorized Preparer / Caseworker', 'Other Representative'].includes(rawSubmitter.submittedByType)
        ? rawSubmitter.submittedByType
        : 'Applicant (Self)') as 'Applicant (Self)' | 'Authorized Preparer / Caseworker' | 'Other Representative',
      submitterName: cleanStr(rawSubmitter.submitterName, 160) || applicantName,
      submitterRole: cleanStr(rawSubmitter.submitterRole, 120) || 'Head of Household',
      submitterOrganization: cleanStr(rawSubmitter.submitterOrganization, 160) || 'Direct Client Submission',
      submitterEmail: cleanStr(rawSubmitter.submitterEmail, 200) || applicantEmail,
      submitterPhone: cleanStr(rawSubmitter.submitterPhone, 50) || applicantPhone,
    };

    const rawEmp = body.employmentInfo || rawTic.employmentInfo || {};
    const empSel = ['employed', 'self_employed', 'both', 'not_employed'].includes(rawEmp.employmentSelection)
      ? rawEmp.employmentSelection
      : 'not_employed';
    const employmentInfo = {
      employmentSelection: empSel as 'employed' | 'self_employed' | 'both' | 'not_employed',
      isCurrentlyEmployed: empSel === 'employed' || empSel === 'both' || Boolean(rawEmp.isCurrentlyEmployed),
      isSelfEmployed: empSel === 'self_employed' || empSel === 'both' || Boolean(rawEmp.isSelfEmployed),
      employerName: cleanStr(rawEmp.employerName, 160),
      employerAddress: cleanStr(rawEmp.employerAddress, 240),
      employerPhone: cleanStr(rawEmp.employerPhone, 50),
      employerEmail: cleanStr(rawEmp.employerEmail, 200),
      jobTitle: cleanStr(rawEmp.jobTitle, 120),
      startDate: cleanStr(rawEmp.startDate, 30),
      payFrequency: cleanStr(rawEmp.payFrequency, 40),
      estimatedGrossAnnual: cleanNum(rawEmp.estimatedGrossAnnual),
      businessName: cleanStr(rawEmp.businessName, 160),
      businessType: cleanStr(rawEmp.businessType, 160),
      businessStartDate: cleanStr(rawEmp.businessStartDate, 30),
      businessAddress: cleanStr(rawEmp.businessAddress, 240),
      estimatedNetAnnual: cleanNum(rawEmp.estimatedNetAnnual),
      businessDescription: cleanStr(rawEmp.businessDescription, 300),
    };

    const rawTos = body.tosAgreement || rawTic.tosAgreement || {};
    const tosAgreement = {
      accepted: Boolean(rawTos.accepted),
      url: cleanStr(rawTos.url, 200) || 'https://TOS.ampcg.online',
      acceptedAt: cleanStr(rawTos.acceptedAt, 50) || submittedAt,
      signedName: cleanStr(rawTos.signedName, 160) || submitterInfo.submitterName || applicantName,
    };

    const rawChecklist = Array.isArray(body.certificationChecklist)
      ? body.certificationChecklist
      : Array.isArray(rawTic.certificationChecklist)
      ? rawTic.certificationChecklist
      : [];
    const certificationChecklist = rawChecklist.slice(0, 35).map((item: any, idx: number) => ({
      order: Number(item.order) || idx + 1,
      key: cleanStr(item.key, 80),
      title: cleanStr(item.title, 200),
      category: cleanStr(item.category, 100),
      included: Boolean(item.included),
      required: Boolean(item.required),
      status: (['Included', 'Not Applicable', 'Pending'].includes(item.status) ? item.status : 'Included') as 'Included' | 'Not Applicable' | 'Pending',
      filename: cleanStr(item.filename, 180),
      isCustom: Boolean(item.isCustom),
      description: cleanStr(item.description, 400) || undefined,
    }));

    const rawAttachments = Array.isArray(body.generatedAttachments) ? body.generatedAttachments : [];
    const generatedAttachments = rawAttachments
      .slice(0, 35)
      .filter((att: any) => typeof att?.content === 'string' && att.content.startsWith('data:application/pdf;base64,'))
      .map((att: any, idx: number) => ({
        id: cleanStr(att.id, 120) || `att-${Date.now()}-${idx}`,
        order: Number(att.order) ?? idx,
        key: cleanStr(att.key, 80),
        title: cleanStr(att.title, 200),
        filename: cleanStr(att.filename, 180) || `document_${idx + 1}.pdf`,
        mimeType: 'application/pdf',
        size: cleanNum(att.size) || Math.round((att.content.length * 3) / 4),
        content: String(att.content).slice(0, 8_000_000),
        isCombinedPacket: Boolean(att.isCombinedPacket),
        uploadDate: cleanStr(att.uploadDate, 40) || new Date().toLocaleDateString('en-US'),
        signatureDate: cleanStr(att.signatureDate, 40) || effectiveDate,
      }));

    const rawDocSigs = body.documentSignatures && typeof body.documentSignatures === 'object'
      ? body.documentSignatures
      : rawTic.documentSignatures && typeof rawTic.documentSignatures === 'object'
      ? rawTic.documentSignatures
      : {};
    const documentSignatures: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawDocSigs).slice(0, 35)) {
      const cleanKey = cleanStr(k, 80);
      if (cleanKey && typeof v === 'string' && v.startsWith('data:image/')) {
        documentSignatures[cleanKey] = v.slice(0, 500000);
      }
    }

    const rawDocSigDates = body.documentSignatureDates && typeof body.documentSignatureDates === 'object'
      ? body.documentSignatureDates
      : rawTic.documentSignatureDates && typeof rawTic.documentSignatureDates === 'object'
      ? rawTic.documentSignatureDates
      : {};
    const documentSignatureDates: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawDocSigDates).slice(0, 35)) {
      const cleanKey = cleanStr(k, 80);
      const cleanVal = cleanStr(v, 40);
      if (cleanKey && cleanVal) {
        documentSignatureDates[cleanKey] = cleanVal;
      }
    }

    const combinedDoc = generatedAttachments.find((a: any) => a.isCombinedPacket || a.key === 'combined_packet');
    const ticDoc = generatedAttachments.find((a: any) => a.key === 'tic_0059');
    const appDoc = generatedAttachments.find((a: any) => a.key === 'application_pdf');
    const consentDoc = generatedAttachments.find((a: any) => a.key === 'consent_to_release');
    const guidelinesDoc = generatedAttachments.find((a: any) => a.key === 'program_guidelines');
    const rulesDoc = generatedAttachments.find((a: any) => a.key === 'acceptance_of_program_rules');
    const creditCheckDoc = generatedAttachments.find((a: any) => a.key === 'credit_check_verification');
    const empDoc = generatedAttachments.find((a: any) => a.key === 'employment_verification' || a.key === 'self_employment_affidavit');

    const rawCreditCheck = body.creditCheck || rawTic.creditCheck;
    const creditCheck = rawCreditCheck && typeof rawCreditCheck === 'object'
      ? {
          id: cleanStr(rawCreditCheck.id, 120) || `cc-${Date.now()}`,
          applicantName: cleanStr(rawCreditCheck.applicantName, 160) || applicantName,
          applicantEmail: cleanStr(rawCreditCheck.applicantEmail, 200) || applicantEmail,
          status: (['passed', 'review_required', 'pending', 'failed'].includes(rawCreditCheck.status) ? rawCreditCheck.status : 'pending') as 'passed' | 'review_required' | 'pending' | 'failed',
          provider: 'stripe' as const,
          stripeSessionId: cleanStr(rawCreditCheck.stripeSessionId, 200) || undefined,
          stripePaymentIntentId: cleanStr(rawCreditCheck.stripePaymentIntentId, 200) || undefined,
          stripeCustomerId: cleanStr(rawCreditCheck.stripeCustomerId, 200) || undefined,
          stripeMode: (rawCreditCheck.stripeMode === 'live' ? 'live' : 'test_mode_unconfigured') as 'live' | 'test_mode_unconfigured',
          feeCents: cleanNum(rawCreditCheck.feeCents),
          currency: cleanStr(rawCreditCheck.currency, 10) || 'usd',
          scoreBand: cleanStr(rawCreditCheck.scoreBand, 80) || undefined,
          estimatedScore: rawCreditCheck.estimatedScore ? Number(rawCreditCheck.estimatedScore) : undefined,
          riskLevel: (['Low', 'Moderate', 'Elevated'].includes(rawCreditCheck.riskLevel) ? rawCreditCheck.riskLevel : 'Moderate') as 'Low' | 'Moderate' | 'Elevated',
          last4: cleanStr(rawCreditCheck.last4, 10) || undefined,
          brand: cleanStr(rawCreditCheck.brand, 30) || undefined,
          authorizedAt: cleanStr(rawCreditCheck.authorizedAt, 60) || submittedAt,
          verifiedAt: cleanStr(rawCreditCheck.verifiedAt, 60) || undefined,
          notes: cleanStr(rawCreditCheck.notes, 400) || undefined,
        }
      : undefined;

    const normalizedTicData = {
      clientFileNumber: fileNumber,
      applicationType: cleanStr(rawTic.applicationType, 80) || certificationOption,
      certificationOption,
      otherTransferUnit: cleanStr(rawTic.otherTransferUnit, 50),
      effectiveDate,
      moveInDate,
      propertyId: cleanStr(rawTic.propertyId, 120),
      propertyName,
      county: cleanStr(rawTic.county, 100),
      bin: cleanStr(rawTic.bin, 60),
      cmts: cleanStr(rawTic.cmts, 60),
      unitNumber,
      bedrooms: cleanStr(rawTic.bedrooms, 20),
      address: cleanStr(rawTic.address, 300),
      householdMembers: sanitizedMembers,
      incomes: sanitizedIncomes,
      assets: sanitizedAssets,
      totalNonNecessaryPersonalProperty: cleanNum(rawTic.totalNonNecessaryPersonalProperty),
      currentIncomeLimit: cleanNum(rawTic.currentIncomeLimit),
      programSelections: {},
      isOverIncome: Boolean(rawTic.isOverIncome),
      overIncomeComment: cleanStr(rawTic.overIncomeComment, 300),
      paymentStandardMonthly: cleanNum(rawTic.paymentStandardMonthly),
      paymentStandardAnnual: cleanNum(rawTic.paymentStandardAnnual),
      tenantPaidRent: cleanNum(rawTic.tenantPaidRent),
      utilityAllowance: cleanNum(rawTic.utilityAllowance),
      rentalAssistance: cleanNum(rawTic.rentalAssistance),
      otherFees: cleanNum(rawTic.otherFees),
      applicableRentLimit: cleanNum(rawTic.applicableRentLimit),
      isFederalAssistance: (['Yes', 'No', ''].includes(rawTic.isFederalAssistance) ? rawTic.isFederalAssistance : 'No') as 'Yes' | 'No' | '',
      federalAssistanceType: cleanStr(rawTic.federalAssistanceType, 120),
      otherFederalAssistance: cleanStr(rawTic.otherFederalAssistance, 120),
      areAllFullTimeStudents: (['Yes', 'No', ''].includes(rawTic.areAllFullTimeStudents) ? rawTic.areAllFullTimeStudents : 'No') as 'Yes' | 'No' | '',
      studentExplanationCode: (['1', '2', '3', '4', '5', ''].includes(rawTic.studentExplanationCode) ? rawTic.studentExplanationCode : '') as '1' | '2' | '3' | '4' | '5' | '',
      studentExplanationDocAttached: Boolean(rawTic.studentExplanationDocAttached),
      doNotWishToFurnishDemographics: Boolean(rawTic.doNotWishToFurnishDemographics),
      tenantSignatureDates: [effectiveDate],
      ownerSignatureDate: '',
      tenantSignatureUrl,
      spouseSignatureUrl:
        typeof rawTic.spouseSignatureUrl === 'string' && rawTic.spouseSignatureUrl.startsWith('data:image/')
          ? rawTic.spouseSignatureUrl.slice(0, 500000)
          : undefined,
      otherAdultSignatureUrl:
        typeof rawTic.otherAdultSignatureUrl === 'string' && rawTic.otherAdultSignatureUrl.startsWith('data:image/')
          ? rawTic.otherAdultSignatureUrl.slice(0, 500000)
          : undefined,
      lepInfo: rawTic.lepInfo && typeof rawTic.lepInfo === 'object' ? rawTic.lepInfo : undefined,
      emergencyContact: rawTic.emergencyContact && typeof rawTic.emergencyContact === 'object' ? rawTic.emergencyContact : undefined,
      householdQuestions: rawTic.householdQuestions && typeof rawTic.householdQuestions === 'object' ? rawTic.householdQuestions : undefined,
      expensesAndHistory: rawTic.expensesAndHistory && typeof rawTic.expensesAndHistory === 'object'
        ? {
            ...rawTic.expensesAndHistory,
            currentLandlordEmail: cleanStr(rawTic.expensesAndHistory.currentLandlordEmail, 200).toLowerCase() || undefined,
            previousLandlordEmail: cleanStr(rawTic.expensesAndHistory.previousLandlordEmail, 200).toLowerCase() || undefined,
          }
        : undefined,
      agreements: rawTic.agreements && typeof rawTic.agreements === 'object' ? rawTic.agreements : undefined,
      zeroIncomeAffidavit: rawTic.zeroIncomeAffidavit && typeof rawTic.zeroIncomeAffidavit === 'object' ? rawTic.zeroIncomeAffidavit : undefined,
      submitterInfo,
      employmentInfo,
      tosAgreement,
      certificationChecklist,
      documentSignatures,
      documentSignatureDates,
      creditCheck,
      householdSize: sanitizedMembers.length,
      annualIncome: totalAnnualIncome,
      totalAssets: sanitizedAssets.reduce((s: number, a: any) => s + a.cashValue, 0),
    };

    const rawPortalPassword = typeof body.portalPassword === 'string' ? body.portalPassword.trim() : '';
    const portalPasswordHash = rawPortalPassword.length >= 6 ? hashPortalPassword(rawPortalPassword) : undefined;

    const applicationRecord = {
      id: profileId,
      clientFileNumber: fileNumber,
      clientId: `lead-ext-${Date.now()}`,
      clientName: applicantName,
      email: applicantEmail,
      phone: applicantPhone,
      programId,
      programName,
      status: 'Submitted New Application',
      profileStatus: 'Pending',
      certificationDate: effectiveDate,
      certificationType: certificationOption === 'Recertification' ? 'Annual' : 'As Needed',
      signatureDataUrl: tenantSignatureUrl,
      allFormsSigned: Object.keys(documentSignatures).length >= certificationChecklist.filter((c: any) => c.included).length && Boolean(tosAgreement.accepted),
      submittedViaExternalLink: true,
      submittedAt,
      submitterInfo,
      employmentInfo,
      tosAgreement,
      certificationChecklist,
      documentSignatures,
      documentSignatureDates,
      generatedAttachments,
      combinedPacketFileId: combinedDoc?.id,
      creditCheck,
      portalAccessEnabled: true,
      portalPasswordSet: Boolean(portalPasswordHash),
      ...(portalPasswordHash ? { portalPasswordHash } : {}),
      notes: `[${readableTimestamp}] External Client 0059 Link: Application submitted by ${submitterInfo.submitterName} (${submitterInfo.submittedByType}) for ${applicantName} (${applicantEmail}${applicantPhone ? `, ${applicantPhone}` : ''}) at ${propertyName} Unit ${unitNumber}. TOS (${tosAgreement.url}): ${tosAgreement.accepted ? 'Agreed' : 'Pending'}. Stripe Credit Check: ${creditCheck ? `${creditCheck.status.toUpperCase()} (${creditCheck.stripePaymentIntentId || creditCheck.stripeSessionId || creditCheck.id})` : 'Pending/Signed'}. Captured ${Object.keys(documentSignatures).length} per-document signature(s) and compiled ${generatedAttachments.length} attachment(s) into checklist packet.\n`,
      documents: {
        app: Boolean(appDoc || generatedAttachments.length > 0),
        tic: Boolean(ticDoc || generatedAttachments.length > 0),
        qualificationDocs: Boolean(generatedAttachments.length > 0),
        consentToRelease: Boolean(consentDoc || rawTic.agreements?.criminalHistoryAck),
        programGuidelines: Boolean(guidelinesDoc || tosAgreement.accepted),
        acceptanceOfProgramRules: Boolean(rulesDoc || tosAgreement.accepted),
        creditCheckVerification: Boolean(creditCheckDoc || creditCheck?.status === 'passed' || creditCheck?.status === 'review_required'),
        applicationId: appDoc?.id,
        ticId: ticDoc?.id,
        consentId: consentDoc?.id,
        programGuidelinesId: guidelinesDoc?.id,
        acceptanceOfProgramRulesId: rulesDoc?.id,
        creditCheckVerificationId: creditCheckDoc?.id,
        incomeId: empDoc?.id,
        otherDocumentIds: generatedAttachments.map((a: any) => a.id),
      },
      ticData: normalizedTicData,
      verificationTrackers: [],
    };

    await setDoc(COLLECTION_NAME, profileId, applicationRecord);

    // Send confirmation email to the client using standardized helpdesk@myampcg.online correspondence
    const mailCfg = getMailConfig();
    const fromAddress = DEFAULT_HELPDESK_EMAIL;

    const safeName = escapeHtml(applicantName);
    const safeFileNo = escapeHtml(fileNumber);
    const safeProperty = escapeHtml(propertyName);
    const safeUnit = escapeHtml(unitNumber);
    const safeProgram = escapeHtml(programName);
    const safeCertType = escapeHtml(normalizedTicData.applicationType || certificationOption);
    const safeSubmitter = escapeHtml(`${submitterInfo.submitterName} (${submitterInfo.submittedByType})`);
    const safeHelpdesk = escapeHtml(fromAddress);
    const formattedIncome = totalAnnualIncome.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

    const htmlBody = `
      <div style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: #1e293b; max-width: 640px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #0f172a; color: #ffffff; padding: 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 20px; letter-spacing: 0.02em;">Application Confirmation — Form 0059 TIC</h1>
          <p style="margin: 6px 0 0 0; font-size: 12px; color: #94a3b8;">AMPCG Housing Compliance &amp; Subsidy Portal</p>
        </div>
        <div style="padding: 24px;">
          <p style="margin-top: 0;">Dear <strong>${safeName}</strong>,</p>
          <p>Thank you for submitting your <strong>0059 Tenant Income Certification Application</strong>. Your submission and compiled checklist packet have been received and placed in our <strong>Applications / Waitlist</strong> queue.</p>
          <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; margin: 18px 0;">
            <p style="margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase; color: #0f172a; font-weight: bold;">Application Receipt &amp; Waitlist Status</p>
            <p style="margin: 4px 0;"><strong>Confirmation / File #:</strong> <span style="font-family: monospace;">${safeFileNo}</span></p>
            <p style="margin: 4px 0;"><strong>Waitlist Status:</strong> Submitted New Application</p>
            <p style="margin: 4px 0;"><strong>Program:</strong> ${safeProgram}</p>
            <p style="margin: 4px 0;"><strong>Certification Type:</strong> ${safeCertType}</p>
            <p style="margin: 4px 0;"><strong>Development / Unit:</strong> ${safeProperty} — Unit ${safeUnit}</p>
            <p style="margin: 4px 0;"><strong>Submitter:</strong> ${safeSubmitter}</p>
            <p style="margin: 4px 0;"><strong>Terms of Service:</strong> Agreed (TOS.ampcg.online)</p>
            <p style="margin: 4px 0;"><strong>Household Size:</strong> ${sanitizedMembers.length} Member(s)</p>
            <p style="margin: 4px 0;"><strong>Reported Annual Income:</strong> ${escapeHtml(formattedIncome)}</p>
          </div>
          <div style="background-color: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 16px; margin: 18px 0;">
            <p style="margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase; color: #0369a1; font-weight: bold;">Client Self-Service Portal &amp; Helpdesk Access</p>
            <p style="margin: 4px 0; font-size: 13px;">Sign in anytime at <strong><a href="https://myampcg.online" style="color: #0284c7;">myampcg.online</a></strong> using your email (<strong>${escapeHtml(applicantEmail)}</strong>) and File # (<strong>${safeFileNo}</strong>) to check your application status, upload documents, or sign forms.</p>
            <p style="margin: 6px 0 0 0; font-size: 13px;">Need assistance? Submit an inquiry at <strong><a href="https://helpdesk.myampcg.online" style="color: #059669;">helpdesk.myampcg.online</a></strong> or reply directly to <a href="mailto:${safeHelpdesk}" style="color: #2563eb; font-weight: bold;">${safeHelpdesk}</a>.</p>
          </div>
          <p>An assigned compliance agent will select your application from the waitlist and initiate <strong>Application Review</strong>. Your compiled certification checklist PDF packet is attached for your records.</p>
          <p style="font-size: 12px; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 14px; margin-top: 20px;">
            Questions or document updates? Submit via <a href="https://helpdesk.myampcg.online" style="color: #059669; font-weight: bold;">helpdesk.myampcg.online</a> or reply directly to <a href="mailto:${safeHelpdesk}" style="color: #2563eb; font-weight: bold;">${safeHelpdesk}</a>.
          </p>
        </div>
      </div>
    `;

    const plainText = [
      `Dear ${applicantName},`,
      '',
      'Thank you for submitting your 0059 Tenant Income Certification Application.',
      'Your application has been placed on our Applications / Waitlist queue with status: Submitted New Application.',
      '',
      `Confirmation / File #: ${fileNumber}`,
      `Program: ${programName}`,
      `Certification Type: ${normalizedTicData.applicationType || certificationOption}`,
      `Development / Unit: ${propertyName} - Unit ${unitNumber}`,
      `Submitter: ${submitterInfo.submitterName} (${submitterInfo.submittedByType})`,
      'Terms of Service: Agreed (https://TOS.ampcg.online)',
      `Household Size: ${sanitizedMembers.length}`,
      `Reported Annual Income: ${formattedIncome}`,
      '',
      'Client Self-Service Portal: https://myampcg.online',
      `Sign in with Email (${applicantEmail}) & Confirmation File # (${fileNumber}) to check status, upload documents, and sign forms.`,
      'Client Support Helpdesk: https://helpdesk.myampcg.online',
      '',
      'An assigned compliance agent will select your application and initiate Application Review.',
      `For assistance, reply to ${fromAddress}.`,
    ].join('\n');

    const mailAttachments =
      combinedDoc && combinedDoc.content.includes('base64,')
        ? [
            {
              filename: combinedDoc.filename,
              content: Buffer.from(combinedDoc.content.split('base64,')[1], 'base64'),
              contentType: 'application/pdf',
            },
          ]
        : undefined;

    const mailSend = await sendMailViaConfiguredSmtp({
      from: `"AMPCG Application Desk" <${fromAddress}>`,
      to: applicantEmail,
      bcc: fromAddress,
      replyTo: fromAddress,
      subject: `Application Received (${fileNumber}) — 0059 Tenant Income Certification`,
      text: plainText,
      html: htmlBody,
      attachments: mailAttachments,
    });

    // Save receipt email in local 'emails' collection for audit visibility
    try {
      const emailLogId = `EML-APP-${Date.now()}`;
      await setDoc('emails', emailLogId, {
        id: emailLogId,
        from: fromAddress,
        to: applicantEmail,
        subject: `Application Received (${fileNumber}) — 0059 Tenant Income Certification`,
        body: htmlBody,
        timestamp: submittedAt,
        folder: 'SENT',
        status: 'READ',
        ownerId: 'local-user-id',
      });
    } catch (logErr) {
      console.warn('[Public 0059 TIC] Could not save email log record:', logErr);
    }

    res.status(201).json({
      success: true,
      application: stripSensitiveApplicationFields(applicationRecord),
      confirmationEmailSent: true,
      sentViaSmtp: mailSend.sentViaSmtp,
      helpdeskEmail: fromAddress,
      clientPortalUrl: 'https://myampcg.online',
      helpdeskPortalUrl: 'https://helpdesk.myampcg.online',
    });
  } catch (err: any) {
    console.error('[Public 0059 TIC] Submission error:', err);
    res.status(500).json({
      success: false,
      error: err?.message || 'Unable to submit 0059 Tenant Income Certification application.',
    });
  }
});

// Staff portal action: "Begin/Start Application" -> changes status to "Application Review" with reviewing agent details
router.post('/tic-applications/:id/begin-review', async (req, res) => {
  try {
    const id = cleanStr(req.params.id, 120);
    if (!id) {
      return res.status(400).json({ success: false, error: 'Application ID is required.' });
    }

    const mailCfg = getMailConfig();
    const helpdeskAddress = DEFAULT_HELPDESK_EMAIL;

    const agentName = cleanStr(req.body?.agentName, 160);
    const agentEmpId = cleanStr(req.body?.agentEmpId, 60) || 'STAFF';
    const agentEmail = cleanStr(req.body?.agentEmail, 200) || helpdeskAddress;

    if (!agentName) {
      return res.status(400).json({ success: false, error: 'Reviewing agent name is required.' });
    }

    const existing = (await getDoc(COLLECTION_NAME, id)) || req.body?.profile;
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Application record not found.' });
    }

    const previousStatus = normalizeWaitlistStatus(existing.status);
    const reviewStartedAt = new Date().toISOString();
    const readableTs = new Date(reviewStartedAt).toLocaleString();
    const reviewNote = `[${readableTs}] Agent Review Started: ${agentName} (ID: ${agentEmpId} | ${agentEmail}) clicked "Begin/Start Application". Status changed from "${previousStatus}" to "Application Review".\n`;

    const updatedRecord = {
      ...existing,
      id,
      status: 'Application Review',
      profileStatus: 'Active',
      reviewedByAgentName: agentName,
      reviewedByAgentEmpId: agentEmpId,
      reviewedByAgentEmail: agentEmail,
      reviewStartedAt,
      cancelledAt: undefined,
      cancelledByAgentName: undefined,
      cancelledByAgentEmpId: undefined,
      cancelledByAgentEmail: undefined,
      cancellationReason: undefined,
      notes: (existing.notes || '') + reviewNote,
    };

    await setDoc(COLLECTION_NAME, id, updatedRecord);

    const applicantEmail = cleanStr(existing.email, 200).toLowerCase();
    if (applicantEmail && isValidEmail(applicantEmail)) {
      const safeApplicant = escapeHtml(existing.clientName || 'Applicant');
      const safeFileNo = escapeHtml(existing.clientFileNumber || id);
      const safeAgent = escapeHtml(agentName);
      const safeEmpId = escapeHtml(agentEmpId);
      const safeAgentEmail = escapeHtml(agentEmail);
      const safeHelpdesk = escapeHtml(helpdeskAddress);

      const htmlBody = `
        <div style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: #1e293b; max-width: 640px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
          <div style="background-color: #0f172a; color: #ffffff; padding: 20px 24px;">
            <h1 style="margin: 0; font-size: 18px;">Application Status Update — Application Review</h1>
            <p style="margin: 4px 0 0 0; font-size: 12px; color: #94a3b8;">AMPCG Housing Compliance Portal</p>
          </div>
          <div style="padding: 24px;">
            <p style="margin-top: 0;">Dear <strong>${safeApplicant}</strong>,</p>
            <p>Your 0059 Tenant Income Certification application (<span style="font-family: monospace;">${safeFileNo}</span>) is now in <strong>Application Review</strong>.</p>
            <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; margin: 16px 0;">
              <p style="margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase; font-weight: bold; color: #0f172a;">Assigned Reviewing Agent</p>
              <p style="margin: 3px 0;"><strong>Agent:</strong> ${safeAgent} (ID: ${safeEmpId})</p>
              <p style="margin: 3px 0;"><strong>Agent Contact:</strong> ${safeAgentEmail}</p>
              <p style="margin: 3px 0;"><strong>Review Started:</strong> ${escapeHtml(readableTs)}</p>
            </div>
            <p style="font-size: 12px; color: #475569;">All correspondence and supporting documents may be sent to <a href="mailto:${safeHelpdesk}" style="color: #2563eb; font-weight: bold;">${safeHelpdesk}</a>.</p>
          </div>
        </div>
      `;

      await sendMailViaConfiguredSmtp({
        from: `"AMPCG Application Desk" <${helpdeskAddress}>`,
        to: applicantEmail,
        bcc: helpdeskAddress,
        replyTo: helpdeskAddress,
        subject: `Application Review Started (${existing.clientFileNumber || id}) — Assigned to ${agentName}`,
        text: `Dear ${existing.clientName || 'Applicant'},\n\nYour 0059 Tenant Income Certification application (${existing.clientFileNumber || id}) has moved to "Application Review".\n\nAssigned Reviewing Agent: ${agentName} (ID: ${agentEmpId} | ${agentEmail})\nReview Started: ${readableTs}\n\nFor assistance or document updates, reply to ${helpdeskAddress}.`,
        html: htmlBody,
      }).catch((e) => console.warn('[Public 0059 TIC] Review notice email skipped:', e));
    }

    res.json({
      success: true,
      application: stripSensitiveApplicationFields(updatedRecord),
    });
  } catch (err: any) {
    console.error('[Public 0059 TIC] Begin review error:', err);
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to begin application review.',
    });
  }
});

// Staff portal action: "Cancel Application" -> marks waitlist application Cancelled with audit trail & notice
router.post('/tic-applications/:id/cancel', async (req, res) => {
  try {
    const id = cleanStr(req.params.id, 120);
    if (!id) {
      return res.status(400).json({ success: false, error: 'Application ID is required.' });
    }

    const mailCfg = getMailConfig();
    const helpdeskAddress = DEFAULT_HELPDESK_EMAIL;

    const agentName = cleanStr(req.body?.agentName, 160) || 'Compliance Staff';
    const agentEmpId = cleanStr(req.body?.agentEmpId, 60) || 'STAFF';
    const agentEmail = cleanStr(req.body?.agentEmail, 200) || helpdeskAddress;
    const reason = cleanStr(req.body?.reason, 500) || 'Cancelled by staff from Applications / Waitlist queue.';

    const existing = (await getDoc(COLLECTION_NAME, id)) || req.body?.profile;
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Application record not found.' });
    }

    const previousStatus = normalizeWaitlistStatus(existing.status);
    const cancelledAt = new Date().toISOString();
    const readableTs = new Date(cancelledAt).toLocaleString();
    const cancelNote = `[${readableTs}] Application Cancelled: ${agentName} (ID: ${agentEmpId} | ${agentEmail}) cancelled application from "${previousStatus}". Reason: ${reason}\n`;

    const updatedRecord = {
      ...existing,
      id,
      status: 'Cancelled',
      profileStatus: 'Inactive',
      cancelledAt,
      cancelledByAgentName: agentName,
      cancelledByAgentEmpId: agentEmpId,
      cancelledByAgentEmail: agentEmail,
      cancellationReason: reason,
      notes: (existing.notes || '') + cancelNote,
    };

    await setDoc(COLLECTION_NAME, id, updatedRecord);

    const applicantEmail = cleanStr(existing.email, 200).toLowerCase();
    if (applicantEmail && isValidEmail(applicantEmail)) {
      const safeApplicant = escapeHtml(existing.clientName || 'Applicant');
      const safeFileNo = escapeHtml(existing.clientFileNumber || id);
      const safeReason = escapeHtml(reason);
      const safeHelpdesk = escapeHtml(helpdeskAddress);

      await sendMailViaConfiguredSmtp({
        from: `"AMPCG Application Desk" <${helpdeskAddress}>`,
        to: applicantEmail,
        bcc: helpdeskAddress,
        replyTo: helpdeskAddress,
        subject: `Application Cancelled (${existing.clientFileNumber || id}) — 0059 Tenant Income Certification`,
        text: `Dear ${existing.clientName || 'Applicant'},\n\nYour 0059 Tenant Income Certification application (${existing.clientFileNumber || id}) has been marked as Cancelled.\n\nReason: ${reason}\n\nIf you believe this was in error or wish to reapply, please contact ${helpdeskAddress}.`,
        html: `
          <div style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: #1e293b; max-width: 640px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
            <div style="background-color: #0f172a; color: #ffffff; padding: 20px 24px;">
              <h1 style="margin: 0; font-size: 18px;">Application Status Notice — Cancelled</h1>
              <p style="margin: 4px 0 0 0; font-size: 12px; color: #94a3b8;">AMPCG Housing Compliance Portal</p>
            </div>
            <div style="padding: 24px;">
              <p style="margin-top: 0;">Dear <strong>${safeApplicant}</strong>,</p>
              <p>Your 0059 Tenant Income Certification application (<span style="font-family: monospace;">${safeFileNo}</span>) has been cancelled and removed from the active review queue.</p>
              <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; margin: 16px 0;">
                <p style="margin: 0;"><strong>Notes:</strong> ${safeReason}</p>
              </div>
              <p style="font-size: 12px; color: #475569;">Questions? Reply directly to <a href="mailto:${safeHelpdesk}" style="color: #2563eb; font-weight: bold;">${safeHelpdesk}</a>.</p>
            </div>
          </div>
        `,
      }).catch((e) => console.warn('[Public 0059 TIC] Cancellation email skipped:', e));
    }

    res.json({
      success: true,
      application: stripSensitiveApplicationFields(updatedRecord),
    });
  } catch (err: any) {
    console.error('[Public 0059 TIC] Cancel application error:', err);
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to cancel application.',
    });
  }
});

// Download the compiled combined PDF packet for an application
router.get('/tic-applications/:id/packet.pdf', async (req: Request, res: Response) => {
  try {
    const id = cleanStr(req.params.id, 120);
    if (!id) {
      return res.status(400).json({ success: false, error: 'Missing application ID.' });
    }
    const existing = await getDoc(COLLECTION_NAME, id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Application record not found.' });
    }
    const attachments = Array.isArray(existing.generatedAttachments) ? existing.generatedAttachments : [];
    const combined = attachments.find((a: any) => a.isCombinedPacket || a.key === 'combined_packet') || attachments[0];
    if (!combined || !combined.content) {
      return res.status(404).json({ success: false, error: 'No compiled packet PDF available for this application.' });
    }
    const base64 = String(combined.content).includes('base64,')
      ? String(combined.content).split('base64,')[1]
      : String(combined.content);
    const pdfBuffer = Buffer.from(base64, 'base64');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${combined.filename || 'Combined_Packet.pdf'}"`);
    return res.send(pdfBuffer);
  } catch (err: any) {
    console.error('[Public 0059 TIC] Packet PDF fetch error:', err);
    return res.status(500).json({ success: false, error: 'Failed to load compiled packet PDF.' });
  }
});

// Persist generated TIC linkage back to an external waitlist application
router.post('/tic-applications/:id/link-tic', async (req: Request, res: Response) => {
  try {
    const id = cleanStr(req.params.id, 120);
    if (!id) {
      return res.status(400).json({ success: false, error: 'Missing application ID.' });
    }
    const existing = await getDoc(COLLECTION_NAME, id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Application record not found.' });
    }
    const ticId = cleanStr(req.body?.ticId, 120);
    const agentName = cleanStr(req.body?.agentName, 120) || 'Compliance Staff';
    const readableTs = new Date().toLocaleString();
    const hasSignatureUpdate = req.body?.needsClientSignature === false || Boolean(req.body?.allFormsSigned);

    const nextDocuments = {
      ...(existing.documents || {}),
      ...(req.body?.documents && typeof req.body.documents === 'object' ? req.body.documents : {}),
      tic: true,
      ...(ticId ? { ticId } : {}),
    };

    const incomingAttachments = Array.isArray(req.body?.generatedAttachments)
      ? req.body.generatedAttachments
          .slice(0, 12)
          .filter((att: any) => typeof att?.content === 'string' && att.content.startsWith('data:application/pdf;base64,'))
          .map((att: any, idx: number) => ({
            id: cleanStr(att.id, 120) || `att-${Date.now()}-${idx}`,
            order: Number(att.order) ?? idx,
            key: cleanStr(att.key, 80),
            title: cleanStr(att.title, 200),
            filename: cleanStr(att.filename, 180) || `document_${idx + 1}.pdf`,
            mimeType: 'application/pdf',
            size: cleanNum(att.size) || Math.round((att.content.length * 3) / 4),
            content: String(att.content).slice(0, 8_000_000),
            isCombinedPacket: Boolean(att.isCombinedPacket),
            uploadDate: cleanStr(att.uploadDate, 40) || new Date().toLocaleDateString('en-US'),
            signatureDate: cleanStr(att.signatureDate, 40) || existing.certificationDate,
          }))
      : null;

    const updatedRecord = {
      ...existing,
      id,
      ...(typeof req.body?.signatureDataUrl === 'string' && req.body.signatureDataUrl.startsWith('data:image/')
        ? { signatureDataUrl: req.body.signatureDataUrl.slice(0, 500000) }
        : {}),
      ...(typeof req.body?.allFormsSigned === 'boolean' ? { allFormsSigned: req.body.allFormsSigned } : {}),
      ...(typeof req.body?.needsClientSignature === 'boolean'
        ? { needsClientSignature: req.body.needsClientSignature }
        : {}),
      ...(req.body?.documentSignatures && typeof req.body.documentSignatures === 'object'
        ? { documentSignatures: req.body.documentSignatures }
        : {}),
      ...(req.body?.documentSignatureDates && typeof req.body.documentSignatureDates === 'object'
        ? { documentSignatureDates: req.body.documentSignatureDates }
        : {}),
      ...(Array.isArray(req.body?.certificationChecklist)
        ? { certificationChecklist: req.body.certificationChecklist.slice(0, 20) }
        : {}),
      ...(Array.isArray(req.body?.customChecklistItems)
        ? { customChecklistItems: req.body.customChecklistItems.slice(0, 30) }
        : {}),
      ...(typeof req.body?.combinedPacketFileId === 'string' && req.body.combinedPacketFileId
        ? { combinedPacketFileId: cleanStr(req.body.combinedPacketFileId, 120) }
        : {}),
      ...(incomingAttachments && incomingAttachments.length > 0 ? { generatedAttachments: incomingAttachments } : {}),
      documents: nextDocuments,
      ...(req.body?.ticData && typeof req.body.ticData === 'object'
        ? { ticData: { ...(existing.ticData || {}), ...req.body.ticData } }
        : {}),
      notes:
        (existing.notes || '') +
        (hasSignatureUpdate
          ? `[${readableTs}] Client signatures completed and packet updated by ${agentName}.\n`
          : `[${readableTs}] 0059 TIC Generated by ${agentName}.\n`),
    };
    await setDoc(COLLECTION_NAME, id, updatedRecord);
    res.json({ success: true, application: stripSensitiveApplicationFields(updatedRecord) });
  } catch (err: any) {
    console.error('[Public 0059 TIC] Link TIC error:', err);
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to link generated TIC to application.',
    });
  }
});

// Delete a generated PDF attachment from an external application record
router.delete('/tic-applications/:id/attachments/:fileId', async (req: Request, res: Response) => {
  try {
    const id = cleanStr(req.params.id, 120);
    const fileId = cleanStr(req.params.fileId, 160);
    if (!id || !fileId) {
      return res.status(400).json({ success: false, error: 'Missing application ID or file ID.' });
    }
    const existing = await getDoc(COLLECTION_NAME, id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Application record not found.' });
    }

    const prevAttachments = Array.isArray(existing.generatedAttachments) ? existing.generatedAttachments : [];
    const removedDoc = prevAttachments.find((a: any) => a.id === fileId);
    const nextAttachments = prevAttachments.filter((a: any) => a.id !== fileId);

    const prevDocs = existing.documents || {};
    const nextOtherIds = Array.isArray(prevDocs.otherDocumentIds)
      ? prevDocs.otherDocumentIds.filter((fid: string) => fid !== fileId)
      : [];

    const nextDocs: Record<string, any> = {
      ...prevDocs,
      otherDocumentIds: nextOtherIds,
    };

    if (prevDocs.applicationId === fileId) {
      delete nextDocs.applicationId;
      nextDocs.app = false;
    }
    if (prevDocs.ticId === fileId) {
      delete nextDocs.ticId;
      nextDocs.tic = false;
    }
    if (prevDocs.consentId === fileId) {
      delete nextDocs.consentId;
      nextDocs.consentToRelease = false;
    }
    if (prevDocs.qualificationDocsId === fileId) {
      delete nextDocs.qualificationDocsId;
      nextDocs.qualificationDocs = false;
    }
    if (prevDocs.programGuidelinesId === fileId) {
      delete nextDocs.programGuidelinesId;
      nextDocs.programGuidelines = false;
    }
    if (prevDocs.acceptanceOfProgramRulesId === fileId) {
      delete nextDocs.acceptanceOfProgramRulesId;
      nextDocs.acceptanceOfProgramRules = false;
    }
    if (prevDocs.incomeId === fileId) {
      delete nextDocs.incomeId;
    }
    if (prevDocs.customChecklistDocs && typeof prevDocs.customChecklistDocs === 'object') {
      const updatedCustom: Record<string, any> = { ...prevDocs.customChecklistDocs };
      for (const [ck, cv] of Object.entries(updatedCustom)) {
        if (cv && (cv as any).fileId === fileId) {
          updatedCustom[ck] = { ...(cv as any), checked: false, fileId: undefined };
        }
      }
      nextDocs.customChecklistDocs = updatedCustom;
    }

    const nextChecklist = Array.isArray(existing.certificationChecklist)
      ? existing.certificationChecklist.map((item: any) => {
          if (removedDoc && (item.key === removedDoc.key || item.filename === removedDoc.filename)) {
            return { ...item, status: 'Pending' };
          }
          return item;
        })
      : existing.certificationChecklist;

    const readableTs = new Date().toLocaleString();
    const removedLabel = removedDoc?.filename || removedDoc?.title || fileId;
    const updatedRecord = {
      ...existing,
      id,
      generatedAttachments: nextAttachments,
      combinedPacketFileId: existing.combinedPacketFileId === fileId ? '' : existing.combinedPacketFileId,
      documents: nextDocs,
      certificationChecklist: nextChecklist,
      notes: (existing.notes || '') + `[${readableTs}] Generated PDF '${removedLabel}' removed from application attachments.\n`,
    };

    await setDoc(COLLECTION_NAME, id, updatedRecord);
    return res.json({ success: true, application: stripSensitiveApplicationFields(updatedRecord) });
  } catch (err: any) {
    console.error('[Public 0059 TIC] Delete attachment error:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to delete application attachment.',
    });
  }
});

export default router;
