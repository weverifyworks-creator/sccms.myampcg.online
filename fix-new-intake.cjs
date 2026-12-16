const fs = require('fs');
let code = fs.readFileSync('components/NewIntakeModal.tsx', 'utf8');
code = code.replace(
  "targetAudience: '',",
  "targetAudience: '',\n                websiteGoals: [],\n                marketingGoals: [],\n                budget: '',"
);
fs.writeFileSync('components/NewIntakeModal.tsx', code);
