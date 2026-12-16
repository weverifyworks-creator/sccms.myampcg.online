import React, { useState, useRef, useEffect } from 'react';

interface PolicyAgreementFormProps {
  onClose: () => void;
  onSubmit?: (data: { policyName: string; clientName: string; clientEmail: string; signature: string; }) => void;
}

const POLICIES = {
    'privacy': {
        title: 'Privacy Policy Agreement',
        text: `This Privacy Policy describes Our policies and procedures on the collection, use and disclosure of Your information when You use the Service and tells You about Your privacy rights and how the law protects You. We use Your Personal data to provide and improve the Service. By using the Service, You agree to the collection and use of information in accordance with this Privacy Policy.`
    },
    'terms': {
        title: 'Terms of Service Agreement',
        text: `By using our service, you are agreeing to these terms. Please read them carefully. Our Services are very diverse, so sometimes additional terms or product requirements (including age requirements) may apply. Additional terms will be available with the relevant Services, and those additional terms become part of your agreement with us if you use those Services.`
    },
    'nda': {
        title: 'Non-Disclosure Agreement',
        text: `This Non-Disclosure Agreement (the "Agreement") is entered into by and between the undersigned ("Receiving Party") and AMPCG LLP ("Disclosing Party") for the purpose of preventing the unauthorized disclosure of Confidential Information as defined below. The parties agree to enter into a confidential relationship with respect to the disclosure of certain proprietary and confidential information ("Confidential Information").`
    }
};

const PolicyAgreementForm: React.FC<PolicyAgreementFormProps> = ({ onClose, onSubmit }) => {
    const [clientName, setClientName] = useState('');
    const [clientEmail, setClientEmail] = useState('');
    const [selectedPolicy, setSelectedPolicy] = useState<keyof typeof POLICIES>('privacy');
    const [isSigned, setIsSigned] = useState(false);
    const signatureCanvasRef = useRef<HTMLCanvasElement>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        const canvas = signatureCanvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        let drawing = false;

        const getPos = (e: MouseEvent | TouchEvent) => {
            const rect = canvas.getBoundingClientRect();
            const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
            const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
            return { x: clientX - rect.left, y: clientY - rect.top };
        }

        const startDrawing = (e: MouseEvent | TouchEvent) => {
            drawing = true;
            const { x, y } = getPos(e);
            ctx.beginPath();
            ctx.moveTo(x, y);
        };

        const draw = (e: MouseEvent | TouchEvent) => {
            if (!drawing) return;
            e.preventDefault();
            setIsSigned(true);
            const { x, y } = getPos(e);
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#000';
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x, y);
        };

        const stopDrawing = () => drawing = false;

        canvas.addEventListener('mousedown', startDrawing);
        canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('mouseup', stopDrawing);
        canvas.addEventListener('mouseleave', stopDrawing);
        canvas.addEventListener('touchstart', startDrawing, { passive: false });
        canvas.addEventListener('touchmove', draw, { passive: false });
        canvas.addEventListener('touchend', stopDrawing);
        
        return () => {
            canvas.removeEventListener('mousedown', startDrawing);
            canvas.removeEventListener('mousemove', draw);
            canvas.removeEventListener('mouseup', stopDrawing);
            canvas.removeEventListener('mouseleave', stopDrawing);
            canvas.removeEventListener('touchstart', startDrawing);
            canvas.removeEventListener('touchmove', draw);
            canvas.removeEventListener('touchend', stopDrawing);
        };
    }, []);
    
    const handleClear = () => {
        const canvas = signatureCanvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          ctx?.clearRect(0, 0, canvas.width, canvas.height);
          setIsSigned(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!isSigned) {
            setError('A signature is required to accept the agreement.');
            return;
        }
        const signature = signatureCanvasRef.current?.toDataURL() || '';
        if (typeof onSubmit === 'function') {
            onSubmit({
                policyName: POLICIES[selectedPolicy].title,
                clientName,
                clientEmail,
                signature
            });
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl border-t-8 border-gray-700 max-h-[90vh] flex flex-col">
            <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
                <h1 className="text-2xl font-bold text-gray-800">Policy Agreement & Acceptance</h1>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            </header>
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
                <div>
                    <label htmlFor="clientName" className="block text-sm font-medium text-gray-700">Client Name*</label>
                    <input type="text" id="clientName" value={clientName} onChange={e => setClientName(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required />
                </div>
                 <div>
                    <label htmlFor="clientEmail" className="block text-sm font-medium text-gray-700">Client Email*</label>
                    <input type="email" id="clientEmail" value={clientEmail} onChange={e => setClientEmail(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" required />
                </div>
                <div>
                    <label htmlFor="policy" className="block text-sm font-medium text-gray-700">Select Policy Agreement*</label>
                    <select id="policy" value={selectedPolicy} onChange={e => setSelectedPolicy(e.target.value as keyof typeof POLICIES)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm bg-white">
                        {Object.entries(POLICIES).map(([key, { title }]) => (
                            <option key={key} value={key}>{title}</option>
                        ))}
                    </select>
                </div>
                <div className="p-4 border rounded-lg bg-gray-50 max-h-40 overflow-y-auto">
                    <h3 className="font-semibold text-lg mb-2">{POLICIES[selectedPolicy].title}</h3>
                    <p className="text-sm text-gray-600">{POLICIES[selectedPolicy].text}</p>
                </div>
                <div>
                    <label className="text-sm font-medium text-gray-700 block mb-1">Signature*</label>
                    <div className="border rounded-lg p-1 bg-gray-50">
                        <canvas ref={signatureCanvasRef} width="500" height="150" className="w-full h-36 bg-gray-100 rounded-md touch-none"></canvas>
                    </div>
                    <button type="button" onClick={handleClear} className="text-xs text-blue-600 hover:underline mt-1">Clear Signature</button>
                </div>
                {error && <p className="text-red-600 text-center text-sm font-semibold">{error}</p>}
                 <p className="text-xs text-gray-500 text-center">By signing, you acknowledge that you have read, understood, and agree to be bound by the terms of the selected policy agreement.</p>
            </form>
             <footer className="p-4 bg-gray-50 border-t flex justify-end gap-4 flex-shrink-0">
                <button type="button" onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
                <button type="submit" onClick={handleSubmit} className="py-2 px-6 bg-gray-800 text-white font-bold rounded-lg hover:bg-black">
                    Accept & Submit Agreement
                </button>
            </footer>
        </div>
    );
};

export default PolicyAgreementForm;
