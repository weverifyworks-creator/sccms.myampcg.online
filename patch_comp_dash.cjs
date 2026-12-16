const fs = require('fs');
let code = fs.readFileSync('components/ComplianceDashboard.tsx', 'utf8');

if (!code.includes('showTransactionalSummary')) {
    code = code.replace(
        `const ComplianceDashboard: React.FC<ComplianceDashboardProps> = ({ documents, properties, files, users, onOpenFile, onAction, onEditTic, onViewTic, onUpdateDocument }) => {`,
        `const ComplianceDashboard: React.FC<ComplianceDashboardProps> = ({ documents, properties, files, users, onOpenFile, onAction, onEditTic, onViewTic, onUpdateDocument }) => {
  const [showTransactionalSummary, setShowTransactionalSummary] = useState(false);`
    );

    code = code.replace(
        `<h1 className="text-3xl font-bold text-black">Compliance Dashboard</h1>`,
        `<h1 className="text-3xl font-bold text-black">Compliance Dashboard</h1>
        {showTransactionalSummary && (
            <div className="fixed inset-0 bg-black bg-opacity-50 z-[2000] flex items-center justify-center p-4">
                <TransactionalSpreadsheetSummary documents={documents} users={users} onClose={() => setShowTransactionalSummary(false)} />
            </div>
        )}`
    );

    code = code.replace(
        `<div className="flex gap-3">`,
        `<div className="flex gap-3">
            <button
                onClick={() => setShowTransactionalSummary(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded shadow flex items-center gap-2"
            >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                Subsidy Sync Review
            </button>`
    );
    fs.writeFileSync('components/ComplianceDashboard.tsx', code);
}
