const { PDFDocument } = require('pdf-lib');
const fs = require('fs');

async function test() {
  try {
    const pdfBytes = fs.readFileSync('public/L-30.pdf');
    const pdfDoc = await PDFDocument.load(pdfBytes);
    
    const savedBytes = await pdfDoc.save();
    console.log("Success, size:", savedBytes.length);
  } catch(e) {
    console.error("Error:", e.message);
    if(e.stack) console.error(e.stack);
  }
}
test();
