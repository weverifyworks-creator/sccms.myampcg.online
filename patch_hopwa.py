with open('components/ClientIntakeWizard.tsx', 'r') as f:
    code = f.read()

code = code.replace(
    """        const newItem: ComplianceBinItem = {
            id: `HOPWA-${Date.now()}`,
            clientName: formData.applicantName,
            submissionDate: new Date().toISOString(),
            status: 'Pending Review',
            packetData: formData
        };""",
    """        const newItem: ComplianceBinItem = {
            id: `HOPWA-${Date.now()}`,
            clientName: formData.applicantName,
            submissionDate: new Date().toISOString(),
            status: 'Pending Review',
            packetData: {
                ...formData,
                documentType: 'HOPWA Client Intake',
                sourceUrl: 'https://www.ampcgfoundation.org/programs/docs/hopwa.pdf'
            }
        };"""
)

with open('components/ClientIntakeWizard.tsx', 'w') as f:
    f.write(code)
