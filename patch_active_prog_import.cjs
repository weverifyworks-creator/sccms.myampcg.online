const fs = require('fs');
let code = fs.readFileSync('components/ActiveProgramsDashboard.tsx', 'utf8');
code = code.replace(
    `import React, { useState, useMemo } from 'react';`,
    `import React, { useState, useMemo, useEffect } from 'react';`
);
fs.writeFileSync('components/ActiveProgramsDashboard.tsx', code);
