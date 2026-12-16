const fs = require('fs');
let code = fs.readFileSync('App.tsx', 'utf8');

const handler = `
  const handleGenerateTicFromProfile = (profile: ClientProgramProfile) => {
    // Convert profile app info to LihtcTicFormData
    const data: LihtcTicFormData = {
        certificationOption: 'Initial Certification',
        otherTransferUnit: '',
        effectiveDate: profile.ticData?.moveInDate || new Date().toISOString().split('T')[0],
        moveInDate: profile.ticData?.moveInDate || new Date().toISOString().split('T')[0],
        propertyId: profile.programId,
        propertyName: activePrograms.find(p => p.id === profile.programId)?.name || '',
        county: '', bin: '', cmts: '', unitNumber: '', bedrooms: '', address: '',
        householdMembers: [{ 
            id: \`m-\${Date.now()}\`, 
            relationship: 'HEAD',
            firstName: profile.clientName.split(' ')[0] || '',
            lastName: profile.clientName.split(' ').slice(1).join(' ') || '',
            dob: '', studentStatus: 'NA', ssnLastFour: '', sex: '', ethnicity: '', race: [], disabled: ''
        }],
        incomes: [{
            memberId: \`m-\${Date.now()}\`,
            employmentWages: profile.ticData?.annualIncome || 0,
            socSecurityPensions: 0, publicAssistance: 0, otherIncome: 0
        }], 
        assets: [{
            id: \`a-\${Date.now()}\`,
            memberId: \`m-\${Date.now()}\`,
            type: 'Checking', cd: '', nr: '',
            cashValue: profile.ticData?.totalAssets || 0,
            ai: 0
        }], 
        totalNonNecessaryPersonalProperty: 0, currentIncomeLimit: 0, programSelections: {}, isOverIncome: false,
        tenantPaidRent: 0, utilityAllowance: 0, rentalAssistance: 0, otherFees: 0, applicableRentLimit: 0, 
        isFederalAssistance: 'No', federalAssistanceType: '', otherFederalAssistance: '',
        areAllFullTimeStudents: 'No', studentExplanationCode: '', studentExplanationDocAttached: false, doNotWishToFurnishDemographics: false, 
        tenantSignatureDates: [], ownerSignatureDate: '', incomeWorksheets: []
    };
    setTicToView({ data, isSupervisorReview: false });
    setActiveModal('viewTic');
  };

  const handleTicFileCreated = (file: ManagedFile, ticData: LihtcTicFormData, docIdToUpdate?: string | null) => {
`;

code = code.replace(
  "  const handleTicFileCreated = (file: ManagedFile, ticData: LihtcTicFormData, docIdToUpdate?: string | null) => {",
  handler
);

const oldComponent = `{mainView === 'Active Programs' && <ActiveProgramsDashboard activePrograms={activePrograms} clientProfiles={clientProgramProfiles} onUpdateState={(key, value) => updateState(key, value)} leads={leads} currentUser={currentUser} />}`;
const newComponent = `{mainView === 'Active Programs' && <ActiveProgramsDashboard activePrograms={activePrograms} clientProfiles={clientProgramProfiles} onUpdateState={(key, value) => updateState(key, value)} leads={leads} currentUser={currentUser} onGenerateTic={handleGenerateTicFromProfile} />}`;

code = code.replace(oldComponent, newComponent);

fs.writeFileSync('App.tsx', code);
