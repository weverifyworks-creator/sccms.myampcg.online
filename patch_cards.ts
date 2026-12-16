import fs from 'fs';
let content = fs.readFileSync('App.tsx', 'utf-8');
content = content.replace("import { MENU_LINKS } from './constants';", "import { MENU_LINKS, LINK_CARDS } from './constants';");
content = content.replace(/cards=\{cards\}/g, "cards={LINK_CARDS}");
content = content.replace(/card=\{cards\.find/g, "card={LINK_CARDS.find");
fs.writeFileSync('App.tsx', content);
