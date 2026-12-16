const fs = require('fs');
let code = fs.readFileSync('App.tsx', 'utf8');

const hooks1 = `  // --- RECONSTRUCTED LOGIC ---
  const INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutes
  const resetInactivityTimer = useCallback(() => {
    if (isAppLocked) return;
    if (inactivityTimer.current) {
      clearTimeout(inactivityTimer.current);
    }
    inactivityTimer.current = window.setTimeout(() => {
      setIsAppLocked(true);
      logAction('Security', 'Session locked due to inactivity.');
    }, INACTIVITY_TIMEOUT);
  }, [isAppLocked, logAction]);

  useEffect(() => {
    window.addEventListener('mousemove', resetInactivityTimer);
    window.addEventListener('keydown', resetInactivityTimer);
    window.addEventListener('click', resetInactivityTimer);
    resetInactivityTimer();
    return () => {
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
      window.removeEventListener('mousemove', resetInactivityTimer);
      window.removeEventListener('keydown', resetInactivityTimer);
      window.removeEventListener('click', resetInactivityTimer);
    };
  }, [resetInactivityTimer]);`;

const hooks2Regex = /  const handleAction = useCallback\(\(action: string, data\?: any\) => \{[\s\S]*?const daysPastDue = useMemo\(\(\) => \{[\s\S]*?\}, \[state\.currentSystemDate\]\);/;

const hooks2Match = code.match(hooks2Regex);
if (!hooks2Match) {
    console.error("hooks2 not found");
    process.exit(1);
}

let hooks2 = hooks2Match[0];

// Remove them from original positions
code = code.replace(hooks1, '');
code = code.replace(hooks2, '');

// Fix daysPastDue state.currentSystemDate to state?.currentSystemDate
hooks2 = hooks2.replace(/state\.currentSystemDate/g, 'state?.currentSystemDate');

// Insert them before if (isLoading)
const target = '  if (isLoading) {';
const replacement = hooks1 + '\n\n' + hooks2 + '\n\n' + target;

code = code.replace(target, replacement);

fs.writeFileSync('App.tsx', code);
console.log("Fixed App.tsx");
