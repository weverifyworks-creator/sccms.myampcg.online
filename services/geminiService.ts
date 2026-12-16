
import { GoogleGenAI, Chat, GenerateContentResponse, Type } from "@google/genai";
import { LihtcProperty, LihtcDocument, LihtcTicFormData } from '../types';

// Lazily initialize the AI instance to avoid crashing the app on startup
// if the API key is not immediately available.
let ai: GoogleGenAI | null = null;

function getAiInstance(): GoogleGenAI {
  if (!ai) {
    const key = process.env.GEMINI_API_KEY || process.env.API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is not set. The application cannot connect to the AI service.");
    }
    ai = new GoogleGenAI({ apiKey: key });
  }
  return ai;
}

export function startChatSession(): Chat {
  const aiInstance = getAiInstance();
  const chat: Chat = aiInstance.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: 'You are a helpful and professional assistant for an agent at AMPCG LLP. Your responses should be concise, informative, and maintain a professional tone.',
    },
  });
  return chat;
}

export async function generateReportFromData(prompt: string, invoices: object[], logs: object[]): Promise<string> {
  const aiInstance = getAiInstance();
  const dataString = `Invoices:\n${JSON.stringify(invoices, null, 2)}\n\nWork Logs:\n${JSON.stringify(logs, null, 2)}`;

  const fullPrompt = `You are a helpful and professional assistant for an agent at AMPCG LLP. Your primary function is to generate reports based on provided data. Based on the following data and the user's request, generate a concise report. The response should be formatted nicely using markdown.

Data:
---
${dataString}
---

User Request:
---
${prompt}
---
`;

  try {
    const response: GenerateContentResponse = await aiInstance.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error generating report:", error);
    throw new Error("Sorry, I encountered an error while generating the report. Please try again.");
  }
}

export async function draftEmailWithAi(prompt: string, agentName: string): Promise<{ subject: string; body: string; }> {
  const aiInstance = getAiInstance();
  
  const fullPrompt = `Based on the following request, draft a professional email. The agent's name is ${agentName}.

Request: "${prompt}"

Return the response as a valid JSON object with two keys: "subject" (a string for the email subject line) and "body" (a string for the email body). The body should be plain text and professional in tone. Do not include the agent's signature, as it will be added automatically.`;

  try {
    const response: GenerateContentResponse = await aiInstance.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING, description: "The email subject line." },
            body: { type: Type.STRING, description: "The body content of the email." }
          },
          propertyOrdering: ["subject", "body"],
          required: ["subject", "body"]
        }
      }
    });

    const jsonString = response.text;
    const emailData = JSON.parse(jsonString);
    return emailData;

  } catch (error) {
    console.error("Error drafting email with AI:", error);
    throw new Error("Sorry, I encountered an error while drafting the email. Please try again.");
  }
}

export async function generateLihtcReport(property: LihtcProperty, documents: (LihtcDocument & { fileName: string })[]): Promise<string> {
  const aiInstance = getAiInstance();
  const dataString = `Property: ${JSON.stringify(property, null, 2)}\n\nCompliance Documents:\n${JSON.stringify(documents, null, 2)}`;
  
  const fullPrompt = `You are an AI assistant specializing in Low-Income Housing Tax Credit (LIHTC) compliance. Based on the provided property and document list, generate a concise annual compliance summary report. 

  The report should include:
  1. A summary of documents filed for the year.
  2. An assessment of the compliance status based on the documents (e.g., mention if key documents like certifications are present and approved).
  3. Highlight any documents that are pending review or have been rejected.
  4. Format the output clearly using markdown.
  
  Data:
  ---
  ${dataString}
  ---
  `;

  try {
    const response: GenerateContentResponse = await aiInstance.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error generating LIHTC report:", error);
    throw new Error("Sorry, I encountered an error while generating the LIHTC report.");
  }
}

export async function generateSummaryFromSheetData(sheetData: string): Promise<string> {
  const aiInstance = getAiInstance();
  
  const fullPrompt = `You are a helpful and professional assistant for an agent at AMPCG LLP. Your primary function is to generate summary reports from spreadsheet data. Based on the following data (likely in CSV format), generate a concise and insightful summary. Identify key trends, totals, and important takeaways. Format the response nicely using markdown.

Spreadsheet Data:
---
${sheetData}
---

Summary:
---
`;

  try {
    const response: GenerateContentResponse = await aiInstance.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error generating summary from sheet data:", error);
    throw new Error("Sorry, I encountered an error while generating the summary. The AI model may be temporarily unavailable.");
  }
}

// --- SubsidySync AI Functions ---

export async function validateTicCompliance(ticData: LihtcTicFormData): Promise<{ compliant: boolean; analysis: string; recommendations: string[] }> {
  try {
    const res = await fetch('/api/compliance/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticData })
    });
    if (!res.ok) {
      throw new Error(`Server returned status ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.error("Error validating TIC client-side fetch:", error);
    return {
      compliant: true,
      analysis: "AI validation offline. Proceeding with manual check assumptions.",
      recommendations: ["Perform manual calculation verification."]
    };
  }
}

export async function generateWelcomePacketContent(ticData: LihtcTicFormData): Promise<{ welcomeLetter: string; landlordLetter: string; leaseAddendumSummary: string }> {
  const tenantName = ticData.householdMembers.find(m => m.relationship === 'HEAD')?.lastName || 'Participant';
  try {
    const res = await fetch('/api/compliance/welcome-packet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticData })
    });
    if (!res.ok) {
      throw new Error(`Server returned status ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.error("Error generating welcome packet client-side fetch:", error);
    return {
      welcomeLetter: `Dear Mr./Ms. ${tenantName}:


**HUD PROGRAM COMPLIANCE & MISSION**
This program operates under the specific compliance requirements working in partnership with the U.S. Department of Housing and Urban Development (HUD). Our mission is to empower individuals to achieve self-sufficiency and growth, providing targeted housing stabilization and financial accountability.

**KEY DETAILS OF IMPORTANCE**
- **Initial Enrollment & Move-In Assistance**: Covers the Full Security Deposit and 1st Month's Rent upfront to remove immediate barriers to housing.
- **Lease Terms & Award Duration**: Structured around a mandatory 12-month lease. You are eligible for a 6-Month Self-Sufficiency Award. The remaining 6 months are your sole financial responsibility.
- **As-Needed Monthly Recertification**: Disbursal is not automatic. You must formally request and recertify month-by-month, showing active financial need and milestone progress.
- **Compliance & Penalty**: You must fulfill the 12-month lease. Non-compliance results in program termination and a three (3) year bar from re-entry or assistance.

**HOUSING QUALITY STANDARDS (HQS)**
- **Please note**: For programs such as this, HUD expects Housing Quality Standards (HQS) to be considered. In SOME instances, a Housing Quality Standards (HQS) Inspection may be required.

**SUPPORT & INQUIRIES**
If any party (Tenant, Owner, or Agency) has questions or requires support, please direct all inquiries to the digital Helpdesk via the website located at www.myampcaps.com for rapid resolution.

**SIGNATURES**
Tenant Signature: ___________________________ Date: ____________
Program Director: ___________________________ Date: ____________`,

      landlordLetter: `Dear Property Representative:


**PROGRAM PARTICIPATION NOTICE**
This confirms that the household of ${tenantName} has been approved for our Self-Sufficiency Building Programs, operating under requirements in partnership with the U.S. Department of Housing and Urban Development (HUD).

**FINANCIAL ASSISTANCE COVERAGE**
- **Initial Move-In Assistance**: The program will pay the Full Security Deposit and the 1st Month's Rent upfront.
- **Lease & Assistance Structure**: Structured around a mandatory 12-month lease. The tenant is eligible for a maximum of 6 months of assistance. The remaining balance of the lease term is the tenant's sole responsibility.
- **Disbursal Requirements**: The tenant must complete an "as-needed" monthly recertification for each rental subsidy disbursal.

**HOUSING QUALITY STANDARDS (HQS)**
- **Please note**: For programs such as this, HUD expects Housing Quality Standards (HQS) to be considered. In SOME instances, a Housing Quality Standards (HQS) Inspection may be required.

**REQUIRED ONBOARDING DOCUMENTATION**
The owner or owners representative is requested to provide the following documentation immediately:
1. A copy of an unsigned lease agreement displaying the terms.
2. A completed W-9 form — required by most PHAs to process your subsidy payments.
3. Proof of ownership or management authority — documentation that you have the legal right to lease the property.

**BILLING & SUPPORT INQUIRIES**
For billing, verification, questions, or compliance inquiries, please contact helpdesk@myampcg.online or utilize the digital Helpdesk via the website located at www.myampcaps.com.

**SIGNATURES**
Landlord Representative: _______________________ Date: ____________
Program Director: ___________________________ Date: ____________`,

      leaseAddendumSummary: `**PROGRAM SUMMARY & POLICY DETAILS (HUD IMPLEMENTED)**

Program Mission Statement:
"To empower individuals to achieve self-sufficiency and growth, by providing targeted housing stabilization, financial accountability, and creating clear, obtainable pathways to sustainable self-sufficiency through creating obtainable goals and incentives geared to build for success!"

1. **Initial Enrollment & Move-In Assistance**
Operated under HUD guidelines. The program covers Full Security Deposit and 1st Month's Rent to remove immediate barriers.

2. **Lease Terms & Financial Structure**
Mandatory 12-month lease. Up to 6 months of assistance (Self-Sufficiency Award). Balance of the lease term is the tenant's responsibility.

3. **"As-Needed" Monthly Recertification Process**
Month-by-month request and validation of financial need and progress towards milestones.

4. **Compliance & Program Ineligibility Policy**
Failure to fulfill the lease or comply with milestones leads to program termination and a 3-year bar on re-entry.

5. **Housing Quality Standards (HQS)**
- **Please note**: For programs such as this, HUD expects Housing Quality Standards (HQS) to be considered. In SOME instances, a Housing Quality Standards (HQS) Inspection may be required.

6. **Required Owner Onboarding Documentation**
The owner or owners representative must provide:
- A copy of an unsigned lease agreement displaying the terms.
- W-9 form — required by most PHAs to process your subsidy payments.
- Proof of ownership or management authority.

7. **Inquiries & Support**
All questions from Tenant, Owner, or Agency must be submitted to the Helpdesk via the website located at www.myampcaps.com.`
    };
  }
}
