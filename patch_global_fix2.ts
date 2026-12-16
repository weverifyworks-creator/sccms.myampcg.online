import * as fs from 'fs';
let code = fs.readFileSync('components/GlobalSupportWidget.tsx', 'utf-8');

code = code.replace(
  /className=\{\`fixed bottom-24 right-6 z-\[9999\] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200 \$\{isFullscreen \? '\!fixed \!inset-0 \!w-\[100vw\] \!h-\[100vh\] \!transform-none \!rounded-none \!border-none \!max-w-none \!max-h-none' : ''\}\`/,
  "className={`fixed bottom-24 right-6 z-[9999] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200 ${isFullscreen ? '!fixed !inset-0 !w-[100vw] !h-[100vh] !transform-none !rounded-none !border-none !max-w-none !max-h-none' : ''}`}"
);

fs.writeFileSync('components/GlobalSupportWidget.tsx', code);
