import React, { useState, useRef, useEffect } from 'react';
import { W9Data, User } from '../types';

interface W9FormProps {
  user: User;
  onClose: () => void;
  onSubmit?: (w9Data: W9Data) => void;
}

const FormInput: React.FC<{
  label: string; 
  name: string;
  value: string; 
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; 
  required?: boolean; 
  fullWidth?: boolean; 
  type?: string;
}> = ({ label, name, value, onChange, required = false, fullWidth=false, type='text' }) => (
    <div className={`border-b border-gray-400 py-1 ${fullWidth ? 'col-span-2' : ''}`}>
        <label htmlFor={name} className="text-xs text-gray-600 block">{label}</label>
        <input type={type} id={name} name={name} value={value} onChange={onChange} required={required} className="w-full bg-transparent outline-none text-sm font-semibold" />
    </div>
);

const W9Form: React.FC<W9FormProps> = ({ user, onClose, onSubmit }) => {
  const [formData, setFormData] = useState<Omit<W9Data, 'signature' | 'date'>>({
    name: user.name,
    businessName: '',
    taxClassification: 'Individual',
    llcTaxClass: '',
    exemptPayeeCode: '',
    address: '',
    cityStateZip: '',
    ssn: '',
    ein: '',
  });
  const [isSigned, setIsSigned] = useState(false);
  const signatureCanvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleTaxClassChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData(prev => ({ ...prev, taxClassification: e.target.value as W9Data['taxClassification']}));
  };
  
  const handleTaxIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const {name, value} = e.target;
      const formattedValue = value.replace(/\D/g, ''); // remove non-digits
      if (name === 'ssn') {
          setFormData(prev => ({...prev, ssn: formattedValue, ein: ''}));
      } else {
          setFormData(prev => ({...prev, ssn: '', ein: formattedValue}));
      }
  }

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
    
    const removeListeners = () => {
      canvas.removeEventListener('mousedown', startDrawing);
      canvas.removeEventListener('mousemove', draw);
      canvas.removeEventListener('mouseup', stopDrawing);
      canvas.removeEventListener('mouseleave', stopDrawing);
      canvas.removeEventListener('touchstart', startDrawing);
      canvas.removeEventListener('touchmove', draw);
      canvas.removeEventListener('touchend', stopDrawing);
    };
    
    return removeListeners;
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
      setError('Signature is required.');
      return;
    }
    if (!formData.ssn && !formData.ein) {
        setError('Either an SSN or an EIN must be provided.');
        return;
    }
    if (formData.taxClassification === 'LLC' && !formData.llcTaxClass.trim()){
        setError('Please specify the tax classification for the LLC (C, S, or P).');
        return;
    }
    const signature = signatureCanvasRef.current?.toDataURL() || '';
    const date = new Date().toLocaleDateString();
    if (typeof onSubmit === 'function') {
      onSubmit({ ...formData, signature, date });
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl border-t-8 border-green-600 max-h-[90vh] flex flex-col">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-800">Form W-9: Request for Taxpayer Identification Number</h1>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
        <div className="border border-black p-4 text-sm">
            <div className="grid grid-cols-2 gap-x-4">
                 <FormInput label="1. Name (as shown on your income tax return)" name="name" value={formData.name} onChange={handleChange} required fullWidth />
                 <FormInput label="2. Business name/disregarded entity name, if different from above" name="businessName" value={formData.businessName} onChange={handleChange} fullWidth />
                 
                 <div className="col-span-2 mt-4">
                    <p className="text-xs font-semibold mb-1">3. Check appropriate box for federal tax classification of the person whose name is entered on line 1. Check only one box.</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-1 text-xs">
                        {([ "Individual", "C Corp", "S Corp", "Partnership", "Trust/Estate", "LLC" ] as const).map(item => (
                             <div key={item} className="flex items-center">
                                <input type="radio" id={item} name="taxClassification" value={item} checked={formData.taxClassification === item} onChange={handleTaxClassChange} className="h-4 w-4"/>
                                <label htmlFor={item} className="ml-2">{item === 'Individual' ? 'Individual/sole proprietor or single-member LLC' : item}</label>
                             </div>
                        ))}
                    </div>
                    {formData.taxClassification === 'LLC' && <input type="text" name="llcTaxClass" value={formData.llcTaxClass} onChange={handleChange} placeholder="Enter LLC tax class (C, S, or P)" className="w-full p-2 border rounded mt-2 text-xs" required />}
                 </div>
                 
                 <div className="col-span-2 mt-4">
                    <p className="text-xs font-semibold mb-1">4. Exemptions (codes apply only to certain entities, not individuals)</p>
                     <div className="grid grid-cols-2 gap-x-4">
                        <FormInput label="Exempt payee code (if any)" name="exemptPayeeCode" value={formData.exemptPayeeCode} onChange={handleChange} />
                     </div>
                 </div>

                 <FormInput label="5. Address (number, street, and apt. or suite no.)" name="address" value={formData.address} onChange={handleChange} required fullWidth />
                 <FormInput label="6. City, state, and ZIP code" name="cityStateZip" value={formData.cityStateZip} onChange={handleChange} required fullWidth />
            </div>

            <div className="mt-4 pt-4 border-t-4 border-black">
                <h2 className="font-bold text-center">Part I: Taxpayer Identification Number (TIN)</h2>
                <p className="text-xs my-2">Enter your TIN in the appropriate box. The TIN provided must match the name given on line 1 to avoid backup withholding. For individuals, this is generally your social security number (SSN). ...</p>
                <div className="flex items-center justify-center gap-4 p-4 border-2 border-dashed rounded-lg">
                    <div className="w-1/2">
                        <label className="text-sm font-semibold">Social Security Number</label>
                        <input type="password" name="ssn" value={formData.ssn} onChange={handleTaxIdChange} placeholder="___-__-____" maxLength={9} className="w-full p-2 border rounded mt-1 font-mono tracking-widest" />
                    </div>
                    <div className="font-bold text-gray-500">OR</div>
                    <div className="w-1/2">
                         <label className="text-sm font-semibold">Employer Identification Number</label>
                        <input type="password" name="ein" value={formData.ein} onChange={handleTaxIdChange} placeholder="__-_______" maxLength={9} className="w-full p-2 border rounded mt-1 font-mono tracking-widest" />
                    </div>
                </div>
            </div>

             <div className="mt-4 pt-4 border-t-4 border-black">
                <h2 className="font-bold">Part II: Certification</h2>
                <p className="text-xs my-2 italic">
                    Under penalties of perjury, I certify that: <br/>
                    1. The number shown on this form is my correct taxpayer identification number (or I am waiting for a number to be issued to me); and <br/>
                    2. I am not subject to backup withholding because: (a) I am exempt from backup withholding, or (b) I have not been notified by the Internal Revenue Service (IRS) that I am subject to backup withholding as a result of a failure to report all interest or dividends, or (c) the IRS has notified me that I am no longer subject to backup withholding; and <br/>
                    3. I am a U.S. citizen or other U.S. person (defined in the instructions). <br/>
                    <strong>Certification instructions.</strong> You must cross out item 2 above if you have been notified by the IRS that you are currently subject to backup withholding because you have failed to report all interest and dividends on your tax return.
                </p>
                <div className="flex items-end gap-4 mt-2">
                    <div className="flex-grow">
                        <label className="text-sm font-semibold block mb-1">Sign Here - <span className="font-normal">Signature of U.S. person</span></label>
                        <div className="border rounded-lg p-1 bg-gray-50">
                            <canvas ref={signatureCanvasRef} width="500" height="100" className="w-full h-24 bg-gray-100 rounded-md touch-none"></canvas>
                        </div>
                         <button type="button" onClick={handleClear} className="text-xs text-blue-600 hover:underline mt-1">Clear Signature</button>
                    </div>
                    <div className="flex-shrink-0">
                         <label className="text-sm font-semibold block mb-1">Date</label>
                         <p className="border-b border-gray-400 p-2 font-semibold">{new Date().toLocaleDateString()}</p>
                    </div>
                </div>
            </div>
            
            {error && <p className="text-red-600 text-center text-sm font-semibold pt-2">{error}</p>}
        </div>

        <footer className="p-4 bg-gray-50 border-t flex-shrink-0">
          <button type="submit" className="w-full py-3 px-6 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 disabled:bg-green-300">
            Certify and Submit W-9
          </button>
        </footer>
      </form>
    </div>
  );
};

export default W9Form;
