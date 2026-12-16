
import React, { useState, useMemo } from 'react';
import { CommissionRequest } from '../types';

interface PayoutReportProps {
  onClose: () => void;
  requestsToPay: CommissionRequest[];
  onFinalize: (requestIds: string[]) => void;
}

const getWeekEndingDate = (): string => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // Sunday - 0, Saturday - 6
    const daysUntilSaturday = 6 - dayOfWeek;
    const weekEnding = new Date(today);
    weekEnding.setDate(today.getDate() + daysUntilSaturday);
    return weekEnding.toISOString().split('T')[0];
};

const PayoutReport: React.FC<PayoutReportProps> = ({ onClose, requestsToPay, onFinalize }) => {
    const [isGenerating, setIsGenerating] = useState(false);

    const requestsByAgent = useMemo(() => {
        return requestsToPay.reduce((acc, req) => {
            if (!acc[req.agentName]) {
                acc[req.agentName] = [];
            }
            acc[req.agentName].push(req);
            return acc;
        }, {} as Record<string, CommissionRequest[]>);
    }, [requestsToPay]);

    const agentTotals = useMemo(() => {
        return Object.entries(requestsByAgent).map(([agentName, requests]: [string, CommissionRequest[]]) => ({
            agentName,
            total: requests.reduce((sum, req) => sum + req.amount, 0)
        }));
    }, [requestsByAgent]);

    const grandTotal = agentTotals.reduce((sum, agent) => sum + agent.total, 0);

    const weekEndingDate = getWeekEndingDate();

    const handleGeneratePdf = async () => {
        setIsGenerating(true);
        const { jsPDF } = (window as any).jspdf;
        const html2canvas = (window as any).html2canvas;
        const input = document.getElementById('payout-report-content');
        if (!input) {
            setIsGenerating(false);
            return;
        }

        try {
            const canvas = await html2canvas(input, { scale: 2, useCORS: true });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width, canvas.height] });
            pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
            pdf.save(`payout-report-week-ending-${weekEndingDate}.pdf`);
        } catch (error) {
            console.error("Error generating PDF:", error);
            alert("Sorry, there was an error generating the PDF.");
        } finally {
            setIsGenerating(false);
        }
    };

    const handleFinalize = () => {
        if (window.confirm("Are you sure you want to finalize this payout run? This will mark all approved requests as 'Paid' and reset agent totals.")) {
            const requestIds = requestsToPay.map(r => r.id);
            onFinalize(requestIds);
        }
    };

    return (
        <div style={{ width: '800px', height: '90vh' }} className="bg-white rounded-xl shadow-2xl border-t-8 border-blue-700 flex flex-col relative">
            <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
                <h1 className="text-2xl font-bold text-gray-800">Commission Payout Report</h1>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
            </header>

            <div id="payout-report-content" className="flex-1 overflow-y-auto p-8 bg-white">
                <header className="text-center mb-8 border-b pb-4">
                    {/* IMPORTANT: DO NOT CHANGE, MODIFY, OR REMOVE THIS LOGO IMAGE */}
                    <img src="/amp_compliance_cms_logo.png" alt="AMPCG Payout Report Logo" className="w-72 h-auto mx-auto mb-4" />
                    <h1 className="text-3xl font-extrabold text-gray-800">Commission Payout Summary</h1>
                    <p className="text-gray-600 mt-2 text-lg">For Week Ending: {weekEndingDate}</p>
                </header>

                <div className="space-y-6">
                    {Object.entries(requestsByAgent).map(([agentName, requests]: [string, CommissionRequest[]]) => (
                        <div key={agentName}>
                            <h2 className="text-2xl font-bold text-gray-700 mb-3 border-b-2 border-gray-300 pb-2">{agentName}</h2>
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-100">
                                    <tr>
                                        <th className="p-2">Service Date</th>
                                        <th className="p-2">Client</th>
                                        <th className="p-2">Item</th>
                                        <th className="p-2 text-right">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {requests.map(req => (
                                        <tr key={req.id} className="border-b">
                                            <td className="p-2">{req.serviceDate}</td>
                                            <td className="p-2">{req.clientName}</td>
                                            <td className="p-2">{req.item}</td>
                                            <td className="p-2 text-right font-semibold">${req.amount.toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="font-bold bg-gray-50">
                                        <td colSpan={3} className="p-2 text-right">Agent Total:</td>
                                        <td className="p-2 text-right text-lg">${agentTotals.find(a => a.agentName === agentName)?.total.toFixed(2)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    ))}
                </div>
                
                <div className="mt-10 pt-6 border-t-4 border-double text-right">
                    <h2 className="text-3xl font-extrabold text-gray-800">
                        Grand Total: <span className="text-blue-600">${grandTotal.toFixed(2)}</span>
                    </h2>
                </div>
            </div>
            
            <footer className="p-4 bg-gray-50 border-t flex justify-end gap-4">
                <button onClick={onClose} className="py-2 px-6 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">Cancel</button>
                <button onClick={handleGeneratePdf} disabled={isGenerating} className="py-2 px-6 bg-gray-700 text-white font-semibold rounded-lg hover:bg-gray-800 disabled:bg-gray-400">
                    {isGenerating ? 'Generating...' : 'Download PDF'}
                </button>
                <button onClick={handleFinalize} className="py-2 px-6 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">
                    Finalize Payout Run
                </button>
            </footer>
        </div>
    );
};

export default PayoutReport;