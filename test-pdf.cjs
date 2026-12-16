const { PDFDocument } = require('pdf-lib');
async function test() {
  try {
    const doc = await PDFDocument.load(new Uint8Array(0));
    console.log("loaded");
  } catch(e) {
    console.log("error", e.message);
  }
}
test();
