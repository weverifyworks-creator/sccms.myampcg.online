import React from 'react';
import { AppState, LinkCard, User, TimeClockEntry } from '../types';
import { MissingAttachmentNotice } from '../services/sheetsService';
import TimeClockWidget from './TimeClockWidget';
import EmbeddedReportsSpreadsheet from './EmbeddedReportsSpreadsheet';

interface NavCategoryContentProps {
  card: LinkCard;
  onAction: (action: string) => void;
  currentUser?: User; 
  userTimeClockEntries?: TimeClockEntry[]; 
  handleClockIn?: () => void;
  handleClockOut?: () => void;
  appState?: AppState;
  onOpenFile?: (fileId: string) => void;
  onViewTicByRef?: (refId: string) => void;
  onUpdateComplianceStatus?: (refId: string, newStatus: string) => void;
  onImportPortalData?: (
    patch: Partial<AppState>,
    meta: { summaryText: string; missingAttachmentItems: MissingAttachmentNotice[] }
  ) => void;
  onNotify?: (message: string, type: 'success' | 'info' | 'warning') => void;
}

const NavCategoryContent: React.FC<NavCategoryContentProps> = ({ 
    card, 
    onAction, 
    currentUser,
    userTimeClockEntries,
    handleClockIn,
    handleClockOut,
    appState,
    onOpenFile,
    onViewTicByRef,
    onUpdateComplianceStatus,
    onImportPortalData,
    onNotify,
}) => {
    const isSupervisor = currentUser?.role === 'admin';

    if (!card) {
        return (
            <div className="p-8 text-center bg-white rounded-2xl shadow-sm border border-slate-100 my-8 max-w-xl mx-auto">
                <h2 className="text-xl font-bold text-slate-800 mb-2">View Unavailable</h2>
                <p className="text-sm text-slate-500">The requested category or section content is currently not available.</p>
            </div>
        );
    }

    // Special handling for the "Agent Functions / HR" card
    if (card.name === 'Agent Functions / HR' && currentUser && userTimeClockEntries && handleClockIn && handleClockOut) {
        return (
            <div className="p-4 sm:p-6 lg:p-8">
                <h1 className="text-3xl font-bold text-gray-800 mb-2">{card.name}</h1>
                <p className="text-gray-600 mb-6">{card.description}</p>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left side: User details */}
                    <div className="bg-white p-6 rounded-lg shadow-md border">
                        <h3 className="font-bold text-lg text-gray-800 text-center">{currentUser.name}</h3>
                        <p className="text-sm text-gray-500 text-center">Employee ID: <span className="font-mono">{currentUser.empId}</span></p>

                        <section className="mt-6">
                            <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2 text-center">Employee Details</h4>
                            <div className="p-4 bg-gray-50 rounded-lg border text-sm space-y-2 text-gray-700">
                                <p><strong>Employment Type:</strong> <span className="font-semibold text-black">{currentUser.employmentType}</span></p>
                                <p><strong>Hire Date:</strong> <span className="font-mono bg-white p-1 rounded text-black">{currentUser.hireDate || 'N/A'}</span></p>
                                <p><strong>Position:</strong> <span className="font-semibold text-black">{currentUser.position || 'N/A'}</span></p>
                                <p><strong>Status:</strong> <span className="font-semibold text-black">{currentUser.employmentStatus}</span></p>
                            </div>
                        </section>
                    </div>
                    {/* Right side: Time clock and buttons */}
                    <div className="bg-white p-6 rounded-lg shadow-md border space-y-6">
                         <section>
                            <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2 text-center">Time Clock</h4>
                            <TimeClockWidget
                                timeEntries={userTimeClockEntries}
                                onClockIn={handleClockIn}
                                onClockOut={handleClockOut}
                            />
                        </section>
                        <div className="space-y-3 pt-4 border-t">
                            {card.buttons?.map((btn) => (
                                <button
                                    key={btn.text}
                                    onClick={() => onAction(btn.action)}
                                    disabled={btn.disabled}
                                    className={`w-full text-center py-2 px-4 font-semibold rounded-lg transition-colors ${btn.className || 'bg-gray-200 text-gray-800 hover:bg-gray-300'} disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed`}
                                >
                                    {btn.text}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }


    // Default rendering for all other cards
    return (
        <div className="p-4 sm:p-6 lg:p-8 space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-gray-800 mb-2">{card.name}</h1>
                <p className="text-gray-600 mb-6">{card.description}</p>
                <div className="max-w-5xl mx-auto">
                    {card.buttons && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {card.buttons.filter(btn => {
                                if (btn.action === 'toggleHelpdeskAdmin' && !isSupervisor) return false;
                                if (btn.action === 'toggleComplianceAdmin' && !isSupervisor) return false;
                                return true;
                            }).map((btn) => (
                                <button key={btn.text} onClick={() => onAction(btn.action)} disabled={btn.disabled} className={`w-full text-center p-4 font-semibold rounded-lg transition-colors shadow-sm hover:shadow-md ${btn.className || 'bg-gray-200 text-gray-800 hover:bg-gray-300'} disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed`}>
                                    {btn.text}
                                </button>
                            ))}
                        </div>
                    )}
                    {card.buttonGroups && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {card.buttonGroups.map((group) => (
                                <div key={group.title} className="bg-white p-6 rounded-lg shadow-md border">
                                    <h3 className="text-lg text-gray-700 font-semibold mb-4">{group.title}</h3>
                                    <div className="space-y-3">
                                        {group.buttons.filter(btn => {
                                            if (btn.action === 'toggleHelpdeskAdmin' && !isSupervisor) return false;
                                            if (btn.action === 'toggleComplianceAdmin' && !isSupervisor) return false;
                                            return true;
                                        }).map((btn) => (
                                            <button key={btn.text} onClick={() => onAction(btn.action)} disabled={btn.disabled} className={`w-full text-center py-2 px-4 font-semibold rounded-lg transition-colors ${btn.className || 'bg-gray-200 text-gray-800 hover:bg-gray-300'} disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed`}>
                                                {btn.text}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {card.name === 'Reporting Center' && appState && (
                <div className="max-w-7xl mx-auto">
                    <EmbeddedReportsSpreadsheet
                        state={appState}
                        onOpenFile={onOpenFile}
                        onViewTicByRef={onViewTicByRef}
                        onUpdateComplianceStatus={onUpdateComplianceStatus}
                        onImportPortalData={onImportPortalData}
                        onNotify={onNotify}
                    />
                </div>
            )}
        </div>
    );
};
export default NavCategoryContent;