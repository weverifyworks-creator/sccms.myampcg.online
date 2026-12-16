const fs = require('fs');
let code = fs.readFileSync('components/TransactionalSpreadsheetSummary.tsx', 'utf8');
code = code.replace(
    `tenant: d.tenantName || 'Unknown',`,
    `tenant: d.lastName || 'Unknown',`
);
code = code.replace(
    `type: d.type,`,
    `type: d.documentType,`
);
fs.writeFileSync('components/TransactionalSpreadsheetSummary.tsx', code);
