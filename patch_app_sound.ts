import * as fs from 'fs';
let code = fs.readFileSync('App.tsx', 'utf-8');

const intervalLogic = `
  const hasUnreadChats = state?.chatSessions?.some((s: any) => s.unreadByAdmin > 0 && s.status !== 'closed');
  
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (hasUnreadChats) {
        interval = setInterval(() => {
            playChatSound();
        }, 3000);
    }
    return () => {
        if (interval) clearInterval(interval);
    };
  }, [hasUnreadChats, playChatSound]);

`;

code = code.replace("const playChatSound = useCallback(() => {", intervalLogic + "const playChatSound = useCallback(() => {");
fs.writeFileSync('App.tsx', code);
