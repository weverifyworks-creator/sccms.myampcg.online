import * as fs from 'fs';
let appTsx = fs.readFileSync('src/weverify/App.tsx', 'utf-8');

appTsx = appTsx.replace("import { LiveChat } from './components/LiveChat';", "import { LiveChatWidget } from '../../components/LiveChatWidget';");
appTsx = appTsx.replace(/<LiveChat \/>/g, "<LiveChatWidget />");

fs.writeFileSync('src/weverify/App.tsx', appTsx);
