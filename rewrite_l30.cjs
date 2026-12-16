const fs = require('fs');

const code = `import { PDFDocument, rgb } from 'pdf-lib';
import { l30Base64 } from './l30Base64';

export async function generateL30Pdf(
  clientName: string,
  signatureDataUrl: string
): Promise<string> {
  try {
    const pdfBytes = Uint8Array.from(atob(l30Base64), c => c.charCodeAt(0));
    const pdfDoc = await PDFDocument.load(pdfBytes);
    
    // The actual Texas L-30 PDF has form fields or we can just draw text
    const pages = pdfDoc.getPages();
    const page = pages[0];
    
    // Approximate position for Name on page 1 of L-30
    page.drawText(clientName, { x: 50, y: 640, size: 12, color: rgb(0, 0, 0) });
    
    // Date
    const currentDate = new Date().toLocaleDateString();
    page.drawText(currentDate, { x: 450, y: 120, size: 10, color: rgb(0, 0, 0) });
    
    if (signatureDataUrl) {
        try {
            const imgBytes = await fetch(signatureDataUrl).then(res => res.arrayBuffer());
            let image;
            if (signatureDataUrl.includes('image/png')) {
                image = await pdfDoc.embedPng(imgBytes);
            } else {
                image = await pdfDoc.embedJpg(imgBytes);
            }
            const { width, height } = image.scale(0.3);
            page.drawImage(image, { x: 50, y: 120, width, height });
        } catch(e) {
            console.error("Failed to embed signature", e);
        }
    }

    const savedBytes = await pdfDoc.save();
    const blob = new Blob([savedBytes], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
}
`;

fs.writeFileSync('services/l30PdfService.ts', code);
