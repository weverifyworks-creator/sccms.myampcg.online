
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { CaseDetails, MotionRequest, BusinessFormationRequest } from "../types";

export const draftMotion = async (
  caseDetails: CaseDetails,
  request: MotionRequest
): Promise<{ text: string; sources?: any[] }> => {
  const isOrder = request.motionType === 'Proposed Order';
  const isAffidavit = request.motionType === 'Affidavit';
  const isWrit = request.motionType.toLowerCase().includes('writ');
  
  const promptText = `
    TASK: ${isOrder ? 'Draft a formal, court-ready proposed order for the Judge to review and sign.' : isAffidavit ? 'Draft a formal, court-ready affidavit.' : isWrit ? 'Draft a formal, court-ready legal writ.' : 'Draft a formal, court-ready legal motion.'}
    COURT: ${caseDetails.courtName}
    CASE NO: ${caseDetails.caseNumber}
    PARTIES: ${caseDetails.plaintiff}, Plaintiff, v. ${caseDetails.defendant}, Defendant.
    JURISDICTION: ${caseDetails.jurisdiction}
    DESIGNATION: ${request.designation} (e.g., Original Filing, Amended Filing, Appeal)
    TYPE: ${request.motionType}
    ${!isAffidavit ? `ARGUMENTS ${isOrder ? '(Basis for Order)' : isWrit ? '(Basis for Writ)' : ''}: ${request.legalBasis}` : ''}
    ${!isAffidavit ? `FACTS: ${request.facts}` : ''}
    ${!isAffidavit ? `RELIEF ${isOrder ? '(Ordered Relief)' : isWrit ? '(Nature of Writ Requested)' : ''}: ${request.requestedRelief}` : ''}
    ${isAffidavit ? `AFFIDAVIT RESPONSE / STATEMENTS: ${request.affidavitResponse}` : ''}
    ${isAffidavit ? `NOTARY TYPE: ${request.notaryType}` : ''}
    
    ${request.attachedDocuments && request.attachedDocuments.length > 0 ? `ATTACHED DOCUMENTS PROVIDED (${request.attachedDocuments.length}): Review and compare the information across all attached documents. Utilize them to understand context, synthesize factual similarities and differences, compile an improved combined document, address any prior deficiencies if this is an amendment or appeal, and properly reference them in the drafted ${request.motionType}.` : ''}

    MANDATORY FORMATTING:
    1. CAPTION: DO NOT generate the court caption, court name, or party names at the top. The system will handle the title block and spacing. Start directly with the opening statement (e.g., "COMES NOW...").
    2. TITLE: DO NOT generate the document title (e.g., "AMENDED MOTION"). The system adds the title automatically.
    3. SECTIONS: ${isOrder ? 'Order language (e.g., "IT IS HEREBY ORDERED...")' : isAffidavit ? 'Numbered paragraphs containing the sworn statements.' : isWrit ? 'Formal sections including Questions Presented, Statement of Case, and Reasons for Granting the Writ.' : 'Numbered headings (I-V).'}
    4. TONE: ${isOrder ? 'Neutral Judicial Tone.' : isAffidavit ? 'Sworn factual attestations, using first-person perspective.' : isWrit ? 'Highly persuasive, formal appellate or extraordinary relief tone.' : 'Senior Litigation Attorney.'}
    ${isOrder ? '5. SIGNATURE BLOCK: Include a line for the Judge\'s signature and date at the bottom ("DONE AND ORDERED", "HONORABLE JUDGE", etc).' : ''}
    ${isAffidavit ? '5. SIGNATURE BLOCK: Provide a simple Affiant signature line. The notarization block will be handled mathematically by the system UI, DO NOT hallucinate a full notary block in the text.' : ''}
  `;

  const contents: any[] = [{ text: promptText }];
  
  if (request.attachedDocuments && request.attachedDocuments.length > 0) {
    request.attachedDocuments.forEach(doc => {
      contents.push({
        inlineData: {
          data: doc.base64Data,
          mimeType: doc.mimeType
        }
      });
    });
  }

  return executeDraft(contents, request.includeResearch);
};

export const draftBusinessArticle = async (
  request: BusinessFormationRequest
): Promise<{ text: string; sources?: any[] }> => {
  const prompt = `
    TASK: Draft formal ${request.entityType} Articles of Organization/Incorporation.
    STATE: ${request.formationState}
    ENTITY NAME: ${request.companyName}
    REGISTERED AGENT: ${request.registeredAgent}
    PURPOSE: ${request.businessPurpose}
    MANAGEMENT: ${request.managementType}
    ${request.shareDetails ? `SHARES: ${request.shareDetails}` : ''}
    ${request.directors ? `DIRECTORS: ${request.directors}` : ''}
    
    MANDATORY FORMATTING:
    1. TITLE: ARTICLES OF ${request.entityType.toUpperCase()} FOR ${request.companyName.toUpperCase()}.
    2. ARTICLES: Use "ARTICLE I", "ARTICLE II", etc.
    3. CONTENT: Include standard statutory clauses for ${request.formationState} law regarding Indemnification, Dissolution, and Liability Limitation.
    4. SIGNATURE: Include a formal Incorporator/Organizer signature block at the end.
    5. TONE: Specialized Corporate Counsel.
  `;

  return executeDraft(prompt, request.includeResearch);
};

const executeDraft = async (promptOrContents: string | any[], includeResearch: boolean): Promise<{ text: string; sources?: any[] }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const config: any = {
    systemInstruction: "You are a specialized legal expert in both Litigation and Corporate Law. You produce high-fidelity documents that are ready for court filing or Secretary of State submission. Use professional legal terminology and standard statutory citations.",
  };

  if (includeResearch) {
    config.tools = [{ googleSearch: {} }];
  }

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: promptOrContents,
      config: config
    });

    return {
      text: response.text || "Drafting failed.",
      sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
    };
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Drafting engine failed.");
  }
};
