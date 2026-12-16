import React, { useState, useMemo, useEffect, useRef } from 'react';
// FIX: Import SearchResultItem from shared types and remove local definition.
import { AppState, SearchResultItem } from '../types';

interface SearchResultGroup {
  category: string;
  items: SearchResultItem[];
}

interface GlobalSearchProps {
  state: AppState;
  isSupervisor: boolean;
  onResultClick: (type: SearchResultItem['type'], item: any) => void;
}

const GlobalSearch: React.FC<GlobalSearchProps> = ({ state, isSupervisor, onResultClick }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const searchResults = useMemo((): SearchResultGroup[] => {
    if (searchTerm.trim().length < 2) {
      return [];
    }
    const term = searchTerm.toLowerCase();
    const results: SearchResultGroup[] = [];

    // Search Leads
    const leads = state.leads.filter(l => 
        l.fullName.toLowerCase().includes(term) || 
        l.email.toLowerCase().includes(term) ||
        (l.companyName && l.companyName.toLowerCase().includes(term))
    ).map(l => ({ id: l.id, type: 'lead' as const, title: l.fullName, description: l.companyName || l.email, item: l }));
    if (leads.length > 0) results.push({ category: 'Leads', items: leads });
    
    // Search Invoices
    const invoices = state.invoices.filter(i => 
        i.client.toLowerCase().includes(term) || 
        i.id.toString().includes(term)
    ).map(i => ({ id: i.id, type: 'invoice' as const, title: `Invoice #${i.id}`, description: i.client, item: i }));
    if (invoices.length > 0) results.push({ category: 'Invoices', items: invoices });

    // Search Profiles and Programs
    const profiles = state.clientProgramProfiles.filter(p => 
        p.clientName.toLowerCase().includes(term) ||
        (p.email && p.email.toLowerCase().includes(term)) ||
        p.clientFileNumber.toLowerCase().includes(term)
    ).map(p => ({ id: p.id, type: 'clientProfile' as const, title: p.clientName, description: 'File: ' + p.clientFileNumber, item: p }));
    if (profiles.length > 0) results.push({ category: 'Client Profiles', items: profiles });

    const programs = state.activePrograms.filter(p => 
        p.name.toLowerCase().includes(term)
    ).map(p => ({ id: p.id, type: 'activeProgram' as const, title: p.name, description: 'Active Program', item: p }));
    if (programs.length > 0) results.push({ category: 'Active Programs', items: programs });

    // Search Workflow
    const workflow = state.workflowItems.filter(w =>
        w.title.toLowerCase().includes(term) ||
        w.id.toLowerCase().includes(term)
    ).map(w => ({ id: w.id, type: 'workflow' as const, title: w.title, description: `ID: ${w.id} - Status: ${w.status}`, item: w }));
    if (workflow.length > 0) results.push({ category: 'Workflow Items', items: workflow });
    
    // Search Files & Folders
    const files = state.managedFiles.filter(f => f.name.toLowerCase().includes(term)).map(f => ({ id: f.id, type: 'file' as const, title: f.name, description: 'File', item: f }));
    const folders = state.folders.filter(f => f.name.toLowerCase().includes(term)).map(f => ({ id: f.id, type: 'folder' as const, title: f.name, description: 'Folder', item: f }));
    if (files.length > 0 || folders.length > 0) results.push({ category: 'Files & Folders', items: [...folders, ...files]});

    // Search Tasks
    const tasks = state.tasks.filter(t => t.title.toLowerCase().includes(term)).map(t => ({ id: t.id, type: 'task' as const, title: t.title, description: `Due: ${t.dueDate} - Status: ${t.status}`, item: t }));
    if (tasks.length > 0) results.push({ category: 'Tasks', items: tasks });

    // Search Users (Admin only)
    if (isSupervisor) {
        const users = state.users.filter(u => 
            u.name.toLowerCase().includes(term) || 
            u.username.toLowerCase().includes(term) ||
            u.empId.toLowerCase().includes(term)
        ).map(u => ({ id: u.id, type: 'user' as const, title: u.name, description: `ID: ${u.empId}`, item: u }));
        if (users.length > 0) results.push({ category: 'Users', items: users });
    }

    return results;
  }, [searchTerm, state, isSupervisor]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  
  const handleItemClick = (type: SearchResultItem['type'], item: any) => {
    onResultClick(type, item);
    setSearchTerm('');
    setIsFocused(false);
  };

  const showResults = isFocused && searchTerm.length > 1;

  return (
    <div className="relative w-full max-w-md" ref={searchContainerRef}>
      <div className="relative">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3">
          <svg className="w-5 h-5 text-gray-400" viewBox="0 0 24 24" fill="none">
            <path d="M21 21L15 15M17 10C17 13.866 13.866 17 10 17C6.13401 17 3 13.866 3 10C3 6.13401 6.13401 3 10 3C13.866 3 17 6.13401 17 10Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path>
          </svg>
        </span>
        <input 
          type="text" 
          className="w-full py-2 pl-10 pr-4 text-gray-700 bg-white border border-gray-300 rounded-md focus:border-blue-500 focus:ring-blue-500 focus:ring-opacity-40 focus:outline-none" 
          placeholder="Search Portal..." 
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          onFocus={() => setIsFocused(true)}
        />
      </div>
      {showResults && (
        <div className="absolute z-10 w-full mt-2 bg-white rounded-md shadow-lg max-h-96 overflow-y-auto">
          {searchResults.length > 0 ? (
            searchResults.map(group => (
              <div key={group.category}>
                <h3 className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase bg-gray-50">{group.category}</h3>
                <ul>
                  {group.items.map(item => (
                    <li 
                      key={`${item.type}-${item.id}`}
                      onClick={() => handleItemClick(item.type, item.item)}
                      className="px-4 py-2 text-gray-700 hover:bg-blue-100 cursor-pointer"
                    >
                      <p className="font-semibold">{item.title}</p>
                      <p className="text-sm text-gray-500">{item.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          ) : (
            <div className="px-4 py-3 text-gray-500">No results found for "{searchTerm}"</div>
          )}
        </div>
      )}
    </div>
  );
};

export default GlobalSearch;
