import fs from 'fs';

let code = fs.readFileSync('App.tsx', 'utf-8');

// Remove showLiveChatManager state
code = code.replace(/const \[showLiveChatManager, setShowLiveChatManager\] = useState\(false\);\n/, '');

// Remove the toggle action
code = code.replace(/case 'toggleLiveChatManager': setShowLiveChatManager\(!showLiveChatManager\); break;\n/, '');

// Remove the rendering of LiveChatManagerNew
const managerRegex = /\{showLiveChatManager && \([\s\S]*?\}\)/;
code = code.replace(managerRegex, '');

// Also remove the unused LiveChatManager imports
code = code.replace(/import LiveChatManagerNew from '\.\/components\/LiveChatManagerNew';\n/, '');
code = code.replace(/import \{ LiveChatManager \} from '\.\/components\/LiveChatManager';\n/, '');

fs.writeFileSync('App.tsx', code);
console.log('Done');
