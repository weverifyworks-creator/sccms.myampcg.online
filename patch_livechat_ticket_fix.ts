import * as fs from 'fs';
let code = fs.readFileSync('components/LiveChatManagerNew.tsx', 'utf-8');

const ticketHandler = `
        } else if (data.type === 'new_ticket') {
          const t = data.ticket;
          addHelpdeskTicket({
            title: t.subject ? \`\${t.subject}\` : \`Support Ticket: \${t.name || 'Unknown'}\`,
            description: t.issue || (t.messages && t.messages.length > 0 ? t.messages[0].text : 'No description'),
            email: t.email || t.requester || 'unknown@example.com',
            priority: t.priority?.toLowerCase() || 'medium',
            status: t.status?.toLowerCase() || 'open',
            updates: []
          });
        } else if (data.type === 'config_update') {
`;

code = code.replace(/} else if \(data.type === 'new_ticket'\) {[\s\S]*?} else if \(data.type === 'config_update'\) {/, ticketHandler.trim());

fs.writeFileSync('components/LiveChatManagerNew.tsx', code);
