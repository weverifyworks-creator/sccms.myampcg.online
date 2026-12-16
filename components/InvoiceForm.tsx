import React, { useState } from 'react';
import { useData } from '../context/DataContext';

interface InvoiceFormProps {
  onClose: () => void;
  onInvoiceCreated: (invoiceId: string) => void;
}

const InvoiceForm: React.FC<InvoiceFormProps> = ({ onClose, onInvoiceCreated }) => {
  const { createInvoiceAndSavePdf } = useData();
  const [formData, setFormData] = useState({
    client: '',
    email: '',
    description: '',
    subtotal: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.client || !formData.email || !formData.description || !formData.subtotal) {
        setStatus({ type: 'error', message: 'Please fill out all fields.' });
        return;
    }
    
    setIsSubmitting(true);
    setStatus({ type: 'info', message: 'Generating invoice and PDF...' });

    const result = await createInvoiceAndSavePdf({
      ...formData,
      subtotal: parseFloat(formData.subtotal) || 0,
      status: 'Pending', // Default status
      date: new Date().toISOString().split('T')[0], // Default date
    });

    if (result.success && result.newInvoice) {
      setStatus({ type: 'success', message: result.message });
      setTimeout(() => {
        onInvoiceCreated(result.newInvoice!.id);
      }, 2000);
    } else {
      setStatus({ type: 'error', message: result.message });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-2xl border-t-8 border-green-600 relative">
      <button onClick={onClose} disabled={isSubmitting} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Create New Invoice</h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="client" className="block text-sm font-medium text-gray-700">Client Name*</label>
            <input type="text" name="client" value={formData.client} onChange={handleChange} className="mt-1 w-full p-2 border rounded-md" required />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">Client Email*</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} className="mt-1 w-full p-2 border rounded-md" required />
          </div>
        </div>
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700">Description of Services*</label>
          <textarea name="description" value={formData.description} onChange={handleChange} rows={4} className="mt-1 w-full p-2 border rounded-md resize-none" required />
        </div>
        <div>
          <label htmlFor="subtotal" className="block text-sm font-medium text-gray-700">Subtotal Amount*</label>
          <div className="mt-1 relative rounded-md shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span className="text-gray-500 sm:text-sm">$</span>
            </div>
            <input type="number" step="0.01" name="subtotal" value={formData.subtotal} onChange={handleChange} className="w-full pl-7 p-2 border rounded-md" placeholder="0.00" required />
          </div>
        </div>

        {status.message && <p className={`text-sm text-center font-semibold ${status.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>{status.message}</p>}

        <button type="submit" disabled={isSubmitting} className="w-full py-3 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 disabled:bg-gray-400">
          {isSubmitting ? 'Processing...' : 'Create Invoice'}
        </button>
      </form>
    </div>
  );
};

export default InvoiceForm;