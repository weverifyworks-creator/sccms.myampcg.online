import React, { useState } from 'react';
import { Invoice } from '../types';

interface InvoiceSpreadsheetReportProps {
  onClose: () => void;
  invoices: Invoice[];
}

const InvoiceSpreadsheetReport: React.FC<InvoiceSpreadsheetReportProps> = ({ onClose, invoices }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [filter, setFilter] = useState('');

  const filteredInvoices = invoices.filter(invoice => 
    invoice.client.toLowerCase().includes(filter.toLowerCase()) ||
    invoice.id.toString().includes(filter) ||
    invoice.status.toLowerCase().includes(filter.toLowerCase())
  );

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    const { jsPDF } = (window as any).jspdf;
    const html2canvas = (window as any).html2canvas;
    const input = document.getElementById('invoice-spreadsheet-printable');
    
    if (input) {
      try {
        const canvas = await html2canvas(input, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: [canvas.width, canvas.height] });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save(`invoice-spreadsheet-report-${new Date().toISOString().split('T')[0]}.pdf`);
      } catch (error) {
        console.error("Error generating PDF:", error);
        alert("Could not generate PDF.");
      } finally {
        setIsGenerating(false);
      }
    } else {
      setIsGenerating(false);
    }
  };
  
  const getStatusClass = (status: Invoice['status']) => {
    switch (status) {
        case 'Paid': return 'bg-green-100 text-green-800';
        case 'Pending': return 'bg-yellow-100 text-yellow-800';
        case 'Overdue': return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div style={{ width: '80vw', height: '90vh', maxWidth: '1400px' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-gray-700 flex flex-col relative">
      <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0 print-hide">
        <h1 className="text-2xl font-bold text-gray-800">Invoice Spreadsheet Report</h1>
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter by client, ID, or status..."
          className="w-full max-w-sm px-4 py-2 border border-gray-300 rounded-lg text-sm"
        />
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
      </header>
      
      <div className="flex-1 overflow-y-auto">
        <div id="invoice-spreadsheet-printable" className="p-8 bg-white printable-area">
          <header className="text-center mb-6 hidden print:block">
            {/* IMPORTANT: DO NOT CHANGE, MODIFY, OR REMOVE THIS LOGO IMAGE */}
            <img src="/amp_compliance_cms_logo.png" alt="AMPCG Report Logo" className="w-80 h-auto mx-auto mb-4" />
            <h1 className="text-3xl font-extrabold text-gray-800">Invoice Spreadsheet Report</h1>
            <p className="text-gray-600 mt-2">Generated on: {new Date().toLocaleString()}</p>
          </header>
          <table className="w-full text-sm text-left text-gray-700 border-collapse">
            <thead className="text-xs text-gray-800 uppercase bg-gray-100">
              <tr>
                <th className="px-4 py-3 border border-gray-300">Invoice ID</th>
                <th className="px-4 py-3 border border-gray-300">Date</th>
                <th className="px-4 py-3 border border-gray-300">Client</th>
                <th className="px-4 py-3 border border-gray-300 text-right">Subtotal</th>
                <th className="px-4 py-3 border border-gray-300 text-right">Tax</th>
                <th className="px-4 py-3 border border-gray-300 text-right">Total</th>
                <th className="px-4 py-3 border border-gray-300 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.map(invoice => (
                <tr key={invoice.id} className="bg-white even:bg-gray-50">
                  <td className="px-4 py-2 border border-gray-300 font-medium">#{invoice.id}</td>
                  <td className="px-4 py-2 border border-gray-300 whitespace-nowrap">{invoice.date}</td>
                  <td className="px-4 py-2 border border-gray-300 font-medium">{invoice.client}</td>
                  <td className="px-4 py-2 border border-gray-300 text-right">${invoice.subtotal.toFixed(2)}</td>
                  <td className="px-4 py-2 border border-gray-300 text-right">${invoice.tax.toFixed(2)}</td>
                  <td className="px-4 py-2 border border-gray-300 text-right font-bold">${invoice.total.toFixed(2)}</td>
                  <td className="px-4 py-2 border border-gray-300 text-center">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusClass(invoice.status)}`}>
                        {invoice.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredInvoices.length === 0 && <p className="text-center text-gray-500 py-8">No invoices match your filter.</p>}
        </div>
      </div>
      
      <footer className="p-4 bg-gray-50 border-t flex justify-end gap-4 flex-shrink-0 print-hide">
        <button onClick={handlePrint} className="py-2 px-6 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700">Print</button>
        <button onClick={handleDownloadPdf} disabled={isGenerating} className="py-2 px-6 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-blue-300">
            {isGenerating ? 'Generating...' : 'Download as PDF'}
        </button>
      </footer>
    </div>
  );
};

export default InvoiceSpreadsheetReport;