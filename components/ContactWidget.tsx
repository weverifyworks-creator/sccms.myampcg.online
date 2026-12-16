import React, { useState } from 'react';

const ContactWidget: React.FC = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const contactDetails = {
        email: 'helpdesk@myampcg.online',
        website1: 'www.MyAMPCaps.com',
        website2: 'www.MyAdvanceDirective.Life',
        mobile: '832.819.1381',
        tel: '832.478.7608'
    };

    const DetailRow: React.FC<{ icon: string; label: string; children: React.ReactNode }> = ({ icon, label, children }) => (
        <div className="flex items-start gap-4">
            <div className="bg-gray-100 p-2 rounded-full mt-1">
                <span className="text-lg">{icon}</span>
            </div>
            <div>
                <p className="text-sm font-semibold text-gray-600">{label}</p>
                <div className="font-medium text-gray-800">{children}</div>
            </div>
        </div>
    );

    return (
        <>
            <button
                onClick={() => setIsModalOpen(true)}
                className="fixed bottom-6 right-6 bg-gray-800 text-white w-16 h-16 rounded-full flex items-center justify-center shadow-lg hover:bg-gray-900 transition-colors z-[1002]"
                title="Contact Information"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                </svg>
            </button>

            {isModalOpen && (
                <div className="fixed inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center z-[1003]" onClick={() => setIsModalOpen(false)}>
                    <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-md border-t-8 border-gray-700 relative animate-fade-in-fast" onClick={e => e.stopPropagation()}>
                        <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>
                        <header className="text-center mb-6">
                            <h2 className="text-2xl font-bold text-gray-800">Contact Information</h2>
                        </header>
                        <div className="space-y-6">
                            <DetailRow icon="📧" label="Email Support">
                                <a href={`mailto:${contactDetails.email}`} className="text-blue-600 hover:underline break-words">{contactDetails.email}</a>
                            </DetailRow>
                            <DetailRow icon="🌐" label="Websites">
                                <a href={`https://${contactDetails.website1}`} target="_blank" rel="noopener noreferrer" className="block text-blue-600 hover:underline">{contactDetails.website1}</a>
                                <a href={`https://${contactDetails.website2}`} target="_blank" rel="noopener noreferrer" className="block text-blue-600 hover:underline mt-1">{contactDetails.website2}</a>
                            </DetailRow>
                            <DetailRow icon="📞" label="Phone">
                                <p>Mobile: <a href={`tel:${contactDetails.mobile.replace(/\./g, '')}`} className="text-blue-600 hover:underline">{contactDetails.mobile}</a></p>
                                <p className="mt-1">Tel: <a href={`tel:${contactDetails.tel.replace(/\./g, '')}`} className="text-blue-600 hover:underline">{contactDetails.tel}</a></p>
                            </DetailRow>
                        </div>
                        <footer className="mt-8 pt-6 border-t border-gray-200 text-center">
                            <img src="/amp_compliance_cms_logo.png" alt="AMPCG Logo" className="w-40 h-auto mx-auto" />
                        </footer>
                    </div>
                </div>
            )}
        </>
    );
};

export default ContactWidget;
