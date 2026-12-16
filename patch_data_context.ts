import fs from 'fs';

let code = fs.readFileSync('context/DataContext.tsx', 'utf-8');

const target = `if (!currentUser) return;
        const newTicket = {
            id: 'TCK-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
            userId: currentUser.id,
            userName: currentUser.name,`;
const replacement = `const newTicket = {
            id: 'TCK-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
            userId: currentUser?.id || Date.now(),
            userName: currentUser?.name || ticketData.email || 'Guest',`;
            
code = code.replace(target, replacement);

fs.writeFileSync('context/DataContext.tsx', code);
console.log('Done');
