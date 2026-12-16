
import React, { useState, useEffect, useRef } from 'react';
import { Invoice, Stamp as StampType, User } from '../types';
import Stamp from './Stamp';
import { exportElementToPdf, getJsPDFClass, getHtml2Canvas } from '../services/pdfService';

interface PrintableInvoiceProps {
  invoice: Invoice;
  onBack: () => void;
  onUpdateInvoice: (invoice: Invoice) => void;
  currentUser: User;
  onBackText?: string;
  activeStamp: StampType['type'] | null;
  setActiveStamp: (type: StampType['type'] | null) => void;
  onComposeWithAttachment: (blob: Blob, filename: string, subject: string, body: string, to: string) => void;
}

const PrintableInvoice: React.FC<PrintableInvoiceProps> = ({ invoice, onBack, onUpdateInvoice, currentUser, onBackText, activeStamp, setActiveStamp, onComposeWithAttachment }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const printableAreaRef = useRef<HTMLDivElement>(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editedInvoice, setEditedInvoice] = useState<Invoice>(invoice);

  useEffect(() => {
    setEditedInvoice(invoice);
  }, [invoice]);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEditedInvoice(prev => {
        if (name === 'subtotal') {
            const subtotal = parseFloat(value) || 0;
            const tax = subtotal * 0.0625;
            const total = subtotal + tax;
            return { ...prev, subtotal, tax, total };
        }
        return { ...prev, [name]: value };
    });
  };

  const handleSave = () => {
      onUpdateInvoice(editedInvoice);
      setIsEditing(false);
  };

  const handleCancel = () => {
      setEditedInvoice(invoice);
      setIsEditing(false);
  };

  const handleStampPlacement = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activeStamp || !printableAreaRef.current) return;
    if ((e.target as HTMLElement).closest('.stamp-wrapper, button, a, input, textarea')) return;

    const rect = printableAreaRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    const newStamp: StampType = {
        id: `stamp-${Date.now()}`,
        type: activeStamp,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        x,
        y,
    };

    setEditedInvoice(prev => ({
        ...prev,
        stamps: [...(prev.stamps || []), newStamp]
    }));
    setActiveStamp(null);
  };

  const generatePdfBlob = async (): Promise<Blob | null> => {
    const JsPDF = getJsPDFClass();
    const html2canvas = getHtml2Canvas();
    const input = printableAreaRef.current;
    if (!input || !JsPDF || !html2canvas) return null;

    try {
        const canvas = await html2canvas(input, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new JsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width, canvas.height] });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        return pdf.output('blob');
    } catch (error) {
        console.error("Error generating PDF blob:", error);
        return null;
    }
  };

  const handleExecutePrint = async () => {
    setIsGenerating(true);
    try {
      const exported = await exportElementToPdf(printableAreaRef.current, `invoice-${invoice.id}.pdf`);
      if (!exported) {
        window.print();
      }
    } catch (e) {
      try { window.print(); } catch (err) { console.error("Print fail", err); }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGeneratePdf = async () => {
    setIsGenerating(true);
    await exportElementToPdf(printableAreaRef.current, `invoice-${invoice.id}`);
    setIsGenerating(false);
  };

  const handleEmailInvoice = async () => {
    setIsGenerating(true);
    const pdfBlob = await generatePdfBlob();
    if (pdfBlob) {
        const subject = `Invoice #${editedInvoice.id} from AMPCG`;
        const body = `Dear ${editedInvoice.client},\n\nPlease find attached your invoice #${editedInvoice.id} for $${editedInvoice.total.toFixed(2)}.\n\nIf you have any questions, please feel free to reach out.\n\nBest regards,`;
        onComposeWithAttachment(
            pdfBlob,
            `invoice-${editedInvoice.id}.pdf`,
            subject,
            body,
            editedInvoice.email
        );
    }
    setIsGenerating(false);
  };

  return (
    <>
        <div 
          ref={printableAreaRef}
          onClick={handleStampPlacement}
          className={`printable-area p-6 sm:p-8 lg:p-12 bg-white text-black relative ${activeStamp ? 'cursor-crosshair' : ''}`}
        >
          <div className="absolute inset-0 z-10 pointer-events-none">
            {editedInvoice.stamps?.map(stamp => (
                <div key={stamp.id} className="absolute stamp-wrapper" style={{ left: `${stamp.x}%`, top: `${stamp.y}%`}}>
                    <div style={{ transform: 'translate(-50%, -50%)' }}>
                        <Stamp type={stamp.type} date={stamp.date} />
                    </div>
                </div>
            ))}
          </div>

          <header className="flex justify-between items-start mb-8">
              <div className="flex items-center gap-4">
                  <img 
                    src="/ampcgfoundationlogo.png" 
                    alt="AMPCG Logo" 
                    className="h-14 w-auto object-contain rounded" 
                    onError={(e) => { e.currentTarget.src = '/header_logo.png'; }} 
                  />
                  <div>
                      <h1 className="text-3xl font-extrabold text-black">AMPCG LLP</h1>
                      <p className="text-black text-xs font-medium">www.MyAMPCaps.com • www.ampcgfoundation.org</p>
                  </div>
              </div>
              <div className="text-right">
                  <h2 className="text-3xl font-bold text-black">INVOICE</h2>
                  <p className="text-black"><strong>Invoice #:</strong> {editedInvoice.id}</p>
                  <p className="text-black"><strong>Date:</strong> {editedInvoice.date}</p>
              </div>
          </header>

          <div className="mb-8">
              <h3 className="text-lg font-bold text-black mb-2">Bill To:</h3>
              {isEditing ? (
                  <>
                    <input name="client" value={editedInvoice.client} onChange={handleInputChange} className="w-full p-1 border rounded" />
                    <input name="email" value={editedInvoice.email} onChange={handleInputChange} className="w-full p-1 border rounded mt-1" />
                  </>
              ) : (
                  <>
                    <p className="font-semibold text-black">{editedInvoice.client}</p>
                    <p className="text-black">{editedInvoice.email}</p>
                  </>
              )}
          </div>

          <table className="w-full mb-8 border-collapse">
              <thead className="bg-gray-100">
                  <tr>
                      <th className="text-left p-3 font-bold text-black">Description</th>
                      <th className="text-right p-3 font-bold text-black">Amount</th>
                  </tr>
              </thead>
              <tbody>
                  <tr className="border-b">
                      <td className="p-3 align-top">
                        {isEditing ? (
                          <textarea name="description" value={editedInvoice.description} onChange={handleInputChange} className="w-full p-1 border rounded" rows={4} />
                        ) : (
                          <p className="whitespace-pre-wrap">{editedInvoice.description}</p>
                        )}
                      </td>
                      <td className="p-3 text-right align-top">
                        {isEditing ? (
                          <input name="subtotal" type="number" step="0.01" value={editedInvoice.subtotal} onChange={handleInputChange} className="w-full p-1 border rounded text-right" />
                        ) : (
                          `$${editedInvoice.subtotal.toFixed(2)}`
                        )}
                      </td>
                  </tr>
              </tbody>
          </table>

          <div className="flex justify-end">
              <div className="w-full max-w-xs text-right">
                  <div className="flex justify-between py-1">
                      <span className="text-black">Subtotal:</span>
                      <span className="font-semibold">${editedInvoice.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between py-1">
                      <span className="text-black">Tax (6.25%):</span>
                      <span className="font-semibold">${editedInvoice.tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between py-2 mt-2 border-t-2 font-bold text-xl">
                      <span>Total:</span>
                      <span>${editedInvoice.total.toFixed(2)}</span>
                  </div>
              </div>
          </div>
           <footer className="mt-12 pt-6 border-t text-center text-black text-sm">
                <p>Thank you for your business!</p>
                <p>Payment is due within 30 days of the invoice date.</p>
                <div className="mt-4">
                    <h4 className="font-bold text-black">To Submit Payment:</h4>
                    <a href="https://payment.ampcgllp.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                        payment.ampcgllp.com
                    </a>
                </div>
            </footer>
        </div>
        <div className="print-hide p-6 bg-gray-50 border-t flex justify-between items-center">
            <div>
              {isEditing ? (
                <div className="flex gap-2">
                  <button onClick={handleSave} className="py-2 px-6 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700">Save</button>
                  <button onClick={handleCancel} className="py-2 px-6 bg-gray-200 text-black font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
                </div>
              ) : (
                <button onClick={() => setIsEditing(true)} className="py-2 px-6 bg-yellow-500 text-black font-semibold rounded-lg hover:bg-yellow-600">Edit Invoice</button>
              )}
            </div>
            <div className="flex gap-2 flex-wrap">
                <button onClick={handleExecutePrint} className="py-2 px-4 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 shadow">
                  🖨️ Execute Print / Save PDF
                </button>
                <button onClick={onBack} className="py-2 px-4 bg-gray-200 text-black font-semibold rounded-lg hover:bg-gray-300">{onBackText || 'Back to Report'}</button>
                <button onClick={handleEmailInvoice} disabled={isGenerating} className="py-2 px-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300">Email</button>
                <button onClick={handleGeneratePdf} disabled={isGenerating} className="py-2 px-4 bg-gray-700 text-white font-semibold rounded-lg hover:bg-gray-800 disabled:bg-gray-400">
                  {isGenerating ? 'Generating...' : '📥 Save PDF File'}
                </button>
            </div>
        </div>
    </>
  );
};

export default PrintableInvoice;
