import fs from 'fs';

let code = fs.readFileSync('context/DataContext.tsx', 'utf-8');

// Replace addHelpdeskTicket: () => {}, with a proper implementation
const target = "addHelpdeskTicket: () => {},";
const replacement = `addHelpdeskTicket: (ticketData) => {
        if (!currentUser) return;
        const newTicket = {
            id: 'TCK-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
            userId: currentUser.id,
            userName: currentUser.name,
            submittedDate: new Date().toISOString(),
            lastUpdatedDate: new Date().toISOString(),
            status: 'OPEN',
            updates: [],
            ...ticketData
        };
        setState(prev => {
            if (!prev) return prev;
            const newState = {
                ...prev,
                helpdeskTickets: [newTicket, ...(prev.helpdeskTickets || [])]
            };
            api.saveData(newState);
            return newState;
        });
    },`;

code = code.replace(target, replacement);

fs.writeFileSync('context/DataContext.tsx', code);
console.log('Done');
