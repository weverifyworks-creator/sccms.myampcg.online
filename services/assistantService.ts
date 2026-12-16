
import { AppState, User, Task, HelpdeskTicket, SystemLogEntry, ManagedFile } from '../types';
import { GoogleGenAI, Type } from "@google/genai";
import * as emailService from './emailService';
import { getTodaysScripture } from '../constants';

const getApiKey = () => process.env.API_KEY || process.env.GEMINI_API_KEY || '';

export interface DailyReportData {
    tasks: Task[];
    tickets: HelpdeskTicket[];
    logs: SystemLogEntry[];
    scripture: { text: string; reference: string };
}

export const generateDailyReport = async (data: DailyReportData): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: getApiKey() });

    const prompt = `
        You are the Executive Virtual Assistant for AMPCG LLP. 
        Compile a "Daily Workday Report" based on the following data:
        
        Scripture of the Day: "${data.scripture.text}" (${data.scripture.reference})
        Open Tasks: ${data.tasks.length}
        Open Helpdesk Tickets: ${data.tickets.length}
        Recent System Events: ${data.logs.length}
        
        Details:
        Tasks: ${JSON.stringify(data.tasks.map(t => ({ title: t.title, priority: t.priority, due: t.dueDate })))}
        Tickets: ${JSON.stringify(data.tickets.map(t => ({ subject: t.subject, priority: t.priority, status: t.status })))}
        
        The report should be professional, encouraging, and highly informative. 
        Include:
        1. A warm greeting with the scripture.
        2. A summary of operational status.
        3. A breakdown of critical tasks and tickets.
        4. A "Marketing Tip of the Day" focused on client simplicity and service excellence.
        5. A professional joke to lighten the mood.
        
        Use Markdown formatting.
    `;

    const result = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ parts: [{ text: prompt }] }]
    });
    return result.text || '';
};

export const sendGoodMorningSms = async (phone: string, scripture: { text: string; reference: string }) => {
    console.log(`[SMS SIMULATION] Sending to ${phone}: Good Morning! Today's Scripture: "${scripture.text}" - ${scripture.reference}`);
    // In a real app, integrate Twilio or similar here.
    try {
        await fetch('/api/text/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                phone, 
                message: `Good Morning! Today's Scripture: "${scripture.text}" - ${scripture.reference}. Have a productive day with AMPCG LLP!` 
            })
        });
    } catch (e) {
        console.error("SMS dispatch failed:", e);
    }
};

export const handleClockInRoutine = async (state: AppState, currentUser: User, saveFile: (file: Omit<ManagedFile, 'id'>) => Promise<void>) => {
    if (!state.virtualAssistantEnabled) return;

    const scripture = getTodaysScripture();
    const phone = "(832) 304-0123";

    // 1. Send SMS
    await sendGoodMorningSms(phone, scripture);

    // 2. Compile Report
    const reportData: DailyReportData = {
        tasks: state.tasks.filter(t => t.userId === currentUser.id && t.status !== 'Completed'),
        tickets: state.helpdeskTickets.filter(t => t.status !== 'Resolved' && t.status !== 'Closed'),
        logs: state.systemLogs.slice(0, 10),
        scripture
    };

    const reportContent = await generateDailyReport(reportData);

    // 3. Email Report
    if (state.emailServiceEndpoint) {
        await emailService.sendEmail(state.emailServiceEndpoint, {
            to: 'helpdesk@myampcg.online',
            replyTo: 'helpdesk@myampcg.online',
            cc: 'helpdesk@myampcg.online',
            subject: `DAILY WORKDAY REPORT - ${new Date().toLocaleDateString()} - ${currentUser.name}`,
            body: reportContent,
            htmlBody: `<div style="font-family: sans-serif; line-height: 1.6;">${reportContent.replace(/\n/g, '<br>')}</div>`
        });
    }

    // 4. File the Report
    const reportFile: Omit<ManagedFile, 'id'> = {
        name: `Daily_Report_${new Date().toISOString().split('T')[0]}_${currentUser.name.replace(/\s/g, '_')}.md`,
        type: 'text/markdown',
        size: reportContent.length,
        content: `data:text/markdown;base64,${btoa(reportContent)}`,
        parentId: null, // Root for now, or find a "Reports" folder
        uploaderId: currentUser.id
    };
    
    await saveFile(reportFile);
};

export const generateMarketingPresentation = async (topic: string): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: getApiKey() });

    const prompt = `
        You are the Chief Marketing Officer for AMPCG LLP. 
        Create a "Marketing Presentation" for the following topic: ${topic}
        
        Focus on:
        - Client Simplicity: How we make compliance easy for them.
        - Service Excellence: Our core offerings (LIHTC, Audit, Consulting).
        - Free Trials & Promotional Offers: Encourage them to try our services.
        - Urgency: Why they need us NOW (regulatory changes, audit deadlines).
        
        The presentation should be interactive, engaging, and ready for delivery via chat or email.
        Use Markdown with clear sections.
    `;

    const result = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ parts: [{ text: prompt }] }]
    });
    return result.text || '';
};
