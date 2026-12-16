import * as fs from 'fs';
let code = fs.readFileSync('components/ComplianceBinModal.tsx', 'utf-8');

const updateLogic = `
    const updateStatus = (status: 'Approved' | 'Rejected') => {
        if (!selectedItem || !state) return;
        const updatedItem = { ...selectedItem, status };
        const newItems = items.map(i => i.id === updatedItem.id ? updatedItem : i);
        
        let newCmsRecords = state.clientCmsRecords || [];
        
        // If it's a CMS certification, update the CMS record
        if (selectedItem.packetData?.type === 'Annual Certification CMS' && selectedItem.packetData?.cmsRecordId) {
            newCmsRecords = newCmsRecords.map(r => {
                if (r.id === selectedItem.packetData.cmsRecordId) {
                    return { 
                        ...r, 
                        status: status === 'Approved' ? 'Compliant/Eligible' : 'Incomplete'
                    };
                }
                return r;
            });
        }
        
        const newState = {
            ...state,
            complianceBinItems: newItems,
            clientCmsRecords: newCmsRecords
        };
        
        setState(newState);
        api.saveData(newState);
        setSelectedItem(updatedItem);
    };
`;

code = code.replace(/const updateStatus = \([^)]+\) => \{[\s\S]*?setSelectedItem\(updatedItem\);\s*\};/, updateLogic);

fs.writeFileSync('components/ComplianceBinModal.tsx', code);
