const fs = require('fs');
let code = fs.readFileSync('components/NewIntakeModal.tsx', 'utf8');

// replace import
code = code.replace(
    "import SignatureCanvas from 'react-signature-canvas';",
    "import SignaturePad from './SignaturePad';"
);

// replace ref type
code = code.replace(
    "const sigPad = useRef<SignatureCanvas>(null);",
    "const sigPad = useRef<{ clear: () => void, isEmpty: () => boolean, toDataURL: () => string | null }>(null);"
);

// replace getting dataurl
code = code.replace(
    "const signatureData = sigPad.current?.getTrimmedCanvas().toDataURL('image/png');",
    "const signatureData = sigPad.current?.toDataURL();"
);

// replace component usage
const oldSigCanvasUsage = `<SignatureCanvas 
                                    ref={sigPad}
                                    canvasProps={{ className: 'w-full h-40 cursor-crosshair' }}
                                    penColor="black"
                                    backgroundColor="rgba(255,255,255,1)"
                                />`;

const newSigPadUsage = `<div className="w-full h-40">
                                    <SignaturePad ref={sigPad} />
                                </div>`;

code = code.replace(oldSigCanvasUsage, newSigPadUsage);

fs.writeFileSync('components/NewIntakeModal.tsx', code);
