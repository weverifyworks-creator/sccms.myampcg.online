sed -i '/await setDoc(doc(db, '\''emails'\'', newEmail.id), newEmail);/a\
\
    if (composeData.to.toLowerCase() === "helpdesk@identityverified.site") {\
      const ticketId = "TKT-" + Math.random().toString(36).substring(2, 8).toUpperCase();\
      const ticket = {\
        id: ticketId,\
        userId: user?.uid || "guest",\
        userName: user?.name || userEmail || "User",\
        category: "General",\
        title: composeData.subject || "Helpdesk Request",\
        description: composeData.body,\
        priority: "Medium",\
        status: "Open",\
        submittedDate: new Date().toISOString(),\
        lastUpdatedDate: new Date().toISOString(),\
        updates: [{ date: new Date().toISOString(), by: "System", message: "Ticket created from email." }]\
      };\
      await setDoc(doc(db, "helpdesk_tickets", ticketId), ticket);\
\
      const autoReply: Email = {\
        id: Math.random().toString(36).substring(2, 10),\
        from: "helpdesk@identityverified.site",\
        to: userEmail,\
        subject: `Re: ${composeData.subject} [Ticket: ${ticketId}]`,\
        body: `Thank you for contacting the helpdesk. Your request has been received and a ticket has been created.\n\nTicket Number: ${ticketId}\n\nOur team will review your request and get back to you shortly.\n\nBest regards,\nMulti Organizational Support Helpdesk`,\
        timestamp: new Date().toISOString(),\
        folder: "INBOX",\
        status: "UNREAD",\
        ownerId: user?.uid\
      };\
      await setDoc(doc(db, "emails", autoReply.id), autoReply);\
    }\
' src/weverify/pages/ClientMailbox.tsx
