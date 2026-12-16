import React, { useState, useEffect } from 'react';
import { db, collection, onSnapshot, doc, setDoc, deleteDoc, updateDoc } from '../src/services/storage';
import { ShieldAlert, Plus, Edit, Trash2, Lock, Save, CheckCircle, Printer, FileText, Upload } from 'lucide-react';
import { useAuth } from '../src/components/AuthProvider';
import jsPDF from 'jspdf';

interface Attachment {
  name: string;
  data: string; // Base64
}

interface IRReport {
  id: string;
  title: string;
  incidentDate: string;
  description: string;
  status: 'DRAFT' | 'REVIEWED' | 'LOCKED';
  authorId: string;
  authorName: string;
  createdAt: string;
  attachments?: Attachment[];
}

export const IRReportModule: React.FC = () => {
  const { user, userData } = useAuth();
  const [reports, setReports] = useState<IRReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<IRReport | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const isAdmin = userData?.role === 'ADMIN';

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'irReports'), (snapshot) => {
      const rpts: IRReport[] = [];
      snapshot.forEach(doc => {
        rpts.push(doc.data() as IRReport);
      });
      rpts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setReports(rpts);
    });
    return () => unsub();
  }, []);

  const handleCreateNew = () => {
    const newReport: IRReport = {
      id: Math.random().toString(36).substring(2, 9),
      title: 'New Incident Report',
      incidentDate: new Date().toISOString().split('T')[0],
      description: '',
      status: 'DRAFT',
      authorId: user?.uid || '',
      authorName: userData?.username || user?.email || 'Admin',
      createdAt: new Date().toISOString(),
      attachments: []
    };
    setSelectedReport(newReport);
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!selectedReport) return;
    try {
      await setDoc(doc(db, 'irReports', selectedReport.id), selectedReport);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to save report:', error);
      alert('Failed to save report. Please check permissions or network connection.');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this report?")) {
      await deleteDoc(doc(db, 'irReports', id));
      if (selectedReport?.id === id) {
        setSelectedReport(null);
        setIsEditing(false);
      }
    }
  };

  const handleLock = async () => {
    if (!selectedReport) return;
    const updated = { ...selectedReport, status: 'LOCKED' as const };
    await setDoc(doc(db, 'irReports', selectedReport.id), updated);
    setSelectedReport(updated);
  };

  const handleReview = async () => {
    if (!selectedReport) return;
    const updated = { ...selectedReport, status: 'REVIEWED' as const };
    await setDoc(doc(db, 'irReports', selectedReport.id), updated);
    setSelectedReport(updated);
  };

  const handlePrint = () => {
    if (!selectedReport) return;
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    let yPos = 20;

    // Logo Header
    pdf.setFillColor(13, 138, 188); // Teal color
    pdf.rect(0, 0, pageWidth, 40, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(24);
    pdf.setFont('helvetica', 'bold');
    pdf.text('AMPCG', 20, 25);
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'normal');
    pdf.text('Incident Report / Situational Update', 20, 32);

    // Body
    pdf.setTextColor(0, 0, 0);
    pdf.setFontSize(12);
    yPos = 50;

    pdf.setFont('helvetica', 'bold');
    pdf.text('Report Details', 20, yPos);
    yPos += 10;
    
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Title: ${selectedReport.title}`, 20, yPos);
    yPos += 10;
    pdf.text(`Date: ${selectedReport.incidentDate}`, 20, yPos);
    yPos += 10;
    pdf.text(`Submitted By: ${selectedReport.authorName}`, 20, yPos);
    yPos += 10;
    pdf.text(`Status: ${selectedReport.status}`, 20, yPos);
    yPos += 15;

    pdf.setFont('helvetica', 'bold');
    pdf.text('Description / Findings', 20, yPos);
    yPos += 10;
    pdf.setFont('helvetica', 'normal');
    
    const lines = pdf.splitTextToSize(selectedReport.description || 'No description provided.', pageWidth - 40);
    pdf.text(lines, 20, yPos);
    yPos += (lines.length * 7) + 10;

    // Attachments as additional pages
    if (selectedReport.attachments && selectedReport.attachments.length > 0) {
      selectedReport.attachments.forEach((att) => {
        if (att.data.startsWith('data:image/')) {
          pdf.addPage();
          pdf.text(`Attachment: ${att.name}`, 20, 20);
          pdf.addImage(att.data, 'JPEG', 20, 30, pageWidth - 40, (pageWidth - 40) * 0.75); // rough aspect ratio
        }
      });
    }

    pdf.save(`IR_Report_${selectedReport.id}.pdf`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setSelectedReport(prev => prev ? {
          ...prev,
          attachments: [...(prev.attachments || []), { name: file.name, data: base64 }]
        } : prev);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeAttachment = (index: number) => {
    if (!selectedReport) return;
    const newAtt = [...(selectedReport.attachments || [])];
    newAtt.splice(index, 1);
    setSelectedReport({ ...selectedReport, attachments: newAtt });
  };

  const canEditOrDelete = isAdmin || (user?.uid === selectedReport?.authorId);

  return (
    <div className="flex h-[80vh] bg-white rounded-[2rem] border border-slate-200 shadow-xl overflow-hidden">
      {/* Sidebar List */}
      <div className="w-1/3 border-r border-slate-100 flex flex-col bg-slate-50/50">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-500" />
            Incident Reports
          </h2>
          <button 
            onClick={handleCreateNew}
            className="p-2 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {reports.map(report => (
            <button
              key={report.id}
              onClick={() => { setSelectedReport(report); setIsEditing(false); }}
              className={`w-full text-left p-4 rounded-xl transition-all border ${selectedReport?.id === report.id ? 'bg-white border-slate-200 shadow-sm' : 'border-transparent hover:bg-slate-100'}`}
            >
              <div className="flex justify-between items-start mb-1">
                <span className="font-bold text-sm text-slate-900 truncate pr-2">{report.title}</span>
                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                  report.status === 'LOCKED' ? 'bg-red-100 text-red-700' :
                  report.status === 'REVIEWED' ? 'bg-emerald-100 text-emerald-700' :
                  'bg-amber-100 text-amber-700'
                }`}>
                  {report.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mb-2 truncate">Date: {report.incidentDate}</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">By {report.authorName}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Detail/Edit Area */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedReport ? (
          <div className="flex flex-col h-full">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-4">
                <h3 className="text-lg font-black text-slate-900">
                  {isEditing ? 'Editing Report / Situational Update' : 'Incident Report / Situational Update'}
                </h3>
                {selectedReport.status === 'LOCKED' && <Lock className="w-4 h-4 text-red-500" />}
              </div>
              <div className="flex gap-2">
                {!isEditing && (
                  <button onClick={handlePrint} className="px-4 py-2 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-blue-100">
                    <Printer className="w-3 h-3" /> Print
                  </button>
                )}
                {!isEditing && selectedReport.status !== 'LOCKED' && canEditOrDelete && (
                  <button onClick={() => setIsEditing(true)} className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-slate-200">
                    <Edit className="w-3 h-3" /> Edit
                  </button>
                )}
                {!isEditing && selectedReport.status === 'DRAFT' && isAdmin && (
                  <button onClick={handleReview} className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-emerald-100">
                    <CheckCircle className="w-3 h-3" /> Mark Reviewed
                  </button>
                )}
                {!isEditing && selectedReport.status !== 'LOCKED' && isAdmin && (
                  <button onClick={handleLock} className="px-4 py-2 bg-amber-50 text-amber-700 rounded-lg text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-amber-100">
                    <Lock className="w-3 h-3" /> Lock
                  </button>
                )}
                {isEditing && (
                  <button onClick={handleSave} className="px-4 py-2 bg-teal-600 text-white rounded-lg text-xs font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-teal-700 shadow-lg shadow-teal-500/20">
                    <Save className="w-3 h-3" /> Save
                  </button>
                )}
                {canEditOrDelete && (
                  <button onClick={() => handleDelete(selectedReport.id)} className="p-2 text-slate-400 hover:text-red-600 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 p-8 overflow-y-auto">
              <div className="max-w-3xl space-y-6">
                
                {!isEditing && (
                  <div className="bg-[#0D8ABC] p-6 rounded-2xl flex items-center gap-4 text-white shadow-md mb-8">
                     <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center font-black text-2xl text-[#0D8ABC]">A</div>
                     <div>
                       <h2 className="text-xl font-black">AMPCG</h2>
                       <p className="opacity-90 font-medium">Incident Report / Situational Update</p>
                     </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Report Title</label>
                  {isEditing ? (
                    <input type="text" value={selectedReport.title} onChange={e => setSelectedReport({...selectedReport, title: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                  ) : (
                    <p className="text-lg font-bold text-slate-900">{selectedReport.title}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Incident Date</label>
                  {isEditing ? (
                    <input type="date" value={selectedReport.incidentDate} onChange={e => setSelectedReport({...selectedReport, incidentDate: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-teal-500 focus:outline-none" />
                  ) : (
                    <p className="font-medium text-slate-700">{selectedReport.incidentDate}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Description / Findings</label>
                  {isEditing ? (
                    <textarea rows={8} value={selectedReport.description} onChange={e => setSelectedReport({...selectedReport, description: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-teal-500 focus:outline-none resize-none" placeholder="Enter detailed report contents here..." />
                  ) : (
                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 whitespace-pre-wrap font-medium text-slate-700 min-h-[150px]">
                      {selectedReport.description || "No description provided."}
                    </div>
                  )}
                </div>

                {/* Attachments Section */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 flex justify-between items-end">
                    Attachments
                    {isEditing && (
                      <label className="cursor-pointer bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg flex items-center gap-2 hover:bg-slate-200 transition-colors">
                        <Upload className="w-3 h-3" /> Add File
                        <input type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFileUpload} />
                      </label>
                    )}
                  </label>
                  
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    {selectedReport.attachments?.map((att, idx) => (
                      <div key={idx} className="relative group p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-3">
                        {att.data.startsWith('data:image/') ? (
                          <img src={att.data} alt="Attachment" className="w-10 h-10 object-cover rounded-lg" />
                        ) : (
                          <div className="w-10 h-10 bg-slate-200 rounded-lg flex items-center justify-center">
                            <FileText className="w-5 h-5 text-slate-500" />
                          </div>
                        )}
                        <span className="font-medium text-sm text-slate-700 truncate flex-1">{att.name}</span>
                        {isEditing && (
                          <button onClick={() => removeAttachment(idx)} className="opacity-0 group-hover:opacity-100 p-1.5 bg-red-100 text-red-600 rounded-lg transition-opacity">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                    {(!selectedReport.attachments || selectedReport.attachments.length === 0) && !isEditing && (
                      <p className="text-slate-500 text-sm font-medium">No attachments.</p>
                    )}
                  </div>
                </div>

              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
            <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-6">
              <ShieldAlert className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-xl font-black text-slate-900 mb-2">Incident Reports / Situational Updates</h3>
            <p className="text-slate-500 font-medium max-w-sm">Select an incident report from the list to view or edit its details, or create a new one.</p>
          </div>
        )}
      </div>
    </div>
  );
};
