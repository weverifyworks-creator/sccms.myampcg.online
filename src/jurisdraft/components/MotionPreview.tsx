
import React from 'react';
import { jsPDF } from 'jspdf';
import { DraftedMotion, CaseDetails } from '../types';
import { GroundingSources } from './GroundingSources';

interface Props {
  draft: DraftedMotion | null;
  isLoading: boolean;
  caseDetails?: CaseDetails;
}

export const MotionPreview: React.FC<Props> = ({ draft, isLoading, caseDetails }) => {
  const handleCopy = () => {
    if (draft) {
      navigator.clipboard.writeText(draft.content);
      alert('Content copied to clipboard');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    if (!draft) return;

    const doc = new jsPDF({
      orientation: 'p',
      unit: 'in',
      format: 'letter'
    });

    const marginX = 1;
    const marginY = 1;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const maxWidth = pageWidth - (marginX * 2);
    const bottomMargin = 1;

    let cursorY = marginY;

    // Helper to add a new page and reset cursor
    const addNewPage = () => {
      doc.addPage();
      cursorY = marginY;
      addPageNumber();
    };

    // Helper to add page numbers
    const addPageNumber = () => {
      const pageCount = (doc as any).internal.getNumberOfPages();
      doc.setFont('times', 'italic');
      doc.setFontSize(10);
      doc.text(`Page ${(pageCount as number).toString()}`, pageWidth / 2, pageHeight - 0.5, { align: 'center' });
    };

    // Initial page number
    addPageNumber();

    // Generate Legal Caption if available
    if (caseDetails) {
      const middleX = pageWidth / 2 - 0.2;
      const leftColX = marginX;
      const rightColX = middleX + 0.4;
      
      const formattedJurisdiction = caseDetails.jurisdiction.replace(/([A-Za-z]+)\s+(Texas|TX)/i, "$1, $2");

      doc.setFont('times', 'normal');
      doc.setFontSize(12);

      // Prepare Right Column Y-Tracker separately
      let rightCursorY = cursorY;

      // Render Defendant Name in upper right section of caption/motion titling
      doc.setFont('times', 'bold');
      doc.text("Defendant Name(s):", rightColX, rightCursorY);
      doc.setFont('times', 'normal');
      const rDefLines = doc.splitTextToSize(caseDetails.defendant, maxWidth - (rightColX - marginX));
      rDefLines.forEach((line: string) => {
        rightCursorY += 0.22;
        doc.text(line, rightColX, rightCursorY);
      });
      rightCursorY += 0.25;

      if (draft.designation === 'Appeal' || draft.designation === 'Amended Filing') {
        doc.setFont('times', 'bold');
        const designationText = draft.designation === 'Appeal' ? 'APPEAL TO' : 'AMENDED FILING';
        doc.text(designationText, rightColX, rightCursorY);
        rightCursorY += 0.25;
        doc.setFont('times', 'normal');
        rightCursorY += 0.1; // Additional spacing after appeal header
      }

      // Render Left Column (Parties) and Middle (Symbols) independently of Right Column to allow variable lengths
      doc.text(caseDetails.plaintiff + ",", leftColX, cursorY);
      doc.text("§", middleX, cursorY);
      
      doc.text(`Case No.: ${caseDetails.caseNumber}`, rightColX, rightCursorY);
      rightCursorY += 0.25;
      cursorY += 0.25;

      doc.text("Plaintiff,", leftColX + 0.5, cursorY);
      doc.text("§", middleX, cursorY);
      
      const courtLines = doc.splitTextToSize(caseDetails.courtName, maxWidth - (rightColX - marginX));
      courtLines.forEach((line: string) => {
        doc.text(line, rightColX, rightCursorY);
        rightCursorY += 0.25;
      });
      cursorY += 0.25;

      doc.text("v.", leftColX, cursorY);
      doc.text("§", middleX, cursorY);
      
      doc.text(formattedJurisdiction, rightColX, rightCursorY);
      rightCursorY += 0.25;
      cursorY += 0.25;
      
      doc.text("§", middleX, cursorY);
      doc.setFont('times', 'bold');
      
      const docTitle = draft.type.toUpperCase();
      const titleLines = doc.splitTextToSize(docTitle, maxWidth - (rightColX - marginX));
      doc.text(titleLines, rightColX, rightCursorY);
      doc.setFont('times', 'normal');
      rightCursorY += (titleLines.length * 0.25);
      cursorY += 0.25; // Just adding a normal step for left col

      doc.text("Defendant,", leftColX, cursorY);
      doc.text("§", middleX, cursorY);
      
      // Sync cursors back downward:
      cursorY = Math.max(cursorY, rightCursorY) + 0.5;

      doc.text("Defendant.", leftColX + 0.5, cursorY);
      doc.text("§", middleX, cursorY);
      
      // Additional visual spacing after caption before document starts
      cursorY += 0.5;
    }

    // Process content line by line to detect headers
    const rawLines = draft.content.split('\n');
    
    doc.setFont('times', 'normal');
    doc.setFontSize(12);

    rawLines.forEach((line) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) {
        cursorY += 0.2; // Paragraph spacing
        return;
      }

      // Detection logic for Bold Headers:
      // 1. Starts with Roman Numeral (I., II., etc)
      // 2. Starts with ARTICLE
      // 3. Is all caps and likely a title
      // 4. Specifically formatted with markdown **
      const isHeader = 
        /^[IVXLC]+\./i.test(trimmedLine) || 
        /^ARTICLE\s+[IVXLC\d]+/i.test(trimmedLine) || 
        (trimmedLine.length > 5 && trimmedLine === trimmedLine.toUpperCase() && !trimmedLine.includes('.')) ||
        (trimmedLine.startsWith('**') && trimmedLine.endsWith('**'));

      let cleanText = trimmedLine.replace(/\*\*/g, '');
      
      if (isHeader) {
        doc.setFont('times', 'bold');
      } else {
        doc.setFont('times', 'normal');
      }

      // Handle multi-line wrapping for the current style
      const linesToPrint = doc.splitTextToSize(cleanText, maxWidth);
      
      linesToPrint.forEach((textLine: string) => {
        // Check for page overflow
        if (cursorY + 0.25 > pageHeight - bottomMargin) {
          addNewPage();
        }
        
        // Alignment: Titles are often centered
        const isMainTitle = trimmedLine === trimmedLine.toUpperCase() && trimmedLine.length < 50;
        if (isMainTitle) {
          doc.text(textLine, pageWidth / 2, cursorY, { align: 'center' });
        } else {
          doc.text(textLine, marginX, cursorY);
        }
        
        cursorY += 0.28; // Standard line height
      });

      // Extra spacing after headers
      if (isHeader) {
        cursorY += 0.1;
      }
    });

    // Add Signature and Notary for JS PDF Export
    cursorY += 0.5;
    if (cursorY + 1.5 > pageHeight - bottomMargin) {
      addNewPage();
    }

    doc.setFont('times', 'bold');
    if (draft.type === 'Proposed Order') {
      doc.text("DONE AND ORDERED,", pageWidth - marginX - 2.5, cursorY);
      cursorY += 0.8;
      doc.line(pageWidth - marginX - 2.5, cursorY, pageWidth - marginX, cursorY);
      cursorY += 0.2;
      doc.text("[HONORABLE JUDGE]", pageWidth - marginX - 2.5, cursorY);
    } else if (draft.type === 'Affidavit') {
      doc.text("FURTHER AFFIANT SAYETH NOT.", pageWidth - marginX - 3, cursorY);
      cursorY += 0.8;
      doc.line(pageWidth - marginX - 3, cursorY, pageWidth - marginX, cursorY);
      cursorY += 0.2;
      doc.text("[AFFIANT NAME], Affiant", pageWidth - marginX - 3, cursorY);
      
      // Notary Block
      if (draft.notaryType && draft.notaryType !== 'None') {
        cursorY += 0.8;
        if (cursorY + 2 > pageHeight - bottomMargin) {
          addNewPage();
        }

        doc.setFont('times', 'normal');
        if (draft.notaryType === 'Acknowledgement') {
          doc.text("STATE OF ___________________ }", marginX, cursorY);
          cursorY += 0.25;
          doc.text("COUNTY OF _________________ }", marginX, cursorY);
          cursorY += 0.4;
          const notaryText = doc.splitTextToSize("The foregoing instrument was acknowledged before me this ____ day of _______________, 20___, by [AFFIANT NAME], who is personally known to me or who has produced ______________________ as identification.", maxWidth);
          doc.text(notaryText, marginX, cursorY);
          cursorY += (notaryText.length * 0.25) + 0.5;
        } else if (draft.notaryType === 'Jurat') {
          doc.text("STATE OF ___________________ }", marginX, cursorY);
          cursorY += 0.25;
          doc.text("COUNTY OF _________________ }", marginX, cursorY);
          cursorY += 0.4;
          const notaryText = doc.splitTextToSize("Sworn to (or affirmed) and subscribed before me this ____ day of _______________, 20___, by [AFFIANT NAME], who is personally known to me or who has produced ______________________ as identification.", maxWidth);
          doc.text(notaryText, marginX, cursorY);
          cursorY += (notaryText.length * 0.25) + 0.5;
        } else if (draft.notaryType === 'Self Certification') {
          doc.setFont('times', 'bold');
          doc.text("CERTIFICATION UNDER PENALTY OF PERJURY", marginX, cursorY);
          doc.setFont('times', 'normal');
          cursorY += 0.4;
          const notaryText = doc.splitTextToSize("I certify under penalty of perjury under the laws of the United States of America that the foregoing is true and correct. Executed on this ____ day of _______________, 20___.", maxWidth);
          doc.text(notaryText, marginX, cursorY);
          cursorY += (notaryText.length * 0.25) + 0.5;
        }

        if (draft.notaryType !== 'Self Certification') {
          if (cursorY + 1.5 > pageHeight - bottomMargin) {
            addNewPage();
          }
          // Notary Box Outline
          doc.rect(marginX, cursorY, 2.5, 1);
          doc.setFontSize(8);
          doc.text("Place Notary", marginX + 1.25, cursorY + 0.45, { align: 'center' });
          doc.text("Seal Here", marginX + 1.25, cursorY + 0.6, { align: 'center' });
          doc.setFontSize(12);

          doc.line(pageWidth - marginX - 2.5, cursorY + 0.8, pageWidth - marginX, cursorY + 0.8);
          doc.setFont('times', 'bold');
          doc.text("Notary Public", pageWidth - marginX - 2.5, cursorY + 1.0);
          doc.setFont('times', 'normal');
          doc.setFontSize(10);
          doc.text("My Commission Expires: _________", pageWidth - marginX - 2.5, cursorY + 1.15);
        }
      }
    } else {
      doc.text("Respectfully Submitted,", pageWidth - marginX - 2.5, cursorY);
    }

    const fileName = `${draft.type.toLowerCase().replace(/\s+/g, '_')}_${draft.id.substring(0, 5)}.pdf`;
    doc.save(fileName);
  };

  // Generate line numbers for the preview UI
  const lineNumbers = Array.from({ length: 80 }, (_, i) => i + 1);

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-white">
        <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mb-4" />
        <h3 className="text-xl font-bold text-slate-900 mb-2">Analyzing Jurisprudence</h3>
        <p className="text-slate-500 max-w-sm">
          Gemini 3 Pro is drafting your document in professional format, synthesizing arguments and formatting the layout.
        </p>
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-slate-50">
        <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center mb-6 text-slate-300">
          <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">Pleading Ready</h3>
        <p className="text-slate-500 max-w-sm">
          Fill in the details to generate a formal, court-ready or state-ready legal document.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-200 p-4 md:p-6 lg:p-10">
      {/* Control Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs font-bold text-slate-600 uppercase tracking-widest">Formal Document Draft</span>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={handleCopy}
            className="p-2.5 bg-white rounded-lg shadow-sm border border-slate-300 hover:bg-slate-50 text-slate-700 transition-all flex items-center gap-2 text-xs font-semibold"
          >
            <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
            </svg>
            Copy Text
          </button>
          <button 
            onClick={handlePrint}
            className="p-2.5 bg-white rounded-lg shadow-sm border border-slate-300 hover:bg-slate-50 text-slate-700 transition-all flex items-center gap-2 text-xs font-semibold"
          >
            <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Print
          </button>
          <button 
            onClick={handleDownloadPDF}
            className="p-2.5 bg-slate-900 rounded-lg shadow-sm text-white hover:bg-slate-800 transition-all flex items-center gap-2 text-xs font-semibold"
          >
            <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Download PDF
          </button>
        </div>
      </div>

      {/* The Pleading Paper Layout */}
      <div className="flex-1 overflow-y-auto custom-scrollbar flex justify-center pb-12">
        <div className="pleading-paper w-full max-w-[8.5in] relative" id="printable-area">
          {/* Line Numbers Column */}
          <div className="line-numbers no-print">
            {lineNumbers.map(num => (
              <div key={num} style={{ height: '28px' }}>{num}</div>
            ))}
          </div>

          {/* Legal Document Content */}
          <div className="serif-font text-[13pt] text-justify">
            {caseDetails && (
              <div className="mb-10 text-[12pt] leading-[1.8] text-left relative print:text-black">
                <div className="flex w-full items-stretch mt-4">
                  {/* Left Column - Parties */}
                  <div className="w-[45%] pr-4 border-r border-transparent relative">
                    <div>{caseDetails.plaintiff},</div>
                    <div className="ml-10 mt-2">Plaintiff,</div>
                    <div className="mt-4 mb-4">v.</div>
                    <div>Defendant,</div>
                    <div className="ml-10 mt-2">Defendant.</div>
                    {/* The section symbols in the middle */}
                    <div className="absolute right-[-6px] top-0 bottom-0 flex flex-col justify-between font-normal text-black text-[13pt]">
                      <span>§</span>
                      <span>§</span>
                      <span>§</span>
                      <span>§</span>
                      <span>§</span>
                      <span>§</span>
                      <span>§</span>
                    </div>
                  </div>
                  {/* Right Column - Case Details */}
                  <div className="w-[55%] pl-6 flex flex-col justify-center border-l-2 border-transparent">
                    <div className="mb-2 uppercase text-xs font-bold text-slate-500 tracking-wider">
                      Defendant: <span className="font-semibold text-slate-800 tracking-normal normal-case">{caseDetails.defendant}</span>
                    </div>
                    {(draft.designation === 'Appeal' || draft.designation === 'Amended Filing') && (
                      <div className="mb-3 leading-snug">
                        <div className="font-bold uppercase tracking-wider block">
                          {draft.designation === 'Appeal' ? 'APPEAL TO' : 'AMENDED FILING'}
                        </div>
                      </div>
                    )}
                    <div className="mb-2">Case No.: {caseDetails.caseNumber}</div>
                    <div className="mb-2 leading-snug">{caseDetails.courtName}</div>
                    <div className="mb-4">{caseDetails.jurisdiction.replace(/([A-Za-z]+)\s+(Texas|TX)/i, "$1, $2")}</div>
                    <div className="font-bold uppercase tracking-wide leading-relaxed">
                        {draft.type}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="whitespace-pre-wrap selection:bg-indigo-100">
              {draft.content.split('\n').map((line, idx) => {
                const isHeader = 
                  /^[IVXLC]+\./i.test(line.trim()) || 
                  /^ARTICLE\s+[IVXLC\d]+/i.test(line.trim()) || 
                  (line.trim().length > 5 && line.trim() === line.trim().toUpperCase() && !line.trim().includes('.'));
                
                return (
                  <div key={idx} className={isHeader ? 'font-bold mt-4 mb-2' : ''}>
                    {line}
                  </div>
                );
              })}
            </div>
            
            <div className="mt-20 pt-8 border-t border-slate-100 no-print">
              <div className="text-right">
                <p className="font-bold">
                  {draft.type === 'Proposed Order' ? 'DONE AND ORDERED,' : draft.type === 'Affidavit' ? 'FURTHER AFFIANT SAYETH NOT.' : 'Respectfully Submitted,'}
                </p>
                {draft.type === 'Proposed Order' || draft.type === 'Affidavit' ? (
                  <>
                    <div className="mt-12 w-64 border-b border-black ml-auto"></div>
                    <p className="mt-2 uppercase">
                      {draft.type === 'Proposed Order' ? '[HONORABLE JUDGE]' : '[AFFIANT NAME], Affiant'}
                    </p>
                  </>
                ) : null}
              </div>

              {draft.type === 'Affidavit' && draft.notaryType && draft.notaryType !== 'None' && (
                <div className="mt-16 text-left border-t-2 border-dashed border-gray-300 pt-8 relative">
                  {draft.notaryType === 'Acknowledgement' && (
                    <div className="mb-8">
                      <p className="font-bold mb-2">STATE OF ___________________ {'}'}</p>
                      <p className="font-bold mb-2">COUNTY OF _________________ {'}'}</p>
                      <p className="mt-4 indent-8">
                        The foregoing instrument was acknowledged before me this ____ day of _______________, 20___, 
                        by [AFFIANT NAME], who is personally known to me or who has produced ______________________ as identification.
                      </p>
                    </div>
                  )}
                  {draft.notaryType === 'Jurat' && (
                    <div className="mb-8">
                      <p className="font-bold mb-2">STATE OF ___________________ {'}'}</p>
                      <p className="font-bold mb-2">COUNTY OF _________________ {'}'}</p>
                      <p className="mt-4 indent-8">
                        Sworn to (or affirmed) and subscribed before me this ____ day of _______________, 20___, 
                        by [AFFIANT NAME], who is personally known to me or who has produced ______________________ as identification.
                      </p>
                    </div>
                  )}
                  {draft.notaryType === 'Self Certification' && (
                    <div className="mb-8">
                      <p className="font-bold mb-2">CERTIFICATION UNDER PENALTY OF PERJURY</p>
                      <p className="mt-4 indent-8">
                        I certify under penalty of perjury under the laws of the United States of America that the foregoing is true and correct. Executed on this ____ day of _______________, 20___.
                      </p>
                    </div>
                  )}
                  
                  {draft.notaryType !== 'Self Certification' && (
                    <div className="flex justify-between items-end mt-12">
                      <div className="w-[300px] h-[150px] border-2 border-slate-300 rounded-sm flex items-center justify-center bg-slate-50">
                        <span className="text-slate-400 font-bold uppercase tracking-widest text-sm text-center">Place Notary<br/>Seal Here</span>
                      </div>
                      <div className="w-[300px] text-center">
                        <div className="border-b border-black mb-2 w-full"></div>
                        <p className="font-bold">Notary Public</p>
                        <p className="text-sm mt-1">My Commission Expires: _________</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sources / Grounding */}
      {draft.sources && draft.sources.length > 0 && (
        <div className="mt-4 no-print max-w-[8.5in] mx-auto w-full">
          <GroundingSources sources={draft.sources} />
        </div>
      )}
    </div>
  );
};
