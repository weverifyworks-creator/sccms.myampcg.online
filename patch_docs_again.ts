import fs from 'fs';
let content = fs.readFileSync('components/ActiveProgramsDashboard.tsx', 'utf-8');

// I need to fix the handleGenerateDocument function to correctly create a ManagedFile
// and update otherDocumentIds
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
                    name: type === 'app' ? \`\${profile.clientFileNumber}_Application_Program_Assistance.pdf\` : \`\${profile.clientFileNumber}_Consent_of_Release.pdf\`,
                    type: 'application/pdf',
                    size: pdfBlob.size,
                    content: base64data,
                    parentId: null
                };
                
                if (managedFiles) {
                    onUpdateState('managedFiles', [...managedFiles, newFile]);
                } else {
                    onUpdateState('managedFiles', [newFile]);
                }
                
                // Link the file to the profile
                const updatedDocIds = [...(profile.documents.otherDocumentIds || []), newFile.id];
                handleUpdateDocStatus(profile.id, 'otherDocumentIds' as any, updatedDocIds as any);
                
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
    /const handleGenerateDocument = \(profile: ClientProgramProfile, type: 'app' \| 'consent'\) => \{[\s\S]*?alert\("Failed to generate PDF document."\);\s*\}\s*\};\s*const handleUpdateDocStatus/g,
    generateFunc + "\n    const handleUpdateDocStatus"
);

fs.writeFileSync('components/ActiveProgramsDashboard.tsx', content);
