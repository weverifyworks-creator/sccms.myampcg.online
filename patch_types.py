with open('types.ts', 'r') as f:
    content = f.read()

types_to_add = """
export interface ClientDocument {
    id: string;
    type: string;
    status: 'Pending' | 'Approved' | 'Rejected' | string;
    uploadDate: string;
    fileUrl?: string;
    fileName?: string;
}

export interface ClientCmsRecord {
    id: string;
    clientId: number;
    status: string;
    programParticipationType: string;
    annualCertificationDate: string;
    notes: string;
    documents: ClientDocument[];
}

export interface ComplianceBinItem {
    id: string;
    clientName: string;
    submissionDate: string;
    status: string;
    packetData: any;
}
"""

if "export interface ClientCmsRecord" not in content:
    content += "\n" + types_to_add

if "clientCmsRecords?:" not in content:
    content = content.replace("export interface AppState {", "export interface AppState {\n    clientCmsRecords?: ClientCmsRecord[];\n    complianceBin?: ComplianceBinItem[];")

with open('types.ts', 'w') as f:
    f.write(content)
