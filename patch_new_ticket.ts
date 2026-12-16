import * as fs from 'fs';
let code = fs.readFileSync('components/LiveChatManagerNew.tsx', 'utf-8');

if (!code.includes('useData')) {
    code = code.replace("import { motion } from 'motion/react';", "import { motion } from 'motion/react';\nimport { useData } from '../context/DataContext';");
    code = code.replace("const LiveChatManagerNew: React.FC<LiveChatManagerNewProps> = ({ onClose, isEmbedded }) => {", "const LiveChatManagerNew: React.FC<LiveChatManagerNewProps> = ({ onClose, isEmbedded }) => {\n  const { addHelpdeskTicket } = useData();");
}

code = code.replace(/} else if \(data.type === 'config_update'\) {/, "} else if (data.type === 'new_ticket') {\n          addHelpdeskTicket({\n            title: `Support Ticket: ${data.ticket.name}`,\n            description: data.ticket.issue,\n            email: data.ticket.email,\n            priority: 'medium',\n            status: 'open',\n            updates: []\n          });\n        } else if (data.type === 'config_update') {");

fs.writeFileSync('components/LiveChatManagerNew.tsx', code);
