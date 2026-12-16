
import React, { useState } from 'react';
// FIX: Import User type to correctly type component props.
import { Invoice, Stamp as StampType, User } from '../types';
import PrintableInvoice from './PrintableInvoice';

interface OpenInvoicesReportProps {
  onClose: () => void;
  invoices: Invoice[];
  onUpdateInvoice: (invoice: Invoice) => void;
  // FIX: Add currentUser prop to pass down to the PrintableInvoice component.
  currentUser: User;
  activeStamp: StampType['type'] | null;
  setActiveStamp: (type: StampType['type'] | null) => void;
  initialInvoice?: Invoice | null;
  onComposeWithAttachment: (blob: Blob, filename: string, subject: string, body: string, to: string) => void;
}

const OpenInvoicesReport: React.FC<OpenInvoicesReportProps> = ({ onClose, invoices, onUpdateInvoice, currentUser, activeStamp, setActiveStamp, initialInvoice, onComposeWithAttachment }) => {
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(initialInvoice || null);
  const openInvoices = invoices.filter(invoice => invoice.status !== 'Paid');

  if (selectedInvoice) {
    return (
      <div id="printable-invoice-wrapper" className="bg-white rounded-xl shadow-2xl max-w-4xl w-full border-t-8 border-indigo-600 overflow-y-auto max-h-[90vh]">
        <PrintableInvoice invoice={selectedInvoice} onBack={() => setSelectedInvoice(null)} onUpdateInvoice={onUpdateInvoice} currentUser={currentUser} activeStamp={activeStamp} setActiveStamp={setActiveStamp} onComposeWithAttachment={onComposeWithAttachment} />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 lg:p-12 max-w-4xl w-full border-t-8 border-indigo-600 overflow-y-auto max-h-[90vh] relative">
      <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      <header className="text-center mb-6">
        <h1 className="text-3xl md:text-4xl font-extrabold text-black">All Open Invoices Report</h1>
        <p className="text-black mt-2">Displaying all pending and overdue invoices. Select an invoice to view and print.</p>
      </header>
      <div className="space-y-6 w-full">
        {openInvoices.length > 0 ? (
          openInvoices.map((invoice) => (
             <button key={invoice.id} onClick={() => setSelectedInvoice(invoice)} className="w-full text-left p-4 bg-gray-50 border border-gray-200 rounded-lg shadow-sm flex justify-between items-center hover:bg-blue-50 hover:border-blue-300 transition-all">
              <div>
                <h3 className="text-lg font-bold text-black">Client: {invoice.client}</h3>
                <p className="text-sm text-black"><strong>Invoice ID:</strong> {invoice.id}</p>
                <p className="text-sm text-black"><strong>Date:</strong> {invoice.date}</p>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold text-red-600">${invoice.total.toFixed(2)}</p>
                <p className={`text-sm font-semibold mt-1 ${invoice.status === 'Pending' ? 'text-yellow-600' : 'text-red-600'}`}>Status: {invoice.status}</p>
              </div>
            </button>
          ))
        ) : (
          <p className="text-center text-black">No open invoices found.</p>
        )}
      </div>
    </div>
  );
};

export default OpenInvoicesReport;