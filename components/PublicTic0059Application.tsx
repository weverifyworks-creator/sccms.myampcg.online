import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CertificationChecklistItem,
  CreditCheckRecord,
  CustomComplianceChecklistTemplate,
  EmploymentDisclosureInfo,
  GeneratedAttachmentDoc,
  LihtcTicFormData,
  StripeCreditCheckConfig,
  SubmitterInfo,
  TicAsset,
  TicHouseholdMember,
  TicIncome,
  TosAgreementInfo,
} from '../types';
import SignaturePad from './SignaturePad';
import PdfCanvasViewer from './PdfCanvasViewer';
import StripeCreditCheckWidget from './StripeCreditCheckWidget';
import {
  PAYMENT_STANDARDS_TABLE,
  evaluatePaymentStandardIncome,
  normalizeBedroomKey,
} from '../utils/paymentStandards';
import {
  buildCertificationChecklistItems,
  compileApplicationPacket,
  generateChecklistCoverPdfBytes,
  generateChecklistDocumentPreviewBytes,
} from '../services/applicationPacketPdfService';
import {
  AlertCircle,
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  Home,
  Info,
  Landmark,
  Plus,
  Printer,
  Send,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';

const AMPCG_LOGO_URL = '/ampcgfoundationlogo.png';
const AMPCG_LOGO_FALLBACK_URL = '/amp_compliance_cms_logo.png';
const EHO_LOGO_URL = '/eho-logo.svg';

export function isPublic0059ApplicationRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const search = new URLSearchParams(window.location.search);
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return (
    search.get('apply') === '0059' ||
    search.get('page') === 'apply-0059' ||
    path.includes('/apply-0059') ||
    path.includes('/apply/0059') ||
    hash.includes('apply-0059') ||
    hash.includes('apply/0059')
  );
}

interface PublicProgramOption {
  id: string;
  name: string;
  awardAmount?: string;
  requirements?: string;
}

interface PublicPropertyOption {
  id: string;
  name: string;
  address?: string;
}

type ApplicationTypeChoice =
  | 'Initial Certification ** New M/I'
  | 'Recertification'
  | 'Report a Change';

const createBlankMember = (index: number): TicHouseholdMember => ({
  id: `m-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
  lastName: '',
  firstName: '',
  relationship: index === 0 ? 'HEAD' : '',
  dob: '',
  email: '',
  studentStatus: 'NA',
  ssnLastFour: '',
  sex: '',
  ethnicity: '',
  race: [],
  disabled: '',
});

const RACE_OPTIONS = [
  { code: '1', label: 'White' },
  { code: '2', label: 'Black/African American' },
  { code: '3', label: 'American Indian/Alaska Native' },
  { code: '4', label: 'Asian' },
  { code: '5', label: 'Native Hawaiian/Pacific Islander' },
];

type SigPadHandle = { clear: () => void; isEmpty: () => boolean; toDataURL: () => string | null } | null;

const PublicTic0059Application: React.FC = () => {
  const todayStr = new Date().toISOString().split('T')[0];

  const [programs, setPrograms] = useState<PublicProgramOption[]>([]);
  const [properties, setProperties] = useState<PublicPropertyOption[]>([]);
  const [customChecklistItems, setCustomChecklistItems] = useState<CustomComplianceChecklistTemplate[]>([]);
  const [creditCheckConfig, setCreditCheckConfig] = useState<StripeCreditCheckConfig | null>(null);
  const [creditCheckRecord, setCreditCheckRecord] = useState<CreditCheckRecord | null>(null);
  const [selectedProgramId, setSelectedProgramId] = useState<string>('prog-lihtc-0059');
  const [selectedProgramName, setSelectedProgramName] = useState<string>(
    '0059 Tenant Income Certification (LIHTC / HCVP)'
  );

  const [applicationType, setApplicationType] = useState<ApplicationTypeChoice>(
    'Initial Certification ** New M/I'
  );
  const [applicantEmail, setApplicantEmail] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [portalPassword, setPortalPassword] = useState('');

  // LEP, Head identifiers & Contact details (HCVP Housing Application)
  const [needsOtherLanguage, setNeedsOtherLanguage] = useState<'Yes' | 'No' | ''>('No');
  const [preferredLanguage, setPreferredLanguage] = useState('');
  const [legalNameMatchesSsc, setLegalNameMatchesSsc] = useState<'Yes' | 'No' | ''>('No');
  const [usedOtherNamesOrSsn, setUsedOtherNamesOrSsn] = useState<'Yes' | 'No' | ''>('No');
  const [otherNamesExplanation, setOtherNamesExplanation] = useState('');
  const [currentAddress, setCurrentAddress] = useState('');
  const [aptNo, setAptNo] = useState('');
  const [city, setCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [zip, setZip] = useState('');
  const [homePhone, setHomePhone] = useState('');
  const [workPhone, setWorkPhone] = useState('');

  // Emergency Contact
  const [emgName, setEmgName] = useState('');
  const [emgRelationship, setEmgRelationship] = useState('');
  const [emgAddress, setEmgAddress] = useState('');
  const [emgCity, setEmgCity] = useState('');
  const [emgState, setEmgState] = useState('');
  const [emgZip, setEmgZip] = useState('');
  const [emgPhone, setEmgPhone] = useState('');
  const [emgEmail, setEmgEmail] = useState('');

  // Household Follow-Up Questions
  const [ftStudentOver18, setFtStudentOver18] = useState<'Yes' | 'No' | ''>('No');
  const [ftStudentSchool, setFtStudentSchool] = useState('');
  const [spouseAbsent, setSpouseAbsent] = useState<'Yes' | 'No' | ''>('No');
  const [spouseAbsentWhere, setSpouseAbsentWhere] = useState('');
  const [spouseAbsentReturn, setSpouseAbsentReturn] = useState('');
  const [spouseAbsentIncome, setSpouseAbsentIncome] = useState<'Yes' | 'No' | ''>('');
  const [needsSpecialAccom, setNeedsSpecialAccom] = useState<'Yes' | 'No' | ''>('No');
  const [specialAccomDetails, setSpecialAccomDetails] = useState('');
  const [needsLiveInAide, setNeedsLiveInAide] = useState<'Yes' | 'No' | ''>('No');

  // Expenses & Rental / History (Optional / Leave blank if unknown)
  const [previousYearTaxIncome, setPreviousYearTaxIncome] = useState('');
  const [outsideBillAssistance, setOutsideBillAssistance] = useState<'Yes' | 'No' | ''>('');
  const [outsideBillDetails, setOutsideBillDetails] = useState('');
  const [pendingBenefits, setPendingBenefits] = useState<'Yes' | 'No' | ''>('');
  const [pendingBenefitsDetails, setPendingBenefitsDetails] = useState('');
  const [medicalExpensesAnnual, setMedicalExpensesAnnual] = useState<number>(0);
  const [attendantCareExpenses, setAttendantCareExpenses] = useState('');
  const [childCareMonthly, setChildCareMonthly] = useState<number>(0);
  const [childCareProvider, setChildCareProvider] = useState('');
  const [previousHousingAssistance, setPreviousHousingAssistance] = useState<'Yes' | 'No' | ''>('');
  const [previousHousingDetails, setPreviousHousingDetails] = useState('');
  const [evictedOrAskedToMove, setEvictedOrAskedToMove] = useState<'Yes' | 'No' | ''>('');
  const [currentLandlordName, setCurrentLandlordName] = useState('');
  const [currentLandlordContact, setCurrentLandlordContact] = useState('');
  const [currentLandlordEmail, setCurrentLandlordEmail] = useState('');
  const [previousLandlordName, setPreviousLandlordName] = useState('');
  const [previousLandlordContact, setPreviousLandlordContact] = useState('');
  const [previousLandlordEmail, setPreviousLandlordEmail] = useState('');
  const [personalReference1, setPersonalReference1] = useState('');
  const [personalReference2, setPersonalReference2] = useState('');
  const [vehicles, setVehicles] = useState('');
  const [hasPet, setHasPet] = useState<'Yes' | 'No' | ''>('');
  const [petDescription, setPetDescription] = useState('');

  // Zero Income Affidavit State
  const [declaredZeroIncome, setDeclaredZeroIncome] = useState(false);
  const [zeroAffidavitPrintName, setZeroAffidavitPrintName] = useState('');
  const [zeroAffidavitSsnLast4, setZeroAffidavitSsnLast4] = useState('');
  const [zeroAffidavitDate, setZeroAffidavitDate] = useState(todayStr);
  const [includeSoleSupport, setIncludeSoleSupport] = useState(false);
  const [soleSupportName, setSoleSupportName] = useState('');
  const [soleSupportDate, setSoleSupportDate] = useState(todayStr);

  // Submitter Details (Self vs Authorized Preparer / Caseworker)
  const [submittedByType, setSubmittedByType] = useState<SubmitterInfo['submittedByType']>('Applicant (Self)');
  const [submitterName, setSubmitterName] = useState('');
  const [submitterRole, setSubmitterRole] = useState('Head of Household');
  const [submitterOrganization, setSubmitterOrganization] = useState('');
  const [submitterEmail, setSubmitterEmail] = useState('');
  const [submitterPhone, setSubmitterPhone] = useState('');

  // Employment & Self-Employment Radio Disclosure
  const [employmentSelection, setEmploymentSelection] =
    useState<EmploymentDisclosureInfo['employmentSelection']>('not_employed');
  const [employerName, setEmployerName] = useState('');
  const [employerAddress, setEmployerAddress] = useState('');
  const [employerPhone, setEmployerPhone] = useState('');
  const [employerEmail, setEmployerEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [empStartDate, setEmpStartDate] = useState('');
  const [payFrequency, setPayFrequency] = useState('Bi-Weekly');
  const [estimatedGrossAnnual, setEstimatedGrossAnnual] = useState<number>(0);

  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [businessStartDate, setBusinessStartDate] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [estimatedNetAnnual, setEstimatedNetAnnual] = useState<number>(0);
  const [businessDescription, setBusinessDescription] = useState('');

  // Agreements & Authorizations
  const [reasonableAccomAck, setReasonableAccomAck] = useState(false);
  const [eligibilityHearingAck, setEligibilityHearingAck] = useState(false);
  const [criminalAuthAck, setCriminalAuthAck] = useState(false);
  const [criminalLegalName, setCriminalLegalName] = useState('');
  const [criminalMaidenNames, setCriminalMaidenNames] = useState('');
  const [criminalDob, setCriminalDob] = useState('');
  const [tosAccepted, setTosAccepted] = useState(false);
  const [programRulesAccepted, setProgramRulesAccepted] = useState(false);
  const [certifyAccuracy, setCertifyAccuracy] = useState(false);

  // PDF Preview Modal State (for Cover Checklist / Per-Document / Packet preview)
  const [previewPdf, setPreviewPdf] = useState<{ title: string; filename: string; url: string } | null>(null);
  const [isPreviewGenerating, setIsPreviewGenerating] = useState(false);
  const [previewingDocKey, setPreviewingDocKey] = useState<string | null>(null);

  // Per-Document Required Checklist Signatures
  const [documentSignatures, setDocumentSignatures] = useState<Record<string, string>>({});
  const [documentSignatureDates, setDocumentSignatureDates] = useState<Record<string, string>>({});
  const [appliedFromPrimaryKeys, setAppliedFromPrimaryKeys] = useState<Record<string, boolean>>({});
  const [primaryHeadSigUrl, setPrimaryHeadSigUrl] = useState<string | null>(null);

  // Additional Adult Signatures
  const [showSpouseSig, setShowSpouseSig] = useState(false);
  const [spousePrintedName, setSpousePrintedName] = useState('');
  const [showOtherAdultSig, setShowOtherAdultSig] = useState(false);
  const [otherAdultPrintedName, setOtherAdultPrintedName] = useState('');

  const [formData, setFormData] = useState<LihtcTicFormData>(() => {
    const head = createBlankMember(0);
    return {
      certificationOption: 'Initial Certification',
      otherTransferUnit: '',
      effectiveDate: todayStr,
      moveInDate: todayStr,
      propertyId: '',
      propertyName: '',
      county: '',
      bin: '',
      cmts: '',
      unitNumber: '',
      bedrooms: '1',
      address: '',
      householdMembers: [head],
      incomes: [
        {
          memberId: head.id,
          employmentWages: 0,
          socSecurityPensions: 0,
          publicAssistance: 0,
          otherIncome: 0,
        },
      ],
      assets: [],
      totalNonNecessaryPersonalProperty: 0,
      currentIncomeLimit: 0,
      programSelections: {},
      isOverIncome: false,
      tenantPaidRent: 0,
      utilityAllowance: 0,
      rentalAssistance: 0,
      otherFees: 0,
      applicableRentLimit: 0,
      isFederalAssistance: 'No',
      federalAssistanceType: '',
      otherFederalAssistance: '',
      areAllFullTimeStudents: 'No',
      studentExplanationCode: '',
      studentExplanationDocAttached: false,
      doNotWishToFurnishDemographics: false,
      tenantSignatureDates: [todayStr],
      ownerSignatureDate: '',
      incomeWorksheets: [],
    };
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    fileNumber: string;
    applicantName: string;
    applicantEmail: string;
    status: string;
    programName: string;
    applicationType: string;
    helpdeskEmail: string;
    submittedAt: string;
    isOverIncome?: boolean;
    overIncomeComment?: string;
    zeroIncomeSigned?: boolean;
    combinedPacketDoc?: GeneratedAttachmentDoc;
    individualDocs?: GeneratedAttachmentDoc[];
    checklistItems?: CertificationChecklistItem[];
    employmentSelection?: string;
  } | null>(null);

  const sigPadRef = useRef<SigPadHandle>(null);
  const spouseSigPadRef = useRef<SigPadHandle>(null);
  const otherAdultSigPadRef = useRef<SigPadHandle>(null);
  const zeroIncomeSigPadRef = useRef<SigPadHandle>(null);
  const soleSupportSigPadRef = useRef<SigPadHandle>(null);
  const criminalSigPadRef = useRef<SigPadHandle>(null);
  const docSigPadRefs = useRef<Record<string, SigPadHandle | null>>({});

  useEffect(() => {
    let active = true;
    fetch('/api/public/programs')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const progs: PublicProgramOption[] = Array.isArray(data.programs) ? data.programs : [];
        const props: PublicPropertyOption[] = Array.isArray(data.properties) ? data.properties : [];
        const customItems: CustomComplianceChecklistTemplate[] = Array.isArray(data.customChecklistItems)
          ? data.customChecklistItems
          : [];
        setPrograms(progs);
        setProperties(props);
        setCustomChecklistItems(customItems);
        if (data.stripeCreditCheckConfig) {
          setCreditCheckConfig(data.stripeCreditCheckConfig);
        }
        if (progs.length > 0) {
          setSelectedProgramId(progs[0].id);
          setSelectedProgramName(progs[0].name);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Sync top certification drop select into TIC certificationOption
  const handleApplicationTypeSelect = (choice: ApplicationTypeChoice) => {
    setApplicationType(choice);
    setFormData((prev) => ({
      ...prev,
      certificationOption:
        choice === 'Initial Certification ** New M/I'
          ? 'Initial Certification'
          : choice === 'Recertification'
          ? 'Recertification'
          : 'Other',
      otherTransferUnit: choice === 'Report a Change' ? prev.otherTransferUnit || 'Report a Change' : prev.otherTransferUnit,
    }));
  };

  // Keep incomes synced with household members
  useEffect(() => {
    setFormData((prev) => {
      const syncedIncomes: TicIncome[] = prev.householdMembers.map((m) => {
        const found = prev.incomes.find((i) => i.memberId === m.id);
        return (
          found || {
            memberId: m.id,
            employmentWages: 0,
            socSecurityPensions: 0,
            publicAssistance: 0,
            otherIncome: 0,
          }
        );
      });
      if (
        syncedIncomes.length === prev.incomes.length &&
        syncedIncomes.every((s, idx) => s.memberId === prev.incomes[idx]?.memberId)
      ) {
        return prev;
      }
      return { ...prev, incomes: syncedIncomes };
    });
  }, [formData.householdMembers]);

  // Auto-toggle spouse/additional adult signature panels if spouse/co-head or 2+ adults exist
  useEffect(() => {
    const hasSpouseOrCoHead = formData.householdMembers.some((m, idx) => {
      if (idx === 0) return false;
      const rel = (m.relationship || '').toLowerCase();
      return rel.includes('spouse') || rel.includes('co-head') || rel.includes('cohead');
    });
    if (hasSpouseOrCoHead && !showSpouseSig) {
      setShowSpouseSig(true);
    }
    if (formData.householdMembers.length >= 3 && !showOtherAdultSig) {
      setShowOtherAdultSig(true);
    }
  }, [formData.householdMembers, showSpouseSig, showOtherAdultSig]);

  const totalAnnualIncome = useMemo(
    () =>
      formData.incomes.reduce(
        (sum, i) =>
          sum +
          (i.employmentWages || 0) +
          (i.socSecurityPensions || 0) +
          (i.publicAssistance || 0) +
          (i.otherIncome || 0),
        0
      ),
    [formData.incomes]
  );

  const isZeroIncomeRequired = declaredZeroIncome || totalAnnualIncome === 0;

  const paymentStandardEval = useMemo(
    () =>
      evaluatePaymentStandardIncome(
        totalAnnualIncome,
        formData.bedrooms,
        formData.currentIncomeLimit
      ),
    [totalAnnualIncome, formData.bedrooms, formData.currentIncomeLimit]
  );

  const totalAssetCashValue = useMemo(
    () =>
      formData.assets.reduce((sum, a) => sum + (a.cashValue || 0), 0) +
      (formData.totalNonNecessaryPersonalProperty || 0),
    [formData.assets, formData.totalNonNecessaryPersonalProperty]
  );

  const totalAssetAnnualIncome = useMemo(
    () =>
      formData.assets.reduce(
        (sum, a) => sum + (a.cashValue || 0) * ((a.ai || 0) > 1 ? (a.ai || 0) / 100 : a.ai || 0),
        0
      ),
    [formData.assets]
  );

  const totalMonthlyTenantRent = useMemo(
    () => (formData.tenantPaidRent || 0) + (formData.utilityAllowance || 0) + (formData.otherFees || 0),
    [formData.tenantPaidRent, formData.utilityAllowance, formData.otherFees]
  );

  // Sync Head of Household defaults into Zero Income Affidavit, Criminal Auth & Submitter Info
  useEffect(() => {
    const head = formData.householdMembers[0];
    const fullName = `${head.firstName} ${head.lastName}`.trim();
    if (fullName && !zeroAffidavitPrintName) setZeroAffidavitPrintName(fullName);
    if (head.ssnLastFour && !zeroAffidavitSsnLast4) setZeroAffidavitSsnLast4(head.ssnLastFour);
    if (fullName && !criminalLegalName) setCriminalLegalName(fullName);
    if (head.dob && !criminalDob) setCriminalDob(head.dob);
  }, [
    formData.householdMembers,
    zeroAffidavitPrintName,
    zeroAffidavitSsnLast4,
    criminalLegalName,
    criminalDob,
  ]);

  const submitterInfoObj: SubmitterInfo = useMemo(() => {
    const head = formData.householdMembers[0];
    const headFull = `${head.firstName} ${head.lastName}`.trim();
    const isSelf = submittedByType === 'Applicant (Self)';
    return {
      submittedByType,
      submitterName: submitterName.trim() || (isSelf ? headFull : ''),
      submitterRole: submitterRole.trim() || (isSelf ? 'Head of Household' : 'Authorized Representative'),
      submitterOrganization: submitterOrganization.trim() || (isSelf ? 'Direct Client Submission' : ''),
      submitterEmail: submitterEmail.trim() || (isSelf ? applicantEmail.trim() : ''),
      submitterPhone: submitterPhone.trim() || (isSelf ? applicantPhone.trim() || homePhone.trim() : ''),
    };
  }, [
    submittedByType,
    submitterName,
    submitterRole,
    submitterOrganization,
    submitterEmail,
    submitterPhone,
    formData.householdMembers,
    applicantEmail,
    applicantPhone,
    homePhone,
  ]);

  const employmentInfoObj: EmploymentDisclosureInfo = useMemo(() => {
    const isCurrentlyEmployed = employmentSelection === 'employed' || employmentSelection === 'both';
    const isSelfEmployed = employmentSelection === 'self_employed' || employmentSelection === 'both';
    return {
      employmentSelection,
      isCurrentlyEmployed,
      isSelfEmployed,
      employerName: employerName.trim(),
      employerAddress: employerAddress.trim(),
      employerPhone: employerPhone.trim(),
      employerEmail: employerEmail.trim(),
      jobTitle: jobTitle.trim(),
      startDate: empStartDate,
      payFrequency,
      estimatedGrossAnnual,
      businessName: businessName.trim(),
      businessType: businessType.trim(),
      businessStartDate,
      businessAddress: businessAddress.trim(),
      estimatedNetAnnual,
      businessDescription: businessDescription.trim(),
    };
  }, [
    employmentSelection,
    employerName,
    employerAddress,
    employerPhone,
    employerEmail,
    jobTitle,
    empStartDate,
    payFrequency,
    estimatedGrossAnnual,
    businessName,
    businessType,
    businessStartDate,
    businessAddress,
    estimatedNetAnnual,
    businessDescription,
  ]);

  const tosAgreementObj: TosAgreementInfo = useMemo(
    () => ({
      accepted: tosAccepted,
      url: 'https://TOS.ampcg.online',
      acceptedAt: tosAccepted ? new Date().toISOString() : undefined,
      signedName: submitterInfoObj.submitterName || undefined,
    }),
    [tosAccepted, submitterInfoObj.submitterName]
  );

  const liveChecklistItems = useMemo(() => {
    const head = formData.householdMembers[0];
    const headFull = `${head.firstName} ${head.lastName}`.trim() || 'Applicant';
    return buildCertificationChecklistItems({
      fileNumber: 'PREVIEW',
      applicantName: headFull,
      applicantEmail: applicantEmail.trim() || 'pending@applicant',
      applicantPhone: applicantPhone.trim(),
      programId: selectedProgramId,
      programName: selectedProgramName,
      applicationType,
      ticData: formData,
      submitterInfo: submitterInfoObj,
      employmentInfo: employmentInfoObj,
      tosAgreement: tosAgreementObj,
      isZeroIncomeRequired,
      customChecklistItems,
      creditCheck: creditCheckRecord || undefined,
      creditCheckConfig: creditCheckConfig || undefined,
    });
  }, [
    formData,
    applicantEmail,
    applicantPhone,
    selectedProgramId,
    selectedProgramName,
    applicationType,
    submitterInfoObj,
    employmentInfoObj,
    tosAgreementObj,
    isZeroIncomeRequired,
    customChecklistItems,
    creditCheckRecord,
    creditCheckConfig,
  ]);

  const collectLiveDocumentSignatures = () => {
    const mergedSigs: Record<string, string> = { ...documentSignatures };
    const mergedDates: Record<string, string> = { ...documentSignatureDates };
    for (const item of liveChecklistItems) {
      if (!item.included) continue;
      if (!mergedSigs[item.key]) {
        const pad = docSigPadRefs.current[item.key];
        const padUrl = pad && !pad.isEmpty() ? pad.toDataURL() : null;
        if (padUrl) {
          mergedSigs[item.key] = padUrl;
          mergedDates[item.key] = mergedDates[item.key] || todayStr;
        }
      }
    }
    return { mergedSigs, mergedDates };
  };

  const buildDraftPacketInput = (
    fileNumber = 'PREVIEW',
    sigOverrides?: Record<string, string>,
    dateOverrides?: Record<string, string>
  ) => {
    const head = formData.householdMembers[0];
    const headFull = `${head.firstName} ${head.lastName}`.trim() || 'Applicant';
    const { mergedSigs, mergedDates } = collectLiveDocumentSignatures();
    const docSigs = sigOverrides || mergedSigs;
    const docDates = dateOverrides || mergedDates;
    const fallbackPrimarySig =
      (sigPadRef.current && !sigPadRef.current.isEmpty() ? sigPadRef.current.toDataURL() : null) ||
      primaryHeadSigUrl ||
      docSigs.tic_0059 ||
      docSigs.cover_checklist ||
      undefined;
    const criminalSig =
      (criminalSigPadRef.current && !criminalSigPadRef.current.isEmpty()
        ? criminalSigPadRef.current.toDataURL()
        : null) || undefined;
    const zeroSig =
      (zeroIncomeSigPadRef.current && !zeroIncomeSigPadRef.current.isEmpty()
        ? zeroIncomeSigPadRef.current.toDataURL()
        : null) || docSigs.zero_income_affidavit || undefined;

    const draftTicData: LihtcTicFormData = {
      ...formData,
      applicationType,
      tenantSignatureUrl: fallbackPrimarySig,
      tenantSignatureDates: [todayStr],
      lepInfo: {
        needsOtherLanguage,
        preferredLanguage,
        legalNameMatchesSsc,
        usedOtherNamesOrSsn,
        otherNamesExplanation,
        currentAddress,
        aptNo,
        city,
        state: addrState,
        zip,
        homePhone,
        workPhone,
        cellPhone: applicantPhone,
      },
      emergencyContact: {
        name: emgName,
        relationship: emgRelationship,
        address: emgAddress,
        city: emgCity,
        state: emgState,
        zip: emgZip,
        phone: emgPhone,
        email: emgEmail,
      },
      householdQuestions: {
        fullTimeStudentOver18: ftStudentOver18,
        studentSchoolName: ftStudentSchool,
        spouseTemporarilyAbsent: spouseAbsent,
        absentSpouseWhere: spouseAbsentWhere,
        absentSpouseReturnDate: spouseAbsentReturn,
        absentSpouseHasIncome: spouseAbsentIncome,
        needsSpecialAccommodation: needsSpecialAccom,
        specialAccommodationDetails: specialAccomDetails,
        needsLiveInAide,
      },
      expensesAndHistory: {
        previousYearTaxIncome,
        outsideBillAssistance,
        outsideBillDetails,
        pendingBenefits,
        pendingBenefitsDetails,
        medicalExpensesAnnual,
        attendantCareExpenses,
        childCareMonthly,
        childCareProvider,
        previousHousingAssistance,
        previousHousingDetails,
        evictedOrAskedToMove,
        currentLandlordName,
        currentLandlordContact,
        currentLandlordEmail,
        previousLandlordName,
        previousLandlordContact,
        previousLandlordEmail,
        personalReference1,
        personalReference2,
        vehicles,
        hasPet,
        petDescription,
      },
      agreements: {
        criminalHistoryAck: criminalAuthAck,
        criminalLegalName: criminalLegalName || headFull,
        criminalDob: criminalDob || head.dob,
        criminalMaidenNames,
        criminalSignatureUrl: criminalSig,
        eligibilityRequirementsAck: eligibilityHearingAck,
        texasHearingRightsAck: eligibilityHearingAck,
        reasonableAccommodationsAck: reasonableAccomAck,
        accuracyCertificationAck: certifyAccuracy,
        spousePrintedName,
        otherAdultPrintedName,
      },
      zeroIncomeAffidavit: isZeroIncomeRequired
        ? {
            required: true,
            declaredZeroIncome: true,
            printName: zeroAffidavitPrintName.trim() || headFull,
            ssnLastFour: zeroAffidavitSsnLast4.trim() || head.ssnLastFour,
            date: zeroAffidavitDate || todayStr,
            signatureUrl: zeroSig,
          }
        : undefined,
      submitterInfo: submitterInfoObj,
      employmentInfo: employmentInfoObj,
      tosAgreement: tosAgreementObj,
      certificationChecklist: liveChecklistItems,
      documentSignatures: docSigs,
      documentSignatureDates: docDates,
      creditCheck: creditCheckRecord || undefined,
    };

    return {
      fileNumber,
      applicantName: headFull,
      applicantEmail: applicantEmail.trim() || 'Not Yet Entered',
      applicantPhone: applicantPhone.trim() || homePhone.trim(),
      programId: selectedProgramId,
      programName: selectedProgramName,
      applicationType,
      ticData: draftTicData,
      submitterInfo: submitterInfoObj,
      employmentInfo: employmentInfoObj,
      tosAgreement: tosAgreementObj,
      isZeroIncomeRequired,
      documentSignatures: docSigs,
      documentSignatureDates: docDates,
      customChecklistItems,
      creditCheck: creditCheckRecord || undefined,
      creditCheckConfig: creditCheckConfig || undefined,
    };
  };

  const bytesToPdfDataUrl = (bytes: Uint8Array): string => {
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return `data:application/pdf;base64,${btoa(binary)}`;
  };

  const handlePreviewChecklistCoverPdf = async () => {
    setIsPreviewGenerating(true);
    try {
      const packetInput = buildDraftPacketInput('PREVIEW');
      const bytes = await generateChecklistCoverPdfBytes(packetInput, liveChecklistItems);
      setPreviewPdf({
        title: 'Client Certification Checklist — Cover Page Preview',
        filename: 'Client_Certification_Checklist_Cover_Preview.pdf',
        url: bytesToPdfDataUrl(bytes),
      });
    } catch (err) {
      console.error('Cover page preview error:', err);
    } finally {
      setIsPreviewGenerating(false);
    }
  };

  const handlePreviewChecklistDoc = async (item: CertificationChecklistItem) => {
    setPreviewingDocKey(item.key);
    try {
      const packetInput = buildDraftPacketInput('PREVIEW');
      const bytes = await generateChecklistDocumentPreviewBytes(item.key, packetInput, liveChecklistItems);
      setPreviewPdf({
        title: `#${item.order} ${item.title}`,
        filename: item.filename || `${item.key}_Preview.pdf`,
        url: bytesToPdfDataUrl(bytes),
      });
    } catch (err) {
      console.error('Checklist document preview error:', err);
    } finally {
      setPreviewingDocKey(null);
    }
  };

  const handleApplyPrimarySigToUnsigned = () => {
    const primaryUrl =
      (sigPadRef.current && !sigPadRef.current.isEmpty() ? sigPadRef.current.toDataURL() : null) ||
      primaryHeadSigUrl;
    if (!primaryUrl) {
      setSubmitError('Please sign the Head of Household signature pad in Section 8D first before applying.');
      return;
    }
    setSubmitError(null);
    const nextSigs: Record<string, string> = { ...documentSignatures };
    const nextDates: Record<string, string> = { ...documentSignatureDates };
    const nextApplied: Record<string, boolean> = { ...appliedFromPrimaryKeys };
    for (const item of liveChecklistItems) {
      if (!item.included) continue;
      if (!nextSigs[item.key]) {
        nextSigs[item.key] = primaryUrl;
        nextDates[item.key] = todayStr;
        nextApplied[item.key] = true;
      }
    }
    setDocumentSignatures(nextSigs);
    setDocumentSignatureDates(nextDates);
    setAppliedFromPrimaryKeys(nextApplied);
  };

  const clearDocumentSignature = (docKey: string) => {
    docSigPadRefs.current[docKey]?.clear();
    setDocumentSignatures((prev) => {
      const next = { ...prev };
      delete next[docKey];
      return next;
    });
    setDocumentSignatureDates((prev) => {
      const next = { ...prev };
      delete next[docKey];
      return next;
    });
    setAppliedFromPrimaryKeys((prev) => {
      const next = { ...prev };
      delete next[docKey];
      return next;
    });
  };

  const getDocumentSummaryLines = (item: CertificationChecklistItem): string[] => {
    const head = formData.householdMembers[0];
    const headFull = `${head.firstName} ${head.lastName}`.trim() || 'Head of Household';
    const fullAddr =
      [currentAddress, aptNo ? `Apt ${aptNo}` : '', city, addrState, zip].filter(Boolean).join(', ') ||
      'Address on file';

    switch (item.key) {
      case 'cover_checklist':
        return [
          `Action: ${applicationType} · Program: ${selectedProgramName}`,
          `Applicant: ${headFull} (${applicantEmail || 'Email pending'}) · ${fullAddr}`,
          `Submitter: ${submitterInfoObj.submitterName || headFull} (${submitterInfoObj.submittedByType})`,
        ];
      case 'tic_0059':
        return [
          `Property: ${formData.propertyName || 'Pending'} · Unit #${formData.unitNumber || 'TBD'} (${formData.bedrooms} BR)`,
          `Household Members: ${formData.householdMembers.length} · Gross Annual Income: $${totalAnnualIncome.toLocaleString()}`,
          `Total Cash Assets: $${totalAssetCashValue.toLocaleString()} · Tenant Rent: $${Number(formData.tenantPaidRent || 0).toLocaleString()}/mo`,
        ];
      case 'application_pdf':
        return [
          `Applicant Contact: ${headFull} · Phone: ${applicantPhone || homePhone || 'Pending'}`,
          `Emergency Contact: ${emgName || 'Optional / Blank'} · LEP Language: ${needsOtherLanguage === 'Yes' ? preferredLanguage || 'Requested' : 'English'}`,
          `Rental History & Criminal Auth (PL 104-120): ${criminalAuthAck ? 'Authorized' : 'Pending'}`,
        ];
      case 'student_status_pdf':
        return [
          `All Household Members Full-Time Students?: ${formData.areAllFullTimeStudents || 'No'}`,
          `Full-Time Student Age 18+?: ${ftStudentOver18 || 'No'}${ftStudentSchool ? ` (${ftStudentSchool})` : ''}`,
          `LIHTC Section 42 Exception Code: ${formData.areAllFullTimeStudents === 'Yes' ? formData.studentExplanationCode || 'Required' : 'N/A'}`,
        ];
      case 'consent_to_release':
        return [
          `HUD-9887 / Form L-30 Authorization for ${headFull} (${fullAddr})`,
          `Authorizes third-party verification of wages, bank accounts, benefits & housing compliance`,
          `Corresponds directly with AMPCG Compliance Desk (helpdesk@myampcg.online)`,
        ];
      case 'program_guidelines':
        return [
          `14-Day Mandatory Change Reporting, Annual Recertification, Fair Housing, VAWA & ADA Notice`,
          `Texas Property Code §92.3515 Hearing Rights & Habitability Standards`,
          `Terms of Service (https://TOS.ampcg.online): ${tosAccepted ? 'Agreed & Accepted' : 'Check Box Required in 8E'}`,
        ];
      case 'acceptance_of_program_rules':
        return [
          `Participant Acceptance of Occupancy Standards, Lease Compliance & Annual Recertification`,
          `Mandatory 14-Day Household Composition & Income Change Reporting · Fair Housing & VAWA Protections`,
          `Program Rules Agreement: ${programRulesAccepted ? 'Accepted & Acknowledged' : 'Check Box Required in 8E'}`,
        ];
      case 'employment_verification':
        return [
          `Employer: ${employerName || 'Pending'} (${employerPhone || employerEmail || 'Contact Pending'})`,
          `Position: ${jobTitle || 'Employed'} · Pay Frequency: ${payFrequency || 'Bi-Weekly'}`,
          `Estimated Annual Gross Wages: $${Number(estimatedGrossAnnual || 0).toLocaleString()} (EV-300 / HUD 4350.3)`,
        ];
      case 'self_employment_affidavit':
        return [
          `Business / Trade Name: ${businessName || `${headFull} (Sole Proprietor)`} · ${businessType || 'Independent'}`,
          `Business Address: ${businessAddress || fullAddr}`,
          `Estimated Anticipated Annual Net Income: $${Number(estimatedNetAnnual || 0).toLocaleString()} (24 CFR 5.609)`,
        ];
      case 'zero_income_affidavit':
        return [
          `Sworn $0.00 Income Declaration for ${zeroAffidavitPrintName || headFull}`,
          `Penalty of Perjury under 18 U.S.C. §1001 & 10-Business-Day Income Change Notice`,
          `Sole Support Contributor: ${includeSoleSupport ? soleSupportName || 'Included' : 'None Reported'}`,
        ];
      case 'credit_check_verification':
        return [
          creditCheckRecord
            ? `Stripe Screening Status: ${creditCheckRecord.status.toUpperCase()} · Tier: ${creditCheckRecord.riskLevel} · Score Band: ${creditCheckRecord.scoreBand || creditCheckRecord.estimatedScore || 'Verified'}`
            : `Stripe Credit & Financial Screening (${creditCheckConfig?.enabled !== false ? 'Required Before Submission' : 'Optional'})`,
          creditCheckRecord
            ? `Verification Reference: ${creditCheckRecord.stripePaymentIntentId || creditCheckRecord.stripeSessionId || creditCheckRecord.id}`
            : 'Complete Stripe verification in Section 8F above to attach official screening results.',
          `Mode: ${creditCheckRecord ? (creditCheckRecord.stripeMode === 'live' ? 'Live Stripe Verification' : 'Sandbox Screening Preview') : 'Pending Execution'}`,
        ];
      default:
        if (item.isCustom) {
          return [
            item.description || 'Compliance Admin Additional Checklist Document',
            `Requirement: ${item.required ? 'Required Document' : 'Optional Document'} · Category: ${item.category}`,
            `Applicant: ${headFull} · Program: ${selectedProgramName}`,
          ];
        }
        return [item.title];
    }
  };

  const handleToggleZeroIncome = (checked: boolean) => {
    setDeclaredZeroIncome(checked);
    if (checked) {
      setFormData((prev) => ({
        ...prev,
        incomes: prev.incomes.map((i) => ({
          ...i,
          employmentWages: 0,
          socSecurityPensions: 0,
          publicAssistance: 0,
          otherIncome: 0,
        })),
      }));
    }
  };

  const handleFieldChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else if (type === 'number') {
      setFormData((prev) => ({ ...prev, [name]: parseFloat(value) || 0 }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handlePropertyNameChange = (val: string) => {
    const matched = properties.find((p) => p.name.toLowerCase() === val.trim().toLowerCase());
    setFormData((prev) => ({
      ...prev,
      propertyId: matched ? matched.id : '',
      propertyName: val,
      address: matched?.address ? matched.address : prev.address,
    }));
  };

  const updateMember = (id: string, field: keyof TicHouseholdMember, value: any) => {
    setFormData((prev) => ({
      ...prev,
      householdMembers: prev.householdMembers.map((m) => (m.id === id ? { ...m, [field]: value } : m)),
    }));
  };

  const toggleMemberRace = (id: string, raceCode: string) => {
    setFormData((prev) => ({
      ...prev,
      householdMembers: prev.householdMembers.map((m) => {
        if (m.id !== id) return m;
        const exists = m.race.includes(raceCode);
        return { ...m, race: exists ? m.race.filter((r) => r !== raceCode) : [...m.race, raceCode] };
      }),
    }));
  };

  const addMember = () => {
    if (formData.householdMembers.length >= 7) return;
    const newMem = createBlankMember(formData.householdMembers.length);
    setFormData((prev) => ({
      ...prev,
      householdMembers: [...prev.householdMembers, newMem],
    }));
  };

  const removeMember = (id: string) => {
    if (formData.householdMembers.length <= 1) return;
    setFormData((prev) => ({
      ...prev,
      householdMembers: prev.householdMembers.filter((m) => m.id !== id),
      assets: prev.assets.filter((a) => a.memberId !== id),
    }));
  };

  const updateIncome = (memberId: string, field: keyof Omit<TicIncome, 'memberId'>, val: number) => {
    if (val > 0 && declaredZeroIncome) {
      setDeclaredZeroIncome(false);
    }
    setFormData((prev) => ({
      ...prev,
      incomes: prev.incomes.map((i) => (i.memberId === memberId ? { ...i, [field]: val } : i)),
    }));
  };

  const addAsset = (memberId: string) => {
    const newAsset: TicAsset = {
      id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      memberId,
      type: '',
      cd: 'C',
      nr: 'N',
      cashValue: 0,
      ai: 0,
    };
    setFormData((prev) => ({ ...prev, assets: [...prev.assets, newAsset] }));
  };

  const updateAsset = (assetId: string, field: keyof TicAsset, val: any) => {
    setFormData((prev) => ({
      ...prev,
      assets: prev.assets.map((a) => (a.id === assetId ? { ...a, [field]: val } : a)),
    }));
  };

  const removeAsset = (assetId: string) => {
    setFormData((prev) => ({ ...prev, assets: prev.assets.filter((a) => a.id !== assetId) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const head = formData.householdMembers[0];
    if (!head.firstName.trim() || !head.lastName.trim()) {
      setSubmitError('Please enter the Head of Household First Name and Last Name.');
      return;
    }
    if (!applicantEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(applicantEmail.trim())) {
      setSubmitError('Please enter a valid email address so we can send your confirmation.');
      return;
    }
    if (!formData.propertyName.trim() || !formData.unitNumber.trim()) {
      setSubmitError('Please provide the Property / Development Name and Unit Number (or enter TBD if pending).');
      return;
    }
    if (isZeroIncomeRequired) {
      if (!zeroAffidavitPrintName.trim()) {
        setSubmitError('Because $0 household income is reported, please enter your Print Name on the Zero Income Affidavit.');
        return;
      }
      if (!zeroIncomeSigPadRef.current || zeroIncomeSigPadRef.current.isEmpty()) {
        setSubmitError('Because $0 household income is reported, please sign the Zero Income Affidavit before submitting.');
        return;
      }
    }
    if (!reasonableAccomAck || !eligibilityHearingAck || !criminalAuthAck) {
      setSubmitError(
        'Please acknowledge the Reasonable Accommodations Notice, Eligibility & Hearing Notice, and Criminal History Background Check Authorization.'
      );
      return;
    }
    if (!tosAccepted) {
      setSubmitError(
        'Please review and agree to the Terms of Service at TOS.ampcg.online before submitting.'
      );
      return;
    }
    if (!programRulesAccepted) {
      setSubmitError(
        'Please review and acknowledge the Acceptance of Program Rules Agreement in Section 8E before submitting.'
      );
      return;
    }
    if (creditCheckConfig?.enabled !== false && creditCheckConfig?.requiredInChecklist !== false && !creditCheckRecord) {
      setSubmitError(
        'Please complete the Stripe Credit Check & Financial Screening Verification in Section 8F before submitting.'
      );
      return;
    }
    if (!criminalSigPadRef.current || criminalSigPadRef.current.isEmpty()) {
      setSubmitError('Please sign the Criminal History Background Check Authorization.');
      return;
    }
    const { mergedSigs, mergedDates } = collectLiveDocumentSignatures();
    const requiredChecklistDocs = liveChecklistItems.filter((i) => i.included && i.required);

    const headSigFrom8D =
      sigPadRef.current && !sigPadRef.current.isEmpty() ? sigPadRef.current.toDataURL() || undefined : undefined;
    const signatureDataUrl =
      headSigFrom8D ||
      mergedSigs.tic_0059 ||
      mergedSigs.cover_checklist ||
      Object.values(mergedSigs)[0];

    if (!signatureDataUrl) {
      setSubmitError('Please sign in the Head of Household Applicant E-Signature box before submitting.');
      return;
    }

    const unsignedChecklistDocs = requiredChecklistDocs.filter((item) => !mergedSigs[item.key]);
    if (unsignedChecklistDocs.length > 0) {
      setSubmitError(
        `Please sign every required document in Section 9 before submitting (${unsignedChecklistDocs
          .map((d) => `#${d.order} ${d.title}`)
          .join(', ')}).`
      );
      return;
    }

    if (!certifyAccuracy) {
      setSubmitError('Please check the Applicant Certification & Truthfulness statement before submitting.');
      return;
    }

    const spouseSignatureUrl =
      showSpouseSig && spouseSigPadRef.current && !spouseSigPadRef.current.isEmpty()
        ? spouseSigPadRef.current.toDataURL() || undefined
        : undefined;
    const otherAdultSignatureUrl =
      showOtherAdultSig && otherAdultSigPadRef.current && !otherAdultSigPadRef.current.isEmpty()
        ? otherAdultSigPadRef.current.toDataURL() || undefined
        : undefined;
    const zeroIncomeSigUrl =
      isZeroIncomeRequired && zeroIncomeSigPadRef.current && !zeroIncomeSigPadRef.current.isEmpty()
        ? zeroIncomeSigPadRef.current.toDataURL() || undefined
        : mergedSigs.zero_income_affidavit;
    const soleSupportSigUrl =
      isZeroIncomeRequired &&
      includeSoleSupport &&
      soleSupportSigPadRef.current &&
      !soleSupportSigPadRef.current.isEmpty()
        ? soleSupportSigPadRef.current.toDataURL() || undefined
        : undefined;
    const criminalSignatureUrl =
      criminalSigPadRef.current && !criminalSigPadRef.current.isEmpty()
        ? criminalSigPadRef.current.toDataURL() || undefined
        : undefined;

    const applicantFullName = `${head.firstName.trim()} ${head.lastName.trim()}`;
    const provisionalFileNumber = `CF-${Math.floor(100000 + Math.random() * 900000)}`;
    const submittedTimestamp = new Date().toISOString();

    setIsSubmitting(true);
    try {
      const finalizedTos: TosAgreementInfo = {
        accepted: true,
        url: 'https://TOS.ampcg.online',
        acceptedAt: submittedTimestamp,
        signedName: submitterInfoObj.submitterName || applicantFullName,
      };

      const enrichedTicData: LihtcTicFormData = {
        ...formData,
        clientFileNumber: provisionalFileNumber,
        applicationType,
        isOverIncome: paymentStandardEval.isOverIncome,
        overIncomeComment: paymentStandardEval.overIncomeComment,
        paymentStandardMonthly: paymentStandardEval.monthlyStandard,
        paymentStandardAnnual: paymentStandardEval.annualStandard,
        tenantSignatureUrl: signatureDataUrl,
        spouseSignatureUrl,
        otherAdultSignatureUrl,
        tenantSignatureDates: [todayStr],
        lepInfo: {
          needsOtherLanguage,
          preferredLanguage,
          legalNameMatchesSsc,
          usedOtherNamesOrSsn,
          otherNamesExplanation,
          currentAddress,
          aptNo,
          city,
          state: addrState,
          zip,
          homePhone,
          workPhone,
          cellPhone: applicantPhone,
        },
        emergencyContact: {
          name: emgName,
          relationship: emgRelationship,
          address: emgAddress,
          city: emgCity,
          state: emgState,
          zip: emgZip,
          phone: emgPhone,
          email: emgEmail,
        },
        householdQuestions: {
          fullTimeStudentOver18: ftStudentOver18,
          studentSchoolName: ftStudentSchool,
          spouseTemporarilyAbsent: spouseAbsent,
          absentSpouseWhere: spouseAbsentWhere,
          absentSpouseReturnDate: spouseAbsentReturn,
          absentSpouseHasIncome: spouseAbsentIncome,
          needsSpecialAccommodation: needsSpecialAccom,
          specialAccommodationDetails: specialAccomDetails,
          needsLiveInAide,
        },
        expensesAndHistory: {
          previousYearTaxIncome,
          outsideBillAssistance,
          outsideBillDetails,
          pendingBenefits,
          pendingBenefitsDetails,
          medicalExpensesAnnual,
          attendantCareExpenses,
          childCareMonthly,
          childCareProvider,
          previousHousingAssistance,
          previousHousingDetails,
          evictedOrAskedToMove,
          currentLandlordName,
          currentLandlordContact,
          currentLandlordEmail,
          previousLandlordName,
          previousLandlordContact,
          previousLandlordEmail,
          personalReference1,
          personalReference2,
          vehicles,
          hasPet,
          petDescription,
        },
        agreements: {
          criminalHistoryAck: criminalAuthAck,
          criminalLegalName: criminalLegalName || applicantFullName,
          criminalDob: criminalDob || head.dob,
          criminalMaidenNames,
          criminalSignatureUrl,
          eligibilityRequirementsAck: eligibilityHearingAck,
          texasHearingRightsAck: eligibilityHearingAck,
          reasonableAccommodationsAck: reasonableAccomAck,
          accuracyCertificationAck: certifyAccuracy,
          spousePrintedName,
          otherAdultPrintedName,
        },
        zeroIncomeAffidavit: isZeroIncomeRequired
          ? {
              required: true,
              declaredZeroIncome: true,
              printName: zeroAffidavitPrintName.trim(),
              ssnLastFour: zeroAffidavitSsnLast4.trim(),
              date: zeroAffidavitDate || todayStr,
              signatureUrl: zeroIncomeSigUrl,
              soleSupportName: includeSoleSupport ? soleSupportName.trim() : undefined,
              soleSupportSignatureUrl: includeSoleSupport ? soleSupportSigUrl : undefined,
              soleSupportDate: includeSoleSupport ? soleSupportDate : undefined,
            }
          : {
              required: false,
              declaredZeroIncome: false,
              printName: '',
              ssnLastFour: '',
              date: '',
            },
        submitterInfo: submitterInfoObj,
        employmentInfo: employmentInfoObj,
        tosAgreement: finalizedTos,
        documentSignatures: mergedSigs,
        documentSignatureDates: mergedDates,
        creditCheck: creditCheckRecord || undefined,
      };

      // Compile all applicable documents in checklist order into one Combined PDF + ordered individual PDFs
      const compiledPacket = await compileApplicationPacket({
        fileNumber: provisionalFileNumber,
        applicantName: applicantFullName,
        applicantEmail: applicantEmail.trim(),
        applicantPhone: applicantPhone.trim() || homePhone.trim() || workPhone.trim(),
        programId: selectedProgramId,
        programName: selectedProgramName,
        applicationType,
        submittedAt: submittedTimestamp,
        ticData: enrichedTicData,
        submitterInfo: submitterInfoObj,
        employmentInfo: employmentInfoObj,
        tosAgreement: finalizedTos,
        isZeroIncomeRequired,
        documentSignatures: mergedSigs,
        documentSignatureDates: mergedDates,
        customChecklistItems,
        creditCheck: creditCheckRecord || undefined,
        creditCheckConfig: creditCheckConfig || undefined,
      });

      enrichedTicData.certificationChecklist = compiledPacket.checklistItems;

      const response = await fetch('/api/public/tic-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileNumber: provisionalFileNumber,
          applicantName: applicantFullName,
          applicantEmail: applicantEmail.trim(),
          applicantPhone: applicantPhone.trim() || homePhone.trim() || workPhone.trim(),
          ...(portalPassword.trim().length >= 6 ? { portalPassword: portalPassword.trim() } : {}),
          programId: selectedProgramId,
          programName: selectedProgramName,
          ticData: enrichedTicData,
          submitterInfo: submitterInfoObj,
          employmentInfo: employmentInfoObj,
          tosAgreement: finalizedTos,
          certificationChecklist: compiledPacket.checklistItems,
          customChecklistItems,
          creditCheck: creditCheckRecord || undefined,
          documentSignatures: mergedSigs,
          documentSignatureDates: mergedDates,
          generatedAttachments: [compiledPacket.combinedDoc, ...compiledPacket.individualDocs],
        }),
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        setSubmitError(result.error || 'Submission failed. Please verify required fields and try again.');
        return;
      }

      setSubmittedReceipt({
        fileNumber: result.application.clientFileNumber,
        applicantName: result.application.clientName,
        applicantEmail: result.application.email,
        status: result.application.status,
        programName: result.application.programName || selectedProgramName,
        applicationType,
        helpdeskEmail: result.helpdeskEmail || 'helpdesk@myampcg.online',
        submittedAt: result.application.submittedAt || submittedTimestamp,
        isOverIncome: Boolean(result.application?.ticData?.isOverIncome),
        overIncomeComment: result.application?.ticData?.overIncomeComment || '',
        zeroIncomeSigned: Boolean(isZeroIncomeRequired && zeroIncomeSigUrl),
        combinedPacketDoc: compiledPacket.combinedDoc,
        individualDocs: compiledPacket.individualDocs,
        checklistItems: compiledPacket.checklistItems,
        employmentSelection,
      });
    } catch (err: any) {
      setSubmitError(err?.message || 'Network error while submitting application.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openGeneratedDocPreview = (doc: GeneratedAttachmentDoc) => {
    const contentUrl = doc.content?.startsWith('data:')
      ? doc.content
      : `data:application/pdf;base64,${doc.content || ''}`;
    setPreviewPdf({ title: doc.title, filename: doc.filename, url: contentUrl });
  };

  const printPdfSource = (srcUrl: string) => {
    if (!srcUrl) {
      window.print();
      return;
    }
    let printUrl = srcUrl;
    let revokeLater = false;
    if (!srcUrl.startsWith('blob:')) {
      try {
        const b64 = srcUrl.includes('base64,') ? srcUrl.split('base64,')[1] : srcUrl;
        const raw = atob(b64);
        const bytes = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
        const blob = new Blob([bytes], { type: 'application/pdf' });
        printUrl = URL.createObjectURL(blob);
        revokeLater = true;
      } catch {
        printUrl = srcUrl;
      }
    }

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.src = printUrl;
    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        window.print();
      }
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        if (revokeLater) URL.revokeObjectURL(printUrl);
      }, 60000);
    };
    document.body.appendChild(iframe);
  };

  const handlePrintFullSignedPacket = () => {
    if (submittedReceipt?.combinedPacketDoc?.content) {
      printPdfSource(submittedReceipt.combinedPacketDoc.content);
      return;
    }
    window.print();
  };

  if (submittedReceipt) {
    return (
      <div className="min-h-screen bg-slate-100 py-10 px-4 flex items-center justify-center">
        <div className="max-w-3xl w-full bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-slate-900 text-white px-8 py-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 shrink-0">
                <img
                  src={AMPCG_LOGO_URL}
                  alt="AMPCG Foundation"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = AMPCG_LOGO_FALLBACK_URL;
                  }}
                  className="h-24 w-auto bg-white rounded-lg p-1.5 shrink-0"
                />
                <img
                  src={EHO_LOGO_URL}
                  alt="Equal Housing Opportunity"
                  className="h-24 w-auto bg-white rounded-lg p-1.5 shrink-0"
                />
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-emerald-400 font-bold">
                  Application Submitted · {submittedReceipt.applicationType}
                </p>
                <h1 className="text-xl sm:text-2xl font-bold mt-0.5">
                  Housing &amp; 0059 TIC Packet Compiled &amp; Received
                </h1>
              </div>
            </div>
            <CheckCircle2 className="w-10 h-10 text-emerald-400 shrink-0" />
          </div>
          <div className="p-8 space-y-5">
            <p className="text-slate-700 leading-relaxed text-sm">
              Thank you, <strong>{submittedReceipt.applicantName}</strong>. Your housing application, Form 0059 Tenant
              Income Certification, and compiled checklist PDF packet have been submitted to our{' '}
              <strong>Applications / Waitlist</strong> queue, and a confirmation email has been sent to{' '}
              <strong className="font-mono">{submittedReceipt.applicantEmail}</strong>.
            </p>

            {submittedReceipt.isOverIncome && (
              <div className="p-4 rounded-xl border-2 border-red-600 bg-red-50 text-red-700">
                <p className="text-sm font-extrabold uppercase tracking-wide">
                  OVER INCOME NOTICE
                </p>
                <p className="text-xs font-bold mt-1">
                  {submittedReceipt.overIncomeComment ||
                    'Reported household income exceeds the HCHA Payment Standard for the selected unit size.'}
                </p>
              </div>
            )}

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs uppercase font-bold text-slate-500">Confirmation / File #</p>
                <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {submittedReceipt.fileNumber}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase font-bold text-slate-500">Waitlist Status</p>
                <p className="font-bold text-amber-800 mt-1">{submittedReceipt.status}</p>
              </div>
              <div>
                <p className="text-xs uppercase font-bold text-slate-500">Program</p>
                <p className="font-medium text-slate-800">{submittedReceipt.programName}</p>
              </div>
              <div>
                <p className="text-xs uppercase font-bold text-slate-500">Terms of Service</p>
                <p className="font-medium text-emerald-800">Agreed (TOS.ampcg.online)</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs uppercase font-bold text-slate-500">Submitted Timestamp</p>
                <p className="text-xs font-mono text-slate-600 tabular-nums">
                  {new Date(submittedReceipt.submittedAt).toLocaleString()}
                </p>
              </div>
            </div>

            {submittedReceipt.combinedPacketDoc && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Compiled Application Packet PDF (Checklist Order)
                    </h2>
                    <p className="text-xs text-slate-600">
                      Attached directly to your Applicant File &amp; Compliance Waitlist Record ({submittedReceipt.individualDocs?.length || 0} documents compiled).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePrintFullSignedPacket}
                      className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Signed Copy (PDF)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openGeneratedDocPreview(submittedReceipt.combinedPacketDoc!)}
                      className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview Combined PDF</span>
                    </button>
                    <a
                      href={submittedReceipt.combinedPacketDoc.content}
                      download={submittedReceipt.combinedPacketDoc.filename}
                      className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Combined PDF</span>
                    </a>
                  </div>
                </div>

                {submittedReceipt.individualDocs && submittedReceipt.individualDocs.length > 0 && (
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
                    {submittedReceipt.individualDocs.map((doc) => (
                      <div key={doc.id} className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-slate-500 mr-2">#{doc.order}</span>
                          <span className="font-semibold text-slate-800">{doc.title}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() => openGeneratedDocPreview(doc)}
                            className="text-blue-600 hover:underline font-semibold"
                          >
                            View
                          </button>
                          <a
                            href={doc.content}
                            download={doc.filename}
                            className="text-slate-600 hover:text-slate-900 font-semibold"
                          >
                            Download
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="bg-slate-900 text-white rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
                    Client Self-Service &amp; Support Portals
                  </p>
                  <h3 className="text-base font-bold mt-0.5">
                    Track Application Status, Upload Documents, Sign &amp; Contact Helpdesk
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Sign in at <span className="font-mono text-white">myampcg.online</span> using{' '}
                    <span className="font-mono text-sky-200">{submittedReceipt.applicantEmail}</span> and File #{' '}
                    <span className="font-mono text-sky-200">{submittedReceipt.fileNumber}</span> to check status, upload supporting documents, e-sign forms, or submit inquiries at{' '}
                    <span className="font-mono text-emerald-300">helpdesk.myampcg.online</span>.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href={`/?portal=client&email=${encodeURIComponent(submittedReceipt.applicantEmail)}&fileNumber=${encodeURIComponent(submittedReceipt.fileNumber)}`}
                  className="px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold rounded-lg inline-flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open myAMPCG.online Client Portal</span>
                </a>
                <a
                  href={`/?portal=helpdesk&email=${encodeURIComponent(submittedReceipt.applicantEmail)}&fileNumber=${encodeURIComponent(submittedReceipt.fileNumber)}`}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Submit Inquiry via helpdesk.myampcg.online</span>
                </a>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 leading-relaxed">
              <strong>What happens next?</strong> A compliance specialist will select your waitlist file and begin{' '}
              <strong>Application Review</strong>. For updates, reasonable accommodations, or supporting documents, reply
              to your confirmation email or contact{' '}
              <a href={`mailto:${submittedReceipt.helpdeskEmail}`} className="text-blue-600 font-bold underline">
                {submittedReceipt.helpdeskEmail}
              </a>
              .
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              {submittedReceipt.combinedPacketDoc && (
                <a
                  href={submittedReceipt.combinedPacketDoc.content}
                  download={submittedReceipt.combinedPacketDoc.filename}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Full Signed Packet (PDF)</span>
                </a>
              )}
              <button
                type="button"
                onClick={handlePrintFullSignedPacket}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>Print Full Signed Application &amp; Agreements (PDF)</span>
              </button>
            </div>
          </div>
        </div>

        {previewPdf && (
          <div className="fixed inset-0 bg-slate-900/75 flex items-center justify-center p-4 z-[4000]">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden">
              <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{previewPdf.title}</p>
                  <p className="text-xs text-slate-300 font-mono truncate">{previewPdf.filename}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => printPdfSource(previewPdf.url)}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print PDF</span>
                  </button>
                  <a
                    href={previewPdf.url}
                    download={previewPdf.filename}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
                  >
                    Download
                  </a>
                  <button
                    type="button"
                    onClick={() => setPreviewPdf(null)}
                    className="p-1.5 text-slate-300 hover:text-white rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <PdfCanvasViewer src={previewPdf.url} title={previewPdf.title} className="w-full flex-1" />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 text-slate-900">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Institutional Header with Both Requested Logos */}
        <header className="bg-slate-900 text-white rounded-2xl shadow-lg border border-slate-800 overflow-hidden">
          <div className="p-6 sm:p-7 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-5 min-w-0">
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="bg-white rounded-xl p-2 border border-slate-300 shadow-sm h-32 w-56 max-w-full flex items-center justify-center overflow-hidden">
                  <img
                    src={AMPCG_LOGO_URL}
                    alt="AMPCG Foundation Emblem"
                    onError={(e) => {
                      const img = e.currentTarget as HTMLImageElement;
                      if (!img.dataset.fallbackApplied) {
                        img.dataset.fallbackApplied = 'true';
                        img.src = AMPCG_LOGO_FALLBACK_URL;
                      } else {
                        img.src = EHO_LOGO_URL;
                      }
                    }}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="bg-white rounded-xl p-2 border border-slate-300 shadow-sm h-32 w-48 max-w-full flex items-center justify-center overflow-hidden">
                  <img
                    src={EHO_LOGO_URL}
                    alt="Equal Housing Opportunity"
                    className="h-full w-full object-contain"
                  />
                </div>
              </div>

              <div className="min-w-0">
                <p className="text-sm font-semibold tracking-wide text-slate-200">
                  AMPCGFoundation.org  Client Assistance Eligibility Certification/Application
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
                  Housing Assistance &amp; Form 0059 TIC Application
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Confirmation &amp; status notices sent from{' '}
                  <span className="font-mono text-emerald-300 font-semibold">helpdesk@myampcg.online</span>
                </p>
              </div>
            </div>

            {/* Top Drop Select for Certification Action */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-3.5 w-full lg:w-72 shrink-0">
              <label
                htmlFor="top-application-type-select"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Certification / Application Action*
              </label>
              <select
                id="top-application-type-select"
                value={applicationType}
                onChange={(e) => handleApplicationTypeSelect(e.target.value as ApplicationTypeChoice)}
                className="w-full px-3 py-2 rounded-lg bg-white text-slate-900 text-sm font-semibold border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Initial Certification ** New M/I">Initial Certification ** New M/I</option>
                <option value="Recertification">Recertification</option>
                <option value="Report a Change">Report a Change</option>
              </select>
            </div>
          </div>
        </header>

        {/* Brief Instructions & Keep Unclear Fields Blank Notice */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Info className="w-4 h-4 text-blue-600 shrink-0" />
                Applicant Instructions — Please Read Before Completing
              </h2>
              <ul className="text-xs sm:text-sm text-slate-700 space-y-1.5 list-disc pl-5">
                <li>
                  Enter the <strong>full legal name</strong> of every person residing in the household as it appears on
                  their Social Security card, including all adults (age 18+) and minors.
                </li>
                <li>
                  <strong>If there is anything you do not understand or do not have available, leave it blank.</strong>{' '}
                  A housing compliance specialist will review any blank or unclear items with you directly.
                </li>
                <li>
                  If your household reports <strong>$0 (Zero) Income</strong>, you must complete and e-sign the{' '}
                  <strong>Zero Income Affidavit</strong> section included below.
                </li>
                <li>
                  All adult household members (age 18+) must review and sign the applicable agreements, eligibility
                  notices, criminal background authorization, and applicant certification.
                </li>
              </ul>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1.5 shrink-0 sm:w-64">
              <p className="font-bold text-slate-800">Reference Packet Documents</p>
              <a
                href="/assets/aistudio/HOUSING_APPLICATION_HCVP-Application_ce8e7ace.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="block text-blue-700 hover:underline font-medium"
              >
                HCVP Housing Application Packet (PDF)
              </a>
              <a
                href="/assets/aistudio/Non-Income-Affidavit-1_04f826dd.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="block text-blue-700 hover:underline font-medium"
              >
                Zero Income Affidavit Form (PDF)
              </a>
              <a
                href="/assets/aistudio/Payment-Standards-Eff-November-1-2026_1a802697.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="block text-blue-700 hover:underline font-medium"
              >
                Payment Standards Nov 1, 2026 (PDF)
              </a>
            </div>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {submitError && (
            <div className="bg-red-50 border border-red-300 text-red-800 rounded-xl p-4 flex items-start gap-3 shadow-sm">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="text-sm font-medium">{submitError}</div>
            </div>
          )}

          {/* Live Client Certification Checklist Cover Page */}
          <section className="bg-white rounded-2xl shadow-sm border-2 border-slate-900 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                  Generated Cover Page · Checklist Summary
                </p>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mt-0.5">
                  <ClipboardList className="w-5 h-5 text-blue-600" />
                  Client Certification Checklist Cover Page
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Updates live during the application and is generated as Page 1 of your compiled PDF attachment.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePreviewChecklistCoverPdf}
                disabled={isPreviewGenerating}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{isPreviewGenerating ? 'Generating...' : 'Preview Cover Page PDF'}</span>
              </button>
            </div>

            {/* Cover Page Brief Summary Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <p className="font-bold uppercase tracking-wide text-[11px] text-slate-500">
                  Certification / Action Summary
                </p>
                <p className="font-bold text-slate-900 text-sm">{applicationType}</p>
                <p className="text-slate-700 truncate">{selectedProgramName}</p>
                <p className="text-slate-600 font-mono tabular-nums">
                  {formData.propertyName || 'Property Pending'}
                  {formData.unitNumber ? ` · Unit #${formData.unitNumber}` : ''}
                </p>
                <p className="text-slate-500 font-mono tabular-nums">
                  Effective: {formData.effectiveDate || todayStr}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <p className="font-bold uppercase tracking-wide text-[11px] text-slate-500">
                  Applicant Details
                </p>
                <p className="font-bold text-slate-900 text-sm">
                  {`${formData.householdMembers[0]?.firstName || ''} ${formData.householdMembers[0]?.lastName || ''}`.trim() ||
                    'Head of Household (Pending)'}
                </p>
                <p className="text-slate-700 truncate">
                  {[currentAddress, aptNo ? `Apt ${aptNo}` : '', city, addrState, zip].filter(Boolean).join(', ') ||
                    'Address Pending'}
                </p>
                <p className="text-slate-600 truncate">
                  {applicantEmail || 'Email pending'} {applicantPhone ? `· ${applicantPhone}` : ''}
                </p>
                <p className="text-slate-500 font-mono tabular-nums">
                  Household: {formData.householdMembers.length} · Income: ${totalAnnualIncome.toLocaleString()}/yr
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <p className="font-bold uppercase tracking-wide text-[11px] text-slate-500">
                  Submitter &amp; Packet Flags
                </p>
                <p className="font-bold text-slate-900 text-sm">
                  {submitterInfoObj.submitterName || 'Self / Submitter Pending'}
                </p>
                <p className="text-slate-700">
                  {submitterInfoObj.submittedByType} · {submitterInfoObj.submitterRole}
                </p>
                <p className="text-slate-600 truncate">
                  {submitterInfoObj.submitterEmail || 'Email pending'}
                </p>
                <p className="font-semibold text-slate-800">
                  TOS (TOS.ampcg.online):{' '}
                  <span className={tosAccepted ? 'text-emerald-700' : 'text-amber-700'}>
                    {tosAccepted ? 'Agreed' : 'Pending'}
                  </span>
                </p>
              </div>
            </div>

            {/* Submitter Info Inputs */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800">
                  Submitter Details (Included on Cover Page)
                </h3>
                <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700">
                  {(
                    [
                      'Applicant (Self)',
                      'Authorized Preparer / Caseworker',
                      'Other Representative',
                    ] as SubmitterInfo['submittedByType'][]
                  ).map((roleOption) => (
                    <label key={roleOption} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="submittedByType"
                        checked={submittedByType === roleOption}
                        onChange={() => {
                          setSubmittedByType(roleOption);
                          if (roleOption === 'Applicant (Self)') {
                            setSubmitterRole('Head of Household');
                          } else if (roleOption === 'Authorized Preparer / Caseworker') {
                            setSubmitterRole('Caseworker / Intake Preparer');
                          } else {
                            setSubmitterRole('Authorized Representative');
                          }
                        }}
                        className="text-blue-600"
                      />
                      <span>{roleOption}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Submitter Full Name</label>
                  <input
                    value={submitterName}
                    onChange={(e) => setSubmitterName(e.target.value)}
                    placeholder={
                      submittedByType === 'Applicant (Self)'
                        ? 'Auto-filled from Head of Household'
                        : 'Preparer Full Name'
                    }
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Submitter Role / Title</label>
                  <input
                    value={submitterRole}
                    onChange={(e) => setSubmitterRole(e.target.value)}
                    placeholder="Head of Household / Caseworker"
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Organization / Agency</label>
                  <input
                    value={submitterOrganization}
                    onChange={(e) => setSubmitterOrganization(e.target.value)}
                    placeholder="Direct Client / Agency Name"
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Submitter Email</label>
                  <input
                    type="email"
                    value={submitterEmail}
                    onChange={(e) => setSubmitterEmail(e.target.value)}
                    placeholder="Auto-filled or preparer email"
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Submitter Phone</label>
                  <input
                    type="tel"
                    value={submitterPhone}
                    onChange={(e) => setSubmitterPhone(e.target.value)}
                    placeholder="Phone #"
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Live Ordered Document Checklist Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-900 text-white px-4 py-2 text-xs font-bold flex items-center justify-between">
                <span>Required Checklist Documents (Display &amp; Signature in Section 9 Below)</span>
                <span className="font-mono text-emerald-300 tabular-nums">
                  {liveChecklistItems.filter((i) => i.included && Boolean(documentSignatures[i.key])).length}/
                  {liveChecklistItems.filter((i) => i.included).length} Signed
                </span>
              </div>
              <div className="divide-y divide-slate-200 text-xs bg-white">
                {liveChecklistItems.map((item) => {
                  const isSigned = Boolean(documentSignatures[item.key]);
                  return (
                    <div
                      key={item.key}
                      className={`px-4 py-2 flex items-center justify-between gap-3 ${
                        item.included ? 'bg-white' : 'bg-slate-50 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono font-bold text-slate-500 w-5 shrink-0">#{item.order}</span>
                        <span className={`font-semibold truncate ${item.included ? 'text-slate-900' : 'text-slate-400'}`}>
                          {item.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {item.included && (
                          <button
                            type="button"
                            onClick={() => handlePreviewChecklistDoc(item)}
                            disabled={previewingDocKey === item.key}
                            className="text-blue-600 hover:underline font-semibold"
                          >
                            {previewingDocKey === item.key ? 'Loading...' : 'Preview PDF'}
                          </button>
                        )}
                        <span
                          className={`font-semibold ${
                            !item.included
                              ? 'text-slate-400'
                              : isSigned
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {!item.included ? 'Not Applicable' : isSigned ? 'Signed · Included' : 'Signature Required'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Section 1: Applicant Contact, LEP & Emergency Contact */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                1. Applicant Contact, Language Access &amp; Emergency Contact
              </h2>
              <span className="text-xs font-medium text-slate-500">Selected: {applicationType}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Program Applying For*</label>
                <select
                  value={selectedProgramId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedProgramId(id);
                    const found = programs.find((p) => p.id === id);
                    setSelectedProgramName(
                      found ? found.name : '0059 Tenant Income Certification (LIHTC / HCVP)'
                    );
                  }}
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  {programs.length > 0 ? (
                    programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))
                  ) : (
                    <option value="prog-lihtc-0059">0059 Tenant Income Certification (LIHTC / HCVP)</option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Applicant Email (Confirmation Receipt)*
                </label>
                <input
                  type="email"
                  value={applicantEmail}
                  onChange={(e) => setApplicantEmail(e.target.value)}
                  placeholder="applicant@example.com"
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Primary / Cell Phone</label>
                <input
                  type="tel"
                  value={applicantPhone}
                  onChange={(e) => setApplicantPhone(e.target.value)}
                  placeholder="(555) 123-4567"
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">
                  Create Client Portal Password for <span className="font-mono text-blue-700">myampcg.online</span> (Optional)
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Set a password (6+ characters) now to check application status, upload docs, sign forms, or submit inquiries anytime. Leave blank to activate on first sign-in using your File #.
                </p>
              </div>
              <input
                type="password"
                autoComplete="new-password"
                value={portalPassword}
                onChange={(e) => setPortalPassword(e.target.value)}
                placeholder="Min 6 characters (optional)"
                className="w-full md:w-64 p-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            {/* Current Address & Additional Phones */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3 pt-2 border-t border-slate-100">
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current Street Address</label>
                <input
                  value={currentAddress}
                  onChange={(e) => setCurrentAddress(e.target.value)}
                  placeholder="Street address (leave blank if N/A)"
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Apt. No.</label>
                <input
                  value={aptNo}
                  onChange={(e) => setAptNo(e.target.value)}
                  placeholder="Apt"
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                  <input
                    value={addrState}
                    onChange={(e) => setAddrState(e.target.value)}
                    placeholder="TX"
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ZIP</label>
                  <input
                    value={zip}
                    onChange={(e) => setZip(e.target.value)}
                    placeholder="77001"
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Home Phone #</label>
                <input
                  type="tel"
                  value={homePhone}
                  onChange={(e) => setHomePhone(e.target.value)}
                  placeholder="Optional"
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Work Phone #</label>
                <input
                  type="tel"
                  value={workPhone}
                  onChange={(e) => setWorkPhone(e.target.value)}
                  placeholder="Optional"
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Effective Date</label>
                <input
                  type="date"
                  name="effectiveDate"
                  value={formData.effectiveDate}
                  onChange={handleFieldChange}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Requested / Move-In Date</label>
                <input
                  type="date"
                  name="moveInDate"
                  value={formData.moveInDate}
                  onChange={handleFieldChange}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Change / Transfer Note (if Report a Change)
                </label>
                <input
                  name="otherTransferUnit"
                  value={formData.otherTransferUnit}
                  onChange={handleFieldChange}
                  placeholder="Describe change or prior unit # (leave blank if N/A)"
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            {/* LEP & SSC Name Questions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Limited English Proficiency: Need info in another language?
                </label>
                <div className="flex gap-2">
                  <select
                    value={needsOtherLanguage}
                    onChange={(e) => setNeedsOtherLanguage(e.target.value as 'Yes' | 'No' | '')}
                    className="p-2 border border-slate-300 rounded-lg bg-white text-sm"
                  >
                    <option value="">Leave Blank</option>
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                  {needsOtherLanguage === 'Yes' && (
                    <input
                      value={preferredLanguage}
                      onChange={(e) => setPreferredLanguage(e.target.value)}
                      placeholder="Specify language"
                      className="flex-1 p-2 border border-slate-300 rounded-lg text-sm"
                    />
                  )}
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Is current legal name different from Social Security Card?
                </label>
                <select
                  value={legalNameMatchesSsc}
                  onChange={(e) => setLegalNameMatchesSsc(e.target.value as 'Yes' | 'No' | '')}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white text-sm"
                >
                  <option value="">Leave Blank</option>
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Has any adult ever used another name or Social Security #?
                </label>
                <div className="flex gap-2">
                  <select
                    value={usedOtherNamesOrSsn}
                    onChange={(e) => setUsedOtherNamesOrSsn(e.target.value as 'Yes' | 'No' | '')}
                    className="p-2 border border-slate-300 rounded-lg bg-white text-sm"
                  >
                    <option value="">Leave Blank</option>
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                  {usedOtherNamesOrSsn === 'Yes' && (
                    <input
                      value={otherNamesExplanation}
                      onChange={(e) => setOtherNamesExplanation(e.target.value)}
                      placeholder="Explain"
                      className="flex-1 p-2 border border-slate-300 rounded-lg text-sm"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
                Emergency Contact (Optional — leave blank if unknown)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <input
                  value={emgName}
                  onChange={(e) => setEmgName(e.target.value)}
                  placeholder="Contact Full Name"
                  className="p-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  value={emgRelationship}
                  onChange={(e) => setEmgRelationship(e.target.value)}
                  placeholder="Relationship"
                  className="p-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  type="tel"
                  value={emgPhone}
                  onChange={(e) => setEmgPhone(e.target.value)}
                  placeholder="Phone #"
                  className="p-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  type="email"
                  value={emgEmail}
                  onChange={(e) => setEmgEmail(e.target.value)}
                  placeholder="Email Address"
                  className="p-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  value={emgAddress}
                  onChange={(e) => setEmgAddress(e.target.value)}
                  placeholder="Street Address"
                  className="sm:col-span-2 p-2 border border-slate-300 rounded-lg text-sm"
                />
                <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                  <input
                    value={emgCity}
                    onChange={(e) => setEmgCity(e.target.value)}
                    placeholder="City"
                    className="p-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    value={emgState}
                    onChange={(e) => setEmgState(e.target.value)}
                    placeholder="State"
                    className="p-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    value={emgZip}
                    onChange={(e) => setEmgZip(e.target.value)}
                    placeholder="ZIP"
                    className="p-2 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Development / Property Data & Bedroom Size */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-3 mb-4">
              <Home className="w-5 h-5 text-blue-600" />
              2. Development / Property Data &amp; Unit Selection
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Property / Development Name*
                </label>
                <input
                  list="public-tic-properties"
                  value={formData.propertyName}
                  onChange={(e) => handlePropertyNameChange(e.target.value)}
                  placeholder="Enter or select property name"
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-white"
                />
                <datalist id="public-tic-properties">
                  {properties.map((p) => (
                    <option key={p.id} value={p.name} />
                  ))}
                  <option value="TBD" />
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Unit #*</label>
                <input
                  name="unitNumber"
                  value={formData.unitNumber}
                  onChange={handleFieldChange}
                  placeholder="e.g., 104B or TBD"
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bedroom Size (Payment Standard)*
                </label>
                <select
                  name="bedrooms"
                  value={normalizeBedroomKey(formData.bedrooms)}
                  onChange={handleFieldChange}
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-white font-semibold"
                >
                  {PAYMENT_STANDARDS_TABLE.map((row) => (
                    <option key={row.bedrooms} value={row.bedrooms}>
                      {row.label} (${row.monthly.toLocaleString()}/mo Std)
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Property Street Address, City, State, ZIP (leave blank if unknown)
                </label>
                <input
                  name="address"
                  value={formData.address}
                  onChange={handleFieldChange}
                  placeholder="Street Address, City, State, ZIP"
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">County</label>
                <input
                  name="county"
                  value={formData.county}
                  onChange={handleFieldChange}
                  placeholder="Optional"
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">BIN # / CMTS #</label>
                <input
                  name="bin"
                  value={formData.bin}
                  onChange={handleFieldChange}
                  placeholder="Leave blank if unknown"
                  className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
          </section>

          {/* Section 3: All Applicants & Household Composition */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  3. Household Composition — All Applicants &amp; Family Members (Adults 18+ &amp; Minors)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  List all persons who will reside in the unit. Leave fields blank if unknown.
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  name="doNotWishToFurnishDemographics"
                  checked={formData.doNotWishToFurnishDemographics}
                  onChange={handleFieldChange}
                  className="rounded border-slate-300"
                />
                Applicant(s) do not wish to furnish demographic info
              </label>
            </div>

            <div className="space-y-4">
              {formData.householdMembers.map((member, index) => (
                <div key={member.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-bold text-slate-900">
                      Applicant / Member #{index + 1}{' '}
                      {index === 0 ? '(Head of Household)' : ''}
                    </span>
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => removeMember(member.id)}
                        className="text-xs text-red-600 hover:text-red-800 font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove Member
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Legal First Name &amp; M.I.{index === 0 ? '*' : ''}
                      </label>
                      <input
                        value={member.firstName}
                        onChange={(e) => updateMember(member.id, 'firstName', e.target.value)}
                        placeholder="First Name & M.I."
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Legal Last Name{index === 0 ? '*' : ''}
                      </label>
                      <input
                        value={member.lastName}
                        onChange={(e) => updateMember(member.id, 'lastName', e.target.value)}
                        placeholder="Last Name"
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Relationship to Head</label>
                      <input
                        disabled={index === 0}
                        value={member.relationship}
                        onChange={(e) => updateMember(member.id, 'relationship', e.target.value)}
                        placeholder="Spouse, Co-Head, Child, Adult..."
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white disabled:bg-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Date of Birth</label>
                      <input
                        type="date"
                        value={member.dob}
                        onChange={(e) => updateMember(member.id, 'dob', e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Student Status</label>
                      <select
                        value={member.studentStatus}
                        onChange={(e) => updateMember(member.id, 'studentStatus', e.target.value as 'FT' | 'PT' | 'NA')}
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                      >
                        <option value="NA">Not a Student (N/A)</option>
                        <option value="FT">Full-Time Student (FT)</option>
                        <option value="PT">Part-Time Student (PT)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Last 4 of SSN (leave blank if none)
                      </label>
                      <input
                        maxLength={4}
                        value={member.ssnLastFour}
                        onChange={(e) =>
                          updateMember(member.id, 'ssnLastFour', e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        placeholder="1234"
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Email Address (Optional{index === 0 ? ' if same as Section 1' : ''})
                      </label>
                      <input
                        type="email"
                        value={member.email || ''}
                        onChange={(e) => updateMember(member.id, 'email', e.target.value)}
                        placeholder="member@example.com"
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                    {!formData.doNotWishToFurnishDemographics && (
                      <>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Sex</label>
                          <select
                            value={member.sex}
                            onChange={(e) => updateMember(member.id, 'sex', e.target.value as 'M' | 'F' | '')}
                            className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                          >
                            <option value="">Leave Blank</option>
                            <option value="M">Male</option>
                            <option value="F">Female</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Ethnicity</label>
                          <select
                            value={member.ethnicity}
                            onChange={(e) => updateMember(member.id, 'ethnicity', e.target.value as '1' | '2' | '3' | '')}
                            className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                          >
                            <option value="">Leave Blank</option>
                            <option value="1">1 - Hispanic / Latino</option>
                            <option value="2">2 - Not Hispanic / Latino</option>
                            <option value="3">3 - Did Not Respond</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Disabled? (Optional disclosure)
                          </label>
                          <select
                            value={member.disabled}
                            onChange={(e) => updateMember(member.id, 'disabled', e.target.value as '1' | '2' | '3' | '')}
                            className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                          >
                            <option value="">Leave Blank</option>
                            <option value="1">1 - Yes</option>
                            <option value="2">2 - No</option>
                            <option value="3">3 - Did Not Respond</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2 md:col-span-3">
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Race (Optional — check all that apply)
                          </label>
                          <div className="flex flex-wrap gap-3 bg-white p-2 rounded-lg border border-slate-300">
                            {RACE_OPTIONS.map((opt) => (
                              <label key={opt.code} className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={member.race.includes(opt.code)}
                                  onChange={() => toggleMemberRace(member.id, opt.code)}
                                  className="rounded border-slate-300"
                                />
                                {opt.code} - {opt.label}
                              </label>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {formData.householdMembers.length < 7 && (
              <button
                type="button"
                onClick={addMember}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg border border-slate-300 transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Household Member / Applicant ({formData.householdMembers.length}/7)
              </button>
            )}

            {/* Household Composition Follow-up Questions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                <label className="block font-semibold text-slate-800">
                  Is any household member over 18 a full-time student (other than Head or Spouse)?
                </label>
                <div className="flex gap-2">
                  <select
                    value={ftStudentOver18}
                    onChange={(e) => setFtStudentOver18(e.target.value as 'Yes' | 'No' | '')}
                    className="p-2 border border-slate-300 rounded-lg bg-white text-sm"
                  >
                    <option value="">Leave Blank</option>
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                  {ftStudentOver18 === 'Yes' && (
                    <input
                      value={ftStudentSchool}
                      onChange={(e) => setFtStudentSchool(e.target.value)}
                      placeholder="Student name & school"
                      className="flex-1 p-2 border border-slate-300 rounded-lg text-sm bg-white"
                    />
                  )}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                <label className="block font-semibold text-slate-800">
                  Is the Spouse of Head of Household temporarily absent from the home?
                </label>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={spouseAbsent}
                    onChange={(e) => setSpouseAbsent(e.target.value as 'Yes' | 'No' | '')}
                    className="p-2 border border-slate-300 rounded-lg bg-white text-sm"
                  >
                    <option value="">Leave Blank</option>
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                  {spouseAbsent === 'Yes' && (
                    <>
                      <input
                        value={spouseAbsentWhere}
                        onChange={(e) => setSpouseAbsentWhere(e.target.value)}
                        placeholder="Where?"
                        className="flex-1 p-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                      <input
                        value={spouseAbsentReturn}
                        onChange={(e) => setSpouseAbsentReturn(e.target.value)}
                        placeholder="Return date"
                        className="w-28 p-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                      <select
                        value={spouseAbsentIncome}
                        onChange={(e) => setSpouseAbsentIncome(e.target.value as 'Yes' | 'No' | '')}
                        className="p-2 border border-slate-300 rounded-lg bg-white text-sm"
                      >
                        <option value="">Has Income?</option>
                        <option value="No">No Income</option>
                        <option value="Yes">Has Income</option>
                      </select>
                    </>
                  )}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                <label className="block font-semibold text-slate-800">
                  Does anyone require special accommodations due to a disability?
                </label>
                <div className="flex gap-2">
                  <select
                    value={needsSpecialAccom}
                    onChange={(e) => setNeedsSpecialAccom(e.target.value as 'Yes' | 'No' | '')}
                    className="p-2 border border-slate-300 rounded-lg bg-white text-sm"
                  >
                    <option value="">Leave Blank</option>
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                  {needsSpecialAccom === 'Yes' && (
                    <input
                      value={specialAccomDetails}
                      onChange={(e) => setSpecialAccomDetails(e.target.value)}
                      placeholder="Specify requirements"
                      className="flex-1 p-2 border border-slate-300 rounded-lg text-sm bg-white"
                    />
                  )}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                <label className="block font-semibold text-slate-800">
                  Does any elderly or disabled household member require a Live-in Aide?
                </label>
                <select
                  value={needsLiveInAide}
                  onChange={(e) => setNeedsLiveInAide(e.target.value as 'Yes' | 'No' | '')}
                  className="w-full p-2 border border-slate-300 rounded-lg bg-white text-sm"
                >
                  <option value="">Leave Blank</option>
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
            </div>
          </section>

          {/* Section 4: Gross Annual Income & Payment Standards Comparison */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-blue-600" />
                  4. Household Income &amp; Payment Standard Comparison
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  List gross annual income for every household member. Enter 0 if none (Zero Income Affidavit will open).
                </p>
              </div>

              <div className="text-right font-mono tabular-nums">
                <div className="text-xs text-slate-500">Total Reported Income</div>
                <div className="text-lg font-bold text-slate-900">
                  ${totalAnnualIncome.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/yr
                  <span className="text-xs font-normal text-slate-500 ml-1">
                    (${(totalAnnualIncome / 12).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mo)
                  </span>
                </div>
              </div>
            </div>

            {/* Employment & Self-Employment Status Radio Boxes (Auto-Generates Verification / Affidavit PDFs) */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-blue-600" />
                  Employment &amp; Self-Employment Verification Question
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Does the Applicant or household currently have employment or self-employment income? Selecting{' '}
                  <strong>Currently Employed</strong> auto-generates an{' '}
                  <strong>Affordable Housing Employment Verification Form (PDF)</strong>; selecting{' '}
                  <strong>Self-Employed</strong> auto-generates a <strong>Self-Employment Affidavit (PDF)</strong>{' '}
                  included in your total PDF packet.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                {(
                  [
                    {
                      value: 'employed',
                      label: 'Yes — Currently Employed',
                      hint: 'Generates Employment Verification PDF',
                    },
                    {
                      value: 'self_employed',
                      label: 'Self-Employed / Contractor',
                      hint: 'Generates Self-Employment Affidavit PDF',
                    },
                    {
                      value: 'both',
                      label: 'Both Employed & Self-Employed',
                      hint: 'Generates Both Verification & Affidavit',
                    },
                    {
                      value: 'not_employed',
                      label: 'Not Currently Employed',
                      hint: 'No employment form required',
                    },
                  ] as const
                ).map((opt) => {
                  const active = employmentSelection === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                        active
                          ? 'bg-blue-50 border-blue-600 text-slate-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="radio"
                        name="employmentSelection"
                        value={opt.value}
                        checked={active}
                        onChange={() => {
                          setEmploymentSelection(opt.value);
                          if (opt.value !== 'not_employed' && declaredZeroIncome) {
                            setDeclaredZeroIncome(false);
                          }
                        }}
                        className="mt-0.5 text-blue-600"
                      />
                      <div>
                        <span className="font-bold block">{opt.label}</span>
                        <span className="text-[11px] text-slate-500 block mt-0.5">{opt.hint}</span>
                      </div>
                    </label>
                  );
                })}
              </div>

              {(employmentSelection === 'employed' || employmentSelection === 'both') && (
                <div className="p-4 rounded-xl bg-white border border-blue-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-blue-900">
                      Employer Details (Auto-Populates Affordable Housing Employment Verification Form PDF)
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700">
                      Included in Combined PDF Packet
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Employer / Company Name</label>
                      <input
                        value={employerName}
                        onChange={(e) => setEmployerName(e.target.value)}
                        placeholder="Employer Name"
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Job Title / Position</label>
                      <input
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        placeholder="Role / Position"
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Employer Phone</label>
                      <input
                        type="tel"
                        value={employerPhone}
                        onChange={(e) => setEmployerPhone(e.target.value)}
                        placeholder="(555) 000-0000"
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">HR / Employer Email</label>
                      <input
                        type="email"
                        value={employerEmail}
                        onChange={(e) => setEmployerEmail(e.target.value)}
                        placeholder="hr@employer.com"
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">Employer Address</label>
                      <input
                        value={employerAddress}
                        onChange={(e) => setEmployerAddress(e.target.value)}
                        placeholder="Street, City, State, ZIP"
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Hire Date</label>
                      <input
                        type="date"
                        value={empStartDate}
                        onChange={(e) => setEmpStartDate(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Est. Annual Gross Wages ($)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={estimatedGrossAnnual}
                        onChange={(e) => setEstimatedGrossAnnual(parseFloat(e.target.value) || 0)}
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {(employmentSelection === 'self_employed' || employmentSelection === 'both') && (
                <div className="p-4 rounded-xl bg-white border border-indigo-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-indigo-900">
                      Self-Employment Details (Auto-Populates Self-Employment Affidavit PDF)
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700">
                      Included in Combined PDF Packet
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Business / DBA Name</label>
                      <input
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Business or DBA Name"
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Type of Trade / Services</label>
                      <input
                        value={businessType}
                        onChange={(e) => setBusinessType(e.target.value)}
                        placeholder="Rideshare, Consulting, Trade..."
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Business Start Date</label>
                      <input
                        type="date"
                        value={businessStartDate}
                        onChange={(e) => setBusinessStartDate(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Est. Annual Net Income ($)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={estimatedNetAnnual}
                        onChange={(e) => setEstimatedNetAnnual(parseFloat(e.target.value) || 0)}
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm font-mono"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">Business Address</label>
                      <input
                        value={businessAddress}
                        onChange={(e) => setBusinessAddress(e.target.value)}
                        placeholder="Business or Home Office Address"
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">Brief Description of Self-Employment</label>
                      <input
                        value={businessDescription}
                        onChange={(e) => setBusinessDescription(e.target.value)}
                        placeholder="Optional summary of business activities"
                        className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Zero Income Option Banner */}
            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-300 bg-slate-50 cursor-pointer hover:bg-slate-100 transition-colors">
              <input
                type="checkbox"
                checked={isZeroIncomeRequired}
                onChange={(e) => handleToggleZeroIncome(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-blue-600 rounded border-slate-400"
              />
              <div className="text-xs sm:text-sm">
                <span className="font-bold text-slate-900">
                  Applicant / Household has $0 (Zero) Earned or Benefit Income
                </span>
                <p className="text-xs text-slate-600 mt-0.5">
                  Check this box (or leave all income fields at $0) to complete and sign the required{' '}
                  <strong>Zero Income Affidavit</strong> below.
                </p>
              </div>
            </label>

            <div className="space-y-3">
              {formData.incomes.map((inc) => {
                const mem = formData.householdMembers.find((m) => m.id === inc.memberId);
                const memberTotal =
                  (inc.employmentWages || 0) +
                  (inc.socSecurityPensions || 0) +
                  (inc.publicAssistance || 0) +
                  (inc.otherIncome || 0);
                return (
                  <div key={inc.memberId} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-bold text-slate-800">
                        {mem?.firstName || 'Member'} {mem?.lastName || ''} ({mem?.relationship || 'Household'})
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-700 tabular-nums">
                        Subtotal: ${memberTotal.toLocaleString()}/yr
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          (A) Wages / Self-Employed ($/yr)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={inc.employmentWages}
                          onChange={(e) =>
                            updateIncome(inc.memberId, 'employmentWages', parseFloat(e.target.value) || 0)
                          }
                          className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          (B) Soc. Sec / SSI / Pensions ($/yr)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={inc.socSecurityPensions}
                          onChange={(e) =>
                            updateIncome(inc.memberId, 'socSecurityPensions', parseFloat(e.target.value) || 0)
                          }
                          className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          (C) TANF / Unemployment ($/yr)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={inc.publicAssistance}
                          onChange={(e) =>
                            updateIncome(inc.memberId, 'publicAssistance', parseFloat(e.target.value) || 0)
                          }
                          className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          (D) Child Support / Alimony / Other ($/yr)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={inc.otherIncome}
                          onChange={(e) =>
                            updateIncome(inc.memberId, 'otherIncome', parseFloat(e.target.value) || 0)
                          }
                          className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white font-mono"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Optional Tax Return & Outside Support Questions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Previous Year Tax Return Gross Income (leave blank if N/A)
                </label>
                <input
                  value={previousYearTaxIncome}
                  onChange={(e) => setPreviousYearTaxIncome(e.target.value)}
                  placeholder="e.g., $24,000 or N/A"
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Does anyone outside help pay bills regularly?
                </label>
                <div className="flex gap-2">
                  <select
                    value={outsideBillAssistance}
                    onChange={(e) => setOutsideBillAssistance(e.target.value as 'Yes' | 'No' | '')}
                    className="p-2 border border-slate-300 rounded-lg bg-white text-sm"
                  >
                    <option value="">Leave Blank</option>
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                  {outsideBillAssistance === 'Yes' && (
                    <input
                      value={outsideBillDetails}
                      onChange={(e) => setOutsideBillDetails(e.target.value)}
                      placeholder="Person/Agency"
                      className="flex-1 p-2 border border-slate-300 rounded-lg text-sm"
                    />
                  )}
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Any pending benefits awaiting approval?
                </label>
                <div className="flex gap-2">
                  <select
                    value={pendingBenefits}
                    onChange={(e) => setPendingBenefits(e.target.value as 'Yes' | 'No' | '')}
                    className="p-2 border border-slate-300 rounded-lg bg-white text-sm"
                  >
                    <option value="">Leave Blank</option>
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                  {pendingBenefits === 'Yes' && (
                    <input
                      value={pendingBenefitsDetails}
                      onChange={(e) => setPendingBenefitsDetails(e.target.value)}
                      placeholder="Explain"
                      className="flex-1 p-2 border border-slate-300 rounded-lg text-sm"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Live HCHA Payment Standards Schedule & Over-Income Check */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold">
                    HCHA Payment Standard Comparison — Effective November 1, 2026 (100% Percentile)
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    Housing Choice Voucher (HCV) · Veterans Affairs Supportive Housing · Homeownership &amp; Special Programs
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-200 tabular-nums">
                  Selected Unit: {paymentStandardEval.bedroomLabel} (${paymentStandardEval.monthlyStandard.toLocaleString()}/mo · $
                  {paymentStandardEval.annualStandard.toLocaleString()}/yr)
                </span>
              </div>

              <div className="overflow-x-auto bg-white">
                <table className="w-full text-xs text-center border-collapse font-mono tabular-nums">
                  <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">Bedroom Size</th>
                      {PAYMENT_STANDARDS_TABLE.map((col) => (
                        <th
                          key={col.bedrooms}
                          className={`px-3 py-2 font-semibold ${
                            col.bedrooms === paymentStandardEval.bedroomKey ? 'bg-blue-100 text-blue-900' : ''
                          }`}
                        >
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-100">
                      <td className="px-3 py-2 text-left font-sans font-semibold text-slate-700">Monthly Standard</td>
                      {PAYMENT_STANDARDS_TABLE.map((col) => (
                        <td
                          key={col.bedrooms}
                          className={`px-3 py-2 ${
                            col.bedrooms === paymentStandardEval.bedroomKey ? 'bg-blue-50 font-bold text-blue-900' : ''
                          }`}
                        >
                          ${col.monthly.toLocaleString()}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-3 py-2 text-left font-sans font-semibold text-slate-700">12-Mo Annual Equiv.</td>
                      {PAYMENT_STANDARDS_TABLE.map((col) => (
                        <td
                          key={col.bedrooms}
                          className={`px-3 py-2 text-slate-600 ${
                            col.bedrooms === paymentStandardEval.bedroomKey ? 'bg-blue-50 font-bold text-blue-900' : ''
                          }`}
                        >
                          ${col.annual.toLocaleString()}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Real-Time Comparison Result Banner */}
              <div
                className={`px-4 py-3 border-t flex flex-wrap items-center justify-between gap-2 text-xs ${
                  paymentStandardEval.isOverIncome
                    ? 'bg-red-50 border-red-300 text-red-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                {paymentStandardEval.isOverIncome ? (
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold text-red-700 uppercase">
                        OVER INCOME — Exceeds Payment Standard
                      </span>
                      <p className="font-semibold text-red-700 mt-0.5">{paymentStandardEval.overIncomeComment}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>
                      Within {paymentStandardEval.bedroomLabel} Payment Standard ($
                      {paymentStandardEval.monthlyIncome.toLocaleString('en-US', { maximumFractionDigits: 2 })}/mo vs $
                      {paymentStandardEval.monthlyStandard.toLocaleString()}/mo limit).
                    </span>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Conditional Section 5: ZERO INCOME AFFIDAVIT */}
          {isZeroIncomeRequired && (
            <section className="bg-white rounded-2xl shadow-sm border-2 border-amber-400 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <FileCheck2 className="w-5 h-5 text-amber-600" />
                    ZERO INCOME AFFIDAVIT (Required for $0 Household Income)
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Harris County Housing Authority Standard Non-Income Affidavit Certification
                  </p>
                </div>
                <span className="text-xs font-bold text-amber-800 uppercase">Signature Required</span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 space-y-2 leading-relaxed">
                <p>
                  <strong>I do hereby certify and affirm</strong> that I do not have any earned wages and/or any other
                  source of income at the present time. This includes but is not limited to income from any of the
                  following:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 text-[11px] pl-2">
                  <span>• Wages, salaries, tips, commissions, overtime, bonuses</span>
                  <span>• Military pay or Odd jobs</span>
                  <span>• Operation of a business (Self-employment)</span>
                  <span>• Social Security or SSI income</span>
                  <span>• Welfare assistance payments (TANF)</span>
                  <span>• Retirement funds or pensions</span>
                  <span>• Unemployment compensation</span>
                  <span>• Child support or Alimony payments</span>
                  <span>• Disability or Death benefits</span>
                  <span>• Insurance policies or Annuities/investments</span>
                  <span>• Interest, dividends, or property income</span>
                  <span>• Outside contributions/gifts for bills or expenses</span>
                </div>
                <p className="pt-1">
                  By signing below, I understand that I am required to notify the housing authority of any changes in my
                  income within <strong>ten (10) business days</strong> of such change, and I grant permission to obtain
                  copies of any tax returns submitted to the Internal Revenue Service (IRS).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Print Name*</label>
                  <input
                    value={zeroAffidavitPrintName}
                    onChange={(e) => setZeroAffidavitPrintName(e.target.value)}
                    placeholder="Full Legal Name"
                    className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Last 4 of Social Security Number
                  </label>
                  <input
                    maxLength={4}
                    value={zeroAffidavitSsnLast4}
                    onChange={(e) => setZeroAffidavitSsnLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="1234 (or leave blank)"
                    className="w-full p-2.5 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Affidavit Date*</label>
                  <input
                    type="date"
                    value={zeroAffidavitDate}
                    onChange={(e) => setZeroAffidavitDate(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-xs font-bold text-slate-700">Zero Income Affidavit Signature*</label>
                  <button
                    type="button"
                    onClick={() => zeroIncomeSigPadRef.current?.clear()}
                    className="text-xs text-blue-600 hover:underline font-semibold"
                  >
                    Clear Signature
                  </button>
                </div>
                <div className="h-32 w-full border-2 border-dashed border-amber-400 rounded-xl bg-white overflow-hidden">
                  <SignaturePad ref={zeroIncomeSigPadRef} />
                </div>
              </div>

              {/* Optional Statement of Sole Support */}
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSoleSupport}
                    onChange={(e) => setIncludeSoleSupport(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Include Statement of Sole Support (if someone 18+ outside or inside provides support for the zero-income adult)
                </label>
                {includeSoleSupport && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <p className="text-xs text-slate-700">
                      <em>
                        &ldquo;I hereby certify and affirm that I provide support for the above household member 18
                        years or older who does not have any source of income at the present time.&rdquo;
                      </em>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        value={soleSupportName}
                        onChange={(e) => setSoleSupportName(e.target.value)}
                        placeholder="Supporter Print Name"
                        className="p-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                      <input
                        type="date"
                        value={soleSupportDate}
                        onChange={(e) => setSoleSupportDate(e.target.value)}
                        className="p-2 border border-slate-300 rounded-lg text-sm bg-white"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-semibold text-slate-700">Sole Support Signature</label>
                        <button
                          type="button"
                          onClick={() => soleSupportSigPadRef.current?.clear()}
                          className="text-xs text-blue-600 hover:underline font-semibold"
                        >
                          Clear
                        </button>
                      </div>
                      <div className="h-28 w-full border border-dashed border-slate-300 rounded-lg bg-white overflow-hidden">
                        <SignaturePad ref={soleSupportSigPadRef} />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <p className="text-[11px] font-bold text-slate-700">
                Title 18 Section 1001 of the US Code states that a person is guilty of a felony for knowingly and
                willingly making false or fraudulent statements to any department of the U.S. government.
              </p>
            </section>
          )}

          {/* Section 6: Assets, Expenses, Rental & References */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-blue-600" />
                  5. Assets, Expenses, Rental History &amp; References
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Leave any field blank if it does not apply or you are unsure.
                </p>
              </div>
              <div className="flex gap-4 text-xs font-mono font-bold tabular-nums">
                <span className="text-slate-700">Cash Value: ${totalAssetCashValue.toLocaleString()}</span>
                <span className="text-emerald-700">Asset Income: ${totalAssetAnnualIncome.toFixed(2)}</span>
              </div>
            </div>

            {/* Assets by Member */}
            <div className="space-y-3">
              {formData.householdMembers.map((member) => {
                const memberAssets = formData.assets.filter((a) => a.memberId === member.id);
                return (
                  <div key={member.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold text-slate-800">
                        {member.firstName || 'Member'} {member.lastName || ''}&apos;s Assets
                      </span>
                      <button
                        type="button"
                        onClick={() => addAsset(member.id)}
                        className="text-xs px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 font-semibold border border-slate-300 rounded-lg inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Asset
                      </button>
                    </div>
                    {memberAssets.length === 0 ? (
                      <p className="text-xs text-slate-500">No assets entered for this member.</p>
                    ) : (
                      <div className="space-y-2">
                        {memberAssets.map((asset) => (
                          <div
                            key={asset.id}
                            className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-end bg-white p-3 rounded-lg border border-slate-200"
                          >
                            <div className="sm:col-span-2">
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Asset Type</label>
                              <input
                                value={asset.type}
                                onChange={(e) => updateAsset(asset.id, 'type', e.target.value)}
                                placeholder="Checking, Savings, Real Estate..."
                                className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Status</label>
                              <select
                                value={asset.cd}
                                onChange={(e) => updateAsset(asset.id, 'cd', e.target.value as 'C' | 'D' | '')}
                                className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                              >
                                <option value="C">Current (C)</option>
                                <option value="D">Disposed (D)</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">N/R</label>
                              <select
                                value={asset.nr}
                                onChange={(e) => updateAsset(asset.id, 'nr', e.target.value as 'N' | 'R' | '')}
                                className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                              >
                                <option value="N">Necessary (N)</option>
                                <option value="R">Retained (R)</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Cash Value ($)</label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={asset.cashValue}
                                onChange={(e) =>
                                  updateAsset(asset.id, 'cashValue', parseFloat(e.target.value) || 0)
                                }
                                className="w-full p-2 border border-slate-300 rounded-lg text-sm font-mono"
                              />
                            </div>
                            <div className="flex items-end gap-2">
                              <div className="flex-1">
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Interest %</label>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.001"
                                  value={asset.ai}
                                  onChange={(e) => updateAsset(asset.id, 'ai', parseFloat(e.target.value) || 0)}
                                  placeholder="0.02"
                                  className="w-full p-2 border border-slate-300 rounded-lg text-sm font-mono"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => removeAsset(asset.id)}
                                className="p-2 text-red-500 hover:text-red-700"
                                title="Remove Asset"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Medical, Child Care, Previous Housing, Landlords, Vehicles & Pets */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-xs">
              <div className="space-y-3">
                <h3 className="font-bold text-slate-800 uppercase tracking-wide">
                  Medical, Disability &amp; Child Care Expenses
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Anticipated Annual Unreimbursed Medical ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={medicalExpensesAnnual}
                      onChange={(e) => setMedicalExpensesAnnual(parseFloat(e.target.value) || 0)}
                      className="w-full p-2 border border-slate-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Monthly Child Care (age 12 &amp; under) ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={childCareMonthly}
                      onChange={(e) => setChildCareMonthly(parseFloat(e.target.value) || 0)}
                      className="w-full p-2 border border-slate-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>
                <input
                  value={attendantCareExpenses}
                  onChange={(e) => setAttendantCareExpenses(e.target.value)}
                  placeholder="Disability attendant care / apparatus details (leave blank if N/A)"
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  value={childCareProvider}
                  onChange={(e) => setChildCareProvider(e.target.value)}
                  placeholder="Child care provider name & address (leave blank if N/A)"
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="space-y-3">
                <h3 className="font-bold text-slate-800 uppercase tracking-wide">
                  Previous Housing, Landlord &amp; Miscellaneous
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={previousHousingAssistance}
                    onChange={(e) => setPreviousHousingAssistance(e.target.value as 'Yes' | 'No' | '')}
                    className="p-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">Prior Section 8 / Public Housing?</option>
                    <option value="No">No prior assistance</option>
                    <option value="Yes">Yes — prior HUD/PHA</option>
                  </select>
                  <select
                    value={evictedOrAskedToMove}
                    onChange={(e) => setEvictedOrAskedToMove(e.target.value as 'Yes' | 'No' | '')}
                    className="p-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">Ever evicted / asked to move?</option>
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
                {previousHousingAssistance === 'Yes' && (
                  <input
                    value={previousHousingDetails}
                    onChange={(e) => setPreviousHousingDetails(e.target.value)}
                    placeholder="Prior housing agency, dates, name on lease"
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                  />
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  <input
                    value={currentLandlordName}
                    onChange={(e) => setCurrentLandlordName(e.target.value)}
                    placeholder="Current Landlord Name"
                    className="p-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    value={currentLandlordContact}
                    onChange={(e) => setCurrentLandlordContact(e.target.value)}
                    placeholder="Current Landlord Phone #"
                    className="p-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    type="email"
                    value={currentLandlordEmail}
                    onChange={(e) => setCurrentLandlordEmail(e.target.value)}
                    placeholder="Current Landlord Email"
                    className="p-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    value={previousLandlordName}
                    onChange={(e) => setPreviousLandlordName(e.target.value)}
                    placeholder="Previous Landlord Name"
                    className="p-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    value={previousLandlordContact}
                    onChange={(e) => setPreviousLandlordContact(e.target.value)}
                    placeholder="Previous Landlord Phone #"
                    className="p-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    type="email"
                    value={previousLandlordEmail}
                    onChange={(e) => setPreviousLandlordEmail(e.target.value)}
                    placeholder="Previous Landlord Email"
                    className="p-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    value={personalReference1}
                    onChange={(e) => setPersonalReference1(e.target.value)}
                    placeholder="Personal Reference #1 (Name & Phone)"
                    className="p-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <input
                    value={personalReference2}
                    onChange={(e) => setPersonalReference2(e.target.value)}
                    placeholder="Personal Reference #2 (Name & Phone)"
                    className="p-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={vehicles}
                    onChange={(e) => setVehicles(e.target.value)}
                    placeholder="Vehicle Make/Model/Plate"
                    className="col-span-2 p-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <select
                    value={hasPet}
                    onChange={(e) => setHasPet(e.target.value as 'Yes' | 'No' | '')}
                    className="p-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">Pet?</option>
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
                {hasPet === 'Yes' && (
                  <input
                    value={petDescription}
                    onChange={(e) => setPetDescription(e.target.value)}
                    placeholder="Describe pet(s)"
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm"
                  />
                )}
              </div>
            </div>
          </section>

          {/* Section 7: Rent & Student Eligibility (Form 0059 Parts VII & VIII) */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h2 className="text-base font-bold text-slate-900 border-b border-slate-200 pb-2 mb-3">
                6. Rent &amp; Assistance Details (leave blank if unknown)
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tenant Paid Rent ($/mo)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="tenantPaidRent"
                    value={formData.tenantPaidRent}
                    onChange={handleFieldChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Utility Allowance ($/mo)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="utilityAllowance"
                    value={formData.utilityAllowance}
                    onChange={handleFieldChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Rental Assistance ($/mo)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="rentalAssistance"
                    value={formData.rentalAssistance}
                    onChange={handleFieldChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Other Non-Optional Fees ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="otherFees"
                    value={formData.otherFees}
                    onChange={handleFieldChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Federal Rent Assistance?</label>
                  <select
                    name="isFederalAssistance"
                    value={formData.isFederalAssistance}
                    onChange={handleFieldChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Assistance Type (if Yes)</label>
                  <input
                    name="federalAssistanceType"
                    value={formData.federalAssistanceType}
                    onChange={handleFieldChange}
                    disabled={formData.isFederalAssistance !== 'Yes'}
                    placeholder="Section 8 HCV, HOME, VASH..."
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm disabled:bg-slate-100"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                Estimated Tenant Payment + Allowance: <strong>${totalMonthlyTenantRent.toFixed(2)}/mo</strong>
              </p>
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-900 border-b border-slate-200 pb-2 mb-3">
                7. Program Eligibility &amp; Student Status
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Are ALL Household Members Full-Time Students?
                  </label>
                  <select
                    name="areAllFullTimeStudents"
                    value={formData.areAllFullTimeStudents}
                    onChange={handleFieldChange}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
                {formData.areAllFullTimeStudents === 'Yes' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Student Exception Explanation Code
                    </label>
                    <select
                      name="studentExplanationCode"
                      value={formData.studentExplanationCode}
                      onChange={handleFieldChange}
                      className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="">-- Select Exception Code --</option>
                      <option value="1">1 - Receiving TANF assistance</option>
                      <option value="2">2 - Enrolled in job training program (JTPA/WIOA)</option>
                      <option value="3">3 - Married &amp; filing joint tax return</option>
                      <option value="4">4 - Single parent &amp; children not claimed by another</option>
                      <option value="5">5 - Previously under foster care (ages 18–24)</option>
                    </select>
                  </div>
                )}
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <strong>Auto-Generated Document:</strong> A formal <strong>Student Status Certification PDF</strong>{' '}
                  (#4 in the Checklist) is automatically generated from these household student selections and compiled
                  into your final application PDF packet.
                </div>
              </div>
            </div>
          </section>

          {/* Section 8: Agreements, Acknowledgements, Background Check & Multi-Applicant Signatures */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-3 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-blue-600" />
              8. Applicable Agreements, Acknowledgements &amp; Adult Applicant Signatures
            </h2>

            {/* 1. Reasonable Accommodations & ADA Notice */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-700">
              <p className="font-bold text-slate-900">
                A. Notice to All Applicants — Reasonable Accommodations (ADA) &amp; Fair Housing
              </p>
              <p className="leading-relaxed">
                The Housing Authority provides low-rent housing assistance without discrimination based on race, religion,
                sex, color, national origin, age, disability, or familial status. Applicants with disabilities have the
                right to request reasonable accommodations at any time during the application or tenancy process. Fair
                Housing &amp; Equal Opportunity Hotline: <span className="font-mono">1-800-669-9777</span>.
              </p>
              <label className="flex items-start gap-2.5 font-semibold text-slate-800 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={reasonableAccomAck}
                  onChange={(e) => setReasonableAccomAck(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-400 text-blue-600"
                />
                <span>I acknowledge receipt of the Reasonable Accommodations &amp; Equal Housing Opportunity Notice.*</span>
              </label>
            </div>

            {/* 2. Notice of Eligibility Requirements & Right to a Hearing */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-700">
              <p className="font-bold text-slate-900">
                B. Notice of Eligibility Requirements &amp; Right to a Hearing (Texas Property Code §92.3515)
              </p>
              <p className="leading-relaxed">
                Eligibility requires meeting family definition (24 CFR 5.403), citizenship/immigration requirements (24
                CFR 5.500–5.528), income limits, SSN documentation (24 CFR 5.216), and Applicant Suitability Screening
                (rental, credit, criminal, and housekeeping standards). Denied applicants may request an informal hearing in
                writing within ten (10) days of denial. Misrepresentations may result in denial, termination, or
                repayment of housing assistance.
              </p>
              <label className="flex items-start gap-2.5 font-semibold text-slate-800 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={eligibilityHearingAck}
                  onChange={(e) => setEligibilityHearingAck(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-400 text-blue-600"
                />
                <span>
                  I have reviewed the Tenant Eligibility &amp; Selection Criteria and understand that inaccurate or
                  incomplete information may result in application denial.*
                </span>
              </label>
            </div>

            {/* 3. Criminal History Background Check Authorization */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs text-slate-700">
              <p className="font-bold text-slate-900">
                C. Criminal History Background Check Authorization (Section 9(b), Public Law 104-120)
              </p>
              <p className="leading-relaxed">
                Housing Authorities are authorized under Section 9(b) of Public Law 104-120 to obtain national criminal
                history and sex-offender registration checks for all adult household members (including live-in aides).
                Applicant/Tenant authorizes criminal history checks during both the application process and continued
                occupancy.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={criminalLegalName}
                  onChange={(e) => setCriminalLegalName(e.target.value)}
                  placeholder="Full Legal Name (Last, First, Middle)"
                  className="p-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
                <input
                  value={criminalMaidenNames}
                  onChange={(e) => setCriminalMaidenNames(e.target.value)}
                  placeholder="Maiden / Other Names Used (or N/A)"
                  className="p-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
                <input
                  type="date"
                  value={criminalDob}
                  onChange={(e) => setCriminalDob(e.target.value)}
                  className="p-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>
              <label className="flex items-start gap-2.5 font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={criminalAuthAck}
                  onChange={(e) => setCriminalAuthAck(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-400 text-blue-600"
                />
                <span>I authorize Criminal History &amp; Sex-Offender Background Verification for adult applicants.*</span>
              </label>
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Criminal History Authorization Signature*
                  </label>
                  <button
                    type="button"
                    onClick={() => criminalSigPadRef.current?.clear()}
                    className="text-xs text-blue-600 hover:underline font-semibold"
                  >
                    Clear Signature
                  </button>
                </div>
                <div className="h-28 w-full border-2 border-dashed border-slate-300 rounded-xl bg-white overflow-hidden">
                  <SignaturePad ref={criminalSigPadRef} />
                </div>
              </div>
            </div>

            {/* 4. Applicant Certification & All Adult Signatures */}
            <div className="space-y-4 pt-2 border-t border-slate-200">
              <div className="text-xs text-slate-700 bg-slate-50 p-3.5 rounded-lg border border-slate-200 leading-relaxed">
                <strong>D. Applicant Certification (Form 0059 &amp; Housing Application):</strong> By signing below, I/we
                swear and attest under penalties of perjury that all information in this application and Form 0059
                Tenant Income Certification is true and complete, and authorize verification of income, assets, and
                eligibility. I understand I must report changes in income, assets, household composition, address, or
                phone within 14 days (10 business days for Zero Income Affidavit).{' '}
                <strong>
                  WARNING (Title 18, U.S.C. Section 1001): Knowingly making false or fraudulent statements is a federal
                  felony.
                </strong>
              </div>

              {/* Head of Household Signature */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-xs font-bold text-slate-800">
                    Signature of Head of Household* ({formData.householdMembers[0]?.firstName || 'Primary'}{' '}
                    {formData.householdMembers[0]?.lastName || 'Applicant'})
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      sigPadRef.current?.clear();
                      setPrimaryHeadSigUrl(null);
                    }}
                    className="text-xs text-blue-600 hover:underline font-semibold"
                  >
                    Clear Signature
                  </button>
                </div>
                <div className="h-32 w-full border-2 border-dashed border-slate-300 rounded-xl bg-white overflow-hidden">
                  <SignaturePad
                    ref={sigPadRef}
                    onEnd={(dataUrl) => setPrimaryHeadSigUrl(dataUrl)}
                    onClear={() => setPrimaryHeadSigUrl(null)}
                  />
                </div>
              </div>

              {/* Spouse / Co-Head & Other Adult Signatures */}
              <div className="flex flex-wrap gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setShowSpouseSig((v) => !v)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg font-semibold text-slate-800"
                >
                  {showSpouseSig ? 'Hide Spouse / Co-Head Signature' : '+ Add Spouse / Co-Head Signature'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowOtherAdultSig((v) => !v)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg font-semibold text-slate-800"
                >
                  {showOtherAdultSig ? 'Hide Other Adult (18+) Signature' : '+ Add Other Adult (18+) Signature'}
                </button>
              </div>

              {showSpouseSig && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <label className="text-xs font-bold text-slate-800">
                      Signature of Spouse of Head of Household or Co-Head
                    </label>
                    <button
                      type="button"
                      onClick={() => spouseSigPadRef.current?.clear()}
                      className="text-xs text-blue-600 hover:underline font-semibold"
                    >
                      Clear
                    </button>
                  </div>
                  <input
                    value={spousePrintedName}
                    onChange={(e) => setSpousePrintedName(e.target.value)}
                    placeholder="Spouse / Co-Head Printed Name"
                    className="w-full sm:w-80 p-2 border border-slate-300 rounded-lg text-sm bg-white"
                  />
                  <div className="h-28 w-full border border-dashed border-slate-300 rounded-xl bg-white overflow-hidden">
                    <SignaturePad ref={spouseSigPadRef} />
                  </div>
                </div>
              )}

              {showOtherAdultSig && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <label className="text-xs font-bold text-slate-800">Signature of Other Adult (Age 18+)</label>
                    <button
                      type="button"
                      onClick={() => otherAdultSigPadRef.current?.clear()}
                      className="text-xs text-blue-600 hover:underline font-semibold"
                    >
                      Clear
                    </button>
                  </div>
                  <input
                    value={otherAdultPrintedName}
                    onChange={(e) => setOtherAdultPrintedName(e.target.value)}
                    placeholder="Other Adult (18+) Printed Name"
                    className="w-full sm:w-80 p-2 border border-slate-300 rounded-lg text-sm bg-white"
                  />
                  <div className="h-28 w-full border border-dashed border-slate-300 rounded-xl bg-white overflow-hidden">
                    <SignaturePad ref={otherAdultSigPadRef} />
                  </div>
                </div>
              )}

              {/* 5. Terms of Service Agreement @ TOS.ampcg.online */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs text-slate-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">
                    E. Terms of Service &amp; Electronic Submission Agreement — TOS.ampcg.online
                  </p>
                  <a
                    href="https://TOS.ampcg.online"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 hover:underline font-bold"
                  >
                    <span>Read Terms at TOS.ampcg.online</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <p className="leading-relaxed">
                  By checking below, you acknowledge and agree to the AMPCG Foundation &amp; Compliance Portal Terms of
                  Service published at{' '}
                  <a
                    href="https://TOS.ampcg.online"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-700 underline font-semibold"
                  >
                    https://TOS.ampcg.online
                  </a>
                  , including electronic record retention, ESIGN verification, and privacy disclosures.
                </p>
                <label className="flex items-start gap-2.5 font-semibold text-slate-900 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={tosAccepted}
                    onChange={(e) => setTosAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-400 text-blue-600"
                  />
                  <span>
                    I have read and agree to the Terms of Service at <strong>TOS.ampcg.online</strong>.*
                  </span>
                </label>
              </div>

              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 text-xs text-slate-700 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">
                    Acceptance of Program Rules &amp; Occupancy Obligations (Required)
                  </p>
                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-bold uppercase tracking-wider">
                    Required Document
                  </span>
                </div>
                <p className="leading-relaxed">
                  I agree to comply with all AMPCG Affordable Housing Program Rules, including occupancy standards,
                  annual income recertification, mandatory 14-day written notice of any household composition or income
                  changes to <span className="font-semibold">helpdesk@myampcg.online</span>, lease &amp; housekeeping
                  standards, Fair Housing rules, and VAWA protections.
                </p>
                <label className="flex items-start gap-2.5 font-semibold text-slate-900 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={programRulesAccepted}
                    onChange={(e) => setProgramRulesAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-400 text-emerald-600"
                  />
                  <span>
                    I have read, understand, and agree to the <strong>Acceptance of Program Rules</strong>.*
                  </span>
                </label>
              </div>

              {creditCheckConfig?.enabled !== false && (
                <div className="pt-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-2">
                    8F. Credit Check &amp; Financial Screening Verification (Stripe)
                  </p>
                  <StripeCreditCheckWidget
                    applicantName={`${formData.householdMembers[0]?.firstName || ''} ${formData.householdMembers[0]?.lastName || ''}`.trim() || 'Applicant'}
                    applicantEmail={applicantEmail}
                    ssnLastFour={formData.householdMembers[0]?.ssnLastFour}
                    annualIncome={totalAnnualIncome}
                    existingRecord={creditCheckRecord}
                    configOverride={creditCheckConfig}
                    onComplete={(record) => setCreditCheckRecord(record)}
                  />
                </div>
              )}

            </div>
          </section>

          {/* Section 9: Required Checklist Documents — Display, Live PDF Preview & Individual Client Signatures */}
          <section className="bg-white rounded-2xl shadow-sm border-2 border-slate-900 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                  Individual Document Execution · Required Before Submission
                </p>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mt-0.5">
                  <FileCheck2 className="w-5 h-5 text-blue-600" />
                  9. Required Certification Documents — Review &amp; Sign Each Document
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Review each document included in your packet below, preview its generated PDF, and sign
                  directly inside each required document&apos;s signature box.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="text-xs font-mono font-bold px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-300 text-slate-800 tabular-nums">
                  {liveChecklistItems.filter((i) => i.included && i.required && Boolean(documentSignatures[i.key])).length} /{' '}
                  {liveChecklistItems.filter((i) => i.included && i.required).length} Required Signed
                </span>
                {primaryHeadSigUrl && (
                  <button
                    type="button"
                    onClick={handleApplyPrimarySigToUnsigned}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Apply Section 8D Signature to Unsigned
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {liveChecklistItems
                .filter((item) => item.included)
                .map((item) => {
                  const sigUrl = documentSignatures[item.key];
                  const isSigned = Boolean(sigUrl);
                  const isApplied = Boolean(appliedFromPrimaryKeys[item.key]);
                  const summaryLines = getDocumentSummaryLines(item);

                  return (
                    <div
                      key={item.key}
                      className={`rounded-xl border p-4 sm:p-5 space-y-3 transition-colors ${
                        isSigned ? 'border-emerald-300 bg-emerald-50/30' : 'border-slate-300 bg-slate-50/70'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-mono font-bold text-slate-500">#{item.order}</span>
                            <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                            <span className="text-[11px] font-medium text-slate-500">({item.category})</span>
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                                item.required
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-300'
                              }`}
                            >
                              {item.required ? 'Required Document' : 'Optional'}
                            </span>
                          </div>
                          <p className="text-[11px] font-mono text-slate-500 mt-0.5 truncate">{item.filename}</p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-md border ${
                              isSigned
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                : item.required
                                ? 'bg-amber-50 text-amber-800 border-amber-300'
                                : 'bg-slate-100 text-slate-600 border-slate-300'
                            }`}
                          >
                            {isSigned
                              ? `Signed (${documentSignatureDates[item.key] || todayStr})`
                              : item.required
                              ? 'Client Signature Required'
                              : 'Optional — Sign if Applicable'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handlePreviewChecklistDoc(item)}
                            disabled={previewingDocKey === item.key}
                            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{previewingDocKey === item.key ? 'Rendering...' : 'Preview PDF'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-700 space-y-1">
                        {summaryLines.map((line, idx) => (
                          <p key={idx} className="leading-relaxed">
                            &bull; {line}
                          </p>
                        ))}
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-bold text-slate-800">
                            Client E-Signature for Document #{item.order}: {item.title}
                            {item.required ? '*' : ' (Optional)'}
                          </label>
                          <button
                            type="button"
                            onClick={() => clearDocumentSignature(item.key)}
                            className="text-xs text-blue-600 hover:underline font-semibold"
                          >
                            {isApplied ? 'Clear & Sign Manually' : 'Clear Signature'}
                          </button>
                        </div>

                        {isApplied && sigUrl ? (
                          <div className="h-24 w-full border border-emerald-300 rounded-xl bg-white flex items-center justify-between px-4">
                            <img
                              src={sigUrl}
                              alt={`Signature for ${item.title}`}
                              className="h-20 max-w-xs object-contain"
                            />
                            <span className="text-xs font-semibold text-emerald-700">
                              Applied from Section 8D ({documentSignatureDates[item.key] || todayStr})
                            </span>
                          </div>
                        ) : (
                          <div className="h-24 w-full border-2 border-dashed border-slate-300 rounded-xl bg-white overflow-hidden">
                            <SignaturePad
                              ref={(el) => {
                                docSigPadRefs.current[item.key] = el;
                              }}
                              onEnd={(dataUrl) => {
                                setDocumentSignatures((prev) => ({ ...prev, [item.key]: dataUrl }));
                                setDocumentSignatureDates((prev) => ({ ...prev, [item.key]: todayStr }));
                              }}
                              onClear={() => {
                                setDocumentSignatures((prev) => {
                                  const next = { ...prev };
                                  delete next[item.key];
                                  return next;
                                });
                                setDocumentSignatureDates((prev) => {
                                  const next = { ...prev };
                                  delete next[item.key];
                                  return next;
                                });
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-4">
              <label className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={certifyAccuracy}
                  onChange={(e) => setCertifyAccuracy(e.target.checked)}
                  className="mt-1 w-4 h-4 text-blue-600 rounded border-slate-300"
                />
                <span>
                  I certify that all applicants, household members, income/zero-income declarations, assets, employment
                  disclosures, and individual document signatures provided above are accurate and complete.*
                </span>
              </label>

              {paymentStandardEval.isOverIncome && (
                <div className="p-3.5 rounded-xl bg-red-50 border-2 border-red-600 text-red-700 text-xs font-extrabold uppercase">
                  OVER INCOME WARNING: {paymentStandardEval.overIncomeComment}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <span className="text-xs text-slate-500">
                  Upon submission, all {liveChecklistItems.filter((i) => i.included).length} signed checklist documents
                  are compiled into a single PDF packet, loaded into Applicant Details / Attachments, and emailed from{' '}
                  <strong>helpdesk@myampcg.online</strong>.
                </span>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-bold rounded-xl shadow-md transition-colors text-sm whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? 'Compiling Packet & Submitting...' : 'Submit Housing & 0059 Application'}</span>
                </button>
              </div>
            </div>
          </section>
        </form>
      </div>

      {previewPdf && (
        <div className="fixed inset-0 bg-slate-900/75 flex items-center justify-center p-4 z-[4000]">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{previewPdf.title}</p>
                <p className="text-xs text-slate-300 font-mono truncate">{previewPdf.filename}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewPdf.url}
                  download={previewPdf.filename}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
                >
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewPdf(null)}
                  className="p-1.5 text-slate-300 hover:text-white rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <PdfCanvasViewer src={previewPdf.url} title={previewPdf.title} className="w-full flex-1" />
          </div>
        </div>
      )}
    </div>
  );
};

export default PublicTic0059Application;
