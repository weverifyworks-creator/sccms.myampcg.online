const fs = require('fs');
let code = fs.readFileSync('context/DataContext.tsx', 'utf8');

code = code.replace(
  "Bill, FormSubmission } from '../types';",
  "Bill, FormSubmission, IRReport } from '../types';"
);

code = code.replace(
  "addCitation: (citation: Citation) => void;",
  "addCitation: (citation: Citation) => void;\n    addIrReport: (report: Omit<IRReport, 'id' | 'reportDate'>) => void;"
);

const addCitationFunc = `    const addCitation = useCallback((citation: Citation) => {`;
const addIrReportFunc = `    const addIrReport = useCallback((report: Omit<IRReport, 'id' | 'reportDate'>) => {
        const newReport: IRReport = {
            ...report,
            id: \`IR-\${Date.now()}\`,
            reportDate: new Date().toISOString()
        };
        setState(prev => {
            if (!prev) return null;
            return { ...prev, irReports: [newReport, ...prev.irReports] };
        });
        logAction('Incident Report', \`Submitted new Incident Report: \${report.category}\`);
    }, [logAction]);

    const addCitation = useCallback((citation: Citation) => {`;

code = code.replace(addCitationFunc, addIrReportFunc);

code = code.replace(
  "addCitation, addInspection,",
  "addCitation, addIrReport, addInspection,"
);

fs.writeFileSync('context/DataContext.tsx', code);
console.log("DataContext patched.");
