import * as fs from 'fs';
let code = fs.readFileSync('types.ts', 'utf-8');

const newInterfaces = `
export interface ClientDocument {
    id: string;
    type: 'Application' | 'Income' | 'TIC' | 'Residency' | 'Disability Verification' | string;
    fileUrl: string;
    status: 'Pending' | 'Approved' | 'Rejected';
    uploadDate: string;
}

export interface ClientCmsRecord {
    id: string;
    clientId: number;
    clientName: string;
    programParticipationType: string;
    annualCertificationDate: string;
    notes: string;
    documents: ClientDocument[];
    status: 'Incomplete' | 'Pending Review' | 'Compliant/Eligible';
}
`;

code = code.replace('export interface AppState {', newInterfaces + '\nexport interface AppState {\n    clientCmsRecords: ClientCmsRecord[];');

fs.writeFileSync('types.ts', code);
