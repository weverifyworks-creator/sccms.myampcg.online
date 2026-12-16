const fs = require('fs');
let code = fs.readFileSync('components/ComplianceDashboard.tsx', 'utf8');

code = code.replace(
  `import React, { useState, useMemo } from 'react';`,
  `import React, { useState, useMemo } from 'react';\nimport TransactionalSpreadsheetSummary from './TransactionalSpreadsheetSummary';`
);

if (!code.includes('activeTab')) {
    code = code.replace(
        `const ComplianceDashboard: React.FC<ComplianceDashboardProps> = ({`,
        `const ComplianceDashboard: React.FC<ComplianceDashboardProps> = ({`
    );
    // Wait, let's look at the structure of ComplianceDashboard to add tabs
}
