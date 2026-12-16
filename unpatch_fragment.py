with open('components/ComplianceBinModal.tsx', 'r') as f:
    code = f.read()

code = code.replace(
    "                                                            <>\n                                                            {selectedItem.packetData.documentType === 'HUD-90103 Verification of Deposit' ? (",
    "                                                            {selectedItem.packetData.documentType === 'HUD-90103 Verification of Deposit' ? ("
)

code = code.replace(
    "                                )}\n                                </>\n                            <div className=\"space-y-4 bg-slate-800 p-6 rounded-2xl border border-slate-700\">",
    "                                )}\n                            <div className=\"space-y-4 bg-slate-800 p-6 rounded-2xl border border-slate-700\">"
)

with open('components/ComplianceBinModal.tsx', 'w') as f:
    f.write(code)
