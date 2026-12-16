import re

with open('components/ComplianceBinModal.tsx', 'r') as f:
    code = f.read()

# I will find the start of the `                            </div>` that closes the outer header, and then the end of the corrupted grid
# Let's just find the whole section between `                                </div>\n                            </div>` and the next `                        </motion.div>`

replace_target = r'(<div className="grid grid-cols-2 gap-6 bg-slate-800 p-6 rounded-2xl border border-slate-700">.*?)(\n\s*</motion\.div>\n\s*</div>)'

replacement = r'''{selectedItem.packetData.documentType === 'HUD-90103 Verification of Deposit' ? (
                                    <div className="grid grid-cols-2 gap-6 bg-slate-800 p-6 rounded-2xl border border-slate-700">
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Depository Name</label>
                                            <div className="font-bold text-white">{selectedItem.packetData.depositoryName || 'N/A'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Account Number</label>
                                            <div className="font-mono text-white">***{selectedItem.packetData.accountNumber ? selectedItem.packetData.accountNumber.slice(-4) : 'N/A'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Current Balance</label>
                                            <div className="font-medium text-emerald-400">{selectedItem.packetData.balance || 'N/A'}</div>
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Applicant Address</label>
                                            <div className="font-medium text-white">{selectedItem.packetData.applicantAddress || 'N/A'}</div>
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Depository Address</label>
                                            <div className="font-medium text-white">{selectedItem.packetData.depositoryAddress || 'N/A'}</div>
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Source Form</label>
                                            <a href={selectedItem.packetData.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">{selectedItem.packetData.sourceUrl}</a>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-6 bg-slate-800 p-6 rounded-2xl border border-slate-700">
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">DOB</label>
                                            <div className="font-bold text-white">{selectedItem.packetData.dob || 'N/A'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">SSN</label>
                                            <div className="font-mono text-white">***-**-{selectedItem.packetData.ssn ? selectedItem.packetData.ssn.slice(-4) : 'N/A'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Phone</label>
                                            <div className="font-medium text-white">{selectedItem.packetData.phone || 'N/A'}</div>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Email</label>
                                            <div className="font-medium text-white">{selectedItem.packetData.email || 'N/A'}</div>
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Address</label>
                                            <div className="font-medium text-white">{selectedItem.packetData.address || 'N/A'}</div>
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Source Form</label>
                                            <a href="https://www.ampcgfoundation.org/programs/docs/hopwa.pdf" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">https://www.ampcgfoundation.org/programs/docs/hopwa.pdf</a>
                                        </div>
                                    </div>
                                )}\2'''

code = re.sub(replace_target, replacement, code, flags=re.DOTALL)

with open('components/ComplianceBinModal.tsx', 'w') as f:
    f.write(code)
