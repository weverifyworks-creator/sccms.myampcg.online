import re

with open('App.tsx', 'r') as f:
    code = f.read()

ticket_effect = """
  // EMAIL POLLING (SIMULATION)
  useEffect(() => {
    if (!state) return;
    
    // Simulate finding an unread email forwarded from helpdesk@weverify.works
    const hasUnreadHelpdesk = state.inboxEmails?.find(e => !e.read && e.sender === 'helpdesk@weverify.works');
    
    if (hasUnreadHelpdesk) {
        const ticketId = `TKT-${Math.floor(Math.random() * 10000)}`;
        
        const newTicket = {
            id: ticketId,
            userId: currentUser.id,
            userName: currentUser.name,
            submittedDate: new Date().toISOString(),
            lastUpdatedDate: new Date().toISOString(),
            status: 'Open' as any,
            updates: [{ date: new Date().toISOString(), text: "Ticket auto-created from incoming helpdesk correspondence.", author: "System" }],
            subject: hasUnreadHelpdesk.subject,
            category: 'IT' as any,
            priority: 'Medium' as any,
            description: hasUnreadHelpdesk.body
        };
        
        const updatedEmails = state.inboxEmails.map(e => e.id === hasUnreadHelpdesk.id ? { ...e, read: true } : e);
        
        const newState = {
            ...state,
            inboxEmails: updatedEmails,
            helpdeskTickets: [...(state.helpdeskTickets || []), newTicket]
        };
        
        setState(newState);
        api.saveData(newState);
        addNotification(`New Support Ticket Created: ${ticketId}`);
    }
  }, [state, currentUser]);
"""

code = code.replace(
    "  const [showObsequeEmailNotice, setShowObsequeEmailNotice] = useState(false);",
    "  const [showObsequeEmailNotice, setShowObsequeEmailNotice] = useState(false);\n" + ticket_effect
)

with open('App.tsx', 'w') as f:
    f.write(code)

