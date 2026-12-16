import fs from 'fs';

let content = fs.readFileSync('components/ActiveProgramsDashboard.tsx', 'utf-8');

const generateFunc = `
    const handleGenerateDocument = (profile: ClientProgramProfile, type: 'app' | 'consent') => {
        try {
            const { jsPDF } = (window as any).jspdf;
            const doc = new jsPDF();
            
            doc.setFontSize(20);
            if (type === 'app') {
                doc.text("Application of Program Assistance", 20, 20);
            } else {
                doc.text("Consent of Release", 20, 20);
            }
            
            doc.setFontSize(12);
            doc.text(\`Client Name: \${profile.clientName}\`, 20, 40);
            doc.text(\`File Number: \${profile.clientFileNumber}\`, 20, 50);
            doc.text(\`Email: \${profile.email || 'N/A'}\`, 20, 60);
            doc.text(\`Certification Date: \${profile.certificationDate || 'N/A'}\`, 20, 70);
            doc.text(\`Status: \${profile.status}\`, 20, 80);
            
            doc.text("This document is auto-generated based on the client profile data.", 20, 100);
            
            if (profile.signatureDataUrl) {
                doc.text("Electronic Signature:", 20, 120);
                doc.addImage(profile.signatureDataUrl, 'PNG', 20, 130, 50, 20);
            } else {
                doc.text("Electronic Signature: Signed on file", 20, 120);
            }

            const dateStr = new Date().toISOString().split('T')[0];
            doc.text(\`Generated on: \${dateStr}\`, 20, 160);
            
            const pdfBlob = doc.output('blob');
            const reader = new FileReader();
            reader.readAsDataURL(pdfBlob);
            reader.onloadend = () => {
                const base64data = reader.result as string;
                const newFile = {
                    id: \`auto-doc-\${Date.now()}\`,
                    name: type === 'app' ? \`Application_Program_Assistance_\${profile.clientName}.pdf\` : \`Consent_of_Release_\${profile.clientName}.pdf\`,
                    type: 'application/pdf',
                    url: base64data,
                    createdAt: new Date().toISOString(),
                    clientId: profile.clientId || profile.id,
                    tags: ['auto-generated', type === 'app' ? 'Application' : 'Consent', 'AMPCAP CMS']
                };
                
                if (managedFiles) {
                    onUpdateState('managedFiles', [...managedFiles, newFile]);
                } else {
                    onUpdateState('managedFiles', [newFile]);
                }
                
                if (type === 'app') {
                    handleUpdateDocStatus(profile.id, 'app', true);
                } else if (type === 'consent') {
                    handleUpdateDocStatus(profile.id, 'consentToRelease', true);
                }
                
                alert(\`Generated and saved \${newFile.name}\`);
            };
        } catch(err) {
            console.error(err);
            alert("Failed to generate PDF document.");
        }
    };
`;

content = content.replace(
    "const handleUpdateDocStatus = (profileId: string, docKey: keyof ClientProgramProfile['documents'], val: boolean) => {",
    generateFunc + "\n    const handleUpdateDocStatus = (profileId: string, docKey: keyof ClientProgramProfile['documents'], val: boolean) => {"
);

const buttonsStr = `                                    <div className="mt-4 pt-4 border-t flex justify-end gap-2">
                                        <button onClick={() => handleGenerateDocument(selectedProfile, 'app')} className="bg-green-50 text-green-700 font-medium px-4 py-2 rounded-lg hover:bg-green-100 text-sm">Generate Application</button>
                                        <button onClick={() => handleGenerateDocument(selectedProfile, 'consent')} className="bg-purple-50 text-purple-700 font-medium px-4 py-2 rounded-lg hover:bg-purple-100 text-sm">Generate Consent</button>
                                        <button onClick={() => onGenerateTic ? onGenerateTic(selectedProfile) : alert(\`Generated TIC for \${selectedProfile.clientName}\`)} className="bg-blue-50 text-blue-700 font-medium px-4 py-2 rounded-lg hover:bg-blue-100 text-sm">Generate T.I.C</button>
                                    </div>`;

content = content.replace(
    /<div className="mt-4 pt-4 border-t flex justify-end">[\s\S]*?<\/div>/,
    buttonsStr
);

fs.writeFileSync('components/ActiveProgramsDashboard.tsx', content);
