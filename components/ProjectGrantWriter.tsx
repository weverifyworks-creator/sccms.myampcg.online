import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Building2, 
  FileText, 
  CheckSquare, 
  Download, 
  Copy, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  AlertCircle, 
  Plus, 
  Trash2, 
  Calendar, 
  ChevronRight, 
  FileDown,
  Info
} from 'lucide-react';
import Markdown from 'react-markdown';


// Database collections
const PROJECTS_COLL = 'grant_projects';
const PROFILE_COLL = 'grant_profiles';

interface GrantDetails {
  id: string;
  title: string;
  fundingAgency: string;
  amount: string;
  deadline: string;
  eligibility: string;
  summary: string;
  url: string;
  guidelines: string;
}

interface OrgProfile {
  name: string;
  mission: string;
  focus: string;
  achievements: string;
  targetPopulation: string;
  ein: string;
}

interface BudgetAlloc {
  id: string;
  item: string;
  category: string;
  description: string;
  cost: number;
}

interface GrantProject {
  id: string;
  name: string;
  createdAt: string;
  grantDetails: GrantDetails;
  sections: {
    abstract: string;
    statementOfNeed: string;
    programDesign: string;
    budgetJustification: string;
    evaluation: string;
  };
  budgetCategories: BudgetAlloc[];
  checklist: { id: string; text: string; completed: boolean }[];
}

const defaultSections = {
  abstract: '',
  statementOfNeed: '',
  programDesign: '',
  budgetJustification: '',
  evaluation: ''
};

const defaultOrgProfile: OrgProfile = {
  name: 'AMPCG Community Development Partnership',
  mission: 'To foster sustainable local economic opportunities, low-income development programs, and educational equity across working-class neighborhoods.',
  focus: 'Affordable Housing & Workforce Retraining',
  achievements: 'Launched regional community housing workshops supporting over 300 vulnerable households and certified 75 apprentices in green electrical trades.',
  targetPopulation: 'Disadvantaged youth, single parents, and transitioning workforce employees.',
  ein: '12-3456789'
};

export default function ProjectGrantWriter() {
  // Global states
  const [projects, setProjects] = useState<GrantProject[]>([]);
  const [activeProject, setActiveProject] = useState<GrantProject | null>(null);
  const [orgProfile, setOrgProfile] = useState<OrgProfile>(defaultOrgProfile);
  
  // UI views
  const [activeTab, setActiveTab] = useState<'profile' | 'matcher' | 'workspace' | 'planner' | 'review'>('profile');
  const [activeSection, setActiveSection] = useState<'abstract' | 'statementOfNeed' | 'programDesign' | 'budgetJustification' | 'evaluation'>('abstract');

  // Interactive inputs
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<GrantDetails[]>([]);
  
  // Workspace writing controllers
  const [directives, setDirectives] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditReports, setAuditReports] = useState<Record<string, { score: number; findings: any[] }>>({});

  // Budget entry states
  const [newBudgetItem, setNewBudgetItem] = useState('');
  const [newBudgetCategory, setNewBudgetCategory] = useState('Personnel');
  const [newBudgetDesc, setNewBudgetDesc] = useState('');
  const [newBudgetCost, setNewBudgetCost] = useState('');

  // Planner entry state
  const [newPlannerTask, setNewPlannerTask] = useState('');

  // Database client-side abstraction
  const loadProfile = async () => {
    try {
      const res = await fetch('/api/db/getDoc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection: PROFILE_COLL, id: 'global_profile' })
      });
      const data = await res.json();
      if (data.exists && data.data) {
        setOrgProfile(data.data);
      }
    } catch (err) {
      console.error('Failed to load org profile:', err);
    }
  };

  const loadProjects = async () => {
    try {
      const res = await fetch('/api/db/getDocs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection: PROJECTS_COLL })
      });
      const data = await res.json();
      const list = data.docs || [];
      setProjects(list);
      if (list.length > 0 && !activeProject) {
        setActiveProject(list[0]);
      }
    } catch (err) {
      console.error('Failed to load projects:', err);
    }
  };

  const saveProfileToDb = async (profile: OrgProfile) => {
    try {
      await fetch('/api/db/setDoc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection: PROFILE_COLL, id: 'global_profile', data: profile })
      });
    } catch (err) {
      console.error('Failed to save profile:', err);
    }
  };

  const saveProjectToDb = async (proj: GrantProject) => {
    try {
      await fetch('/api/db/setDoc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection: PROJECTS_COLL, id: proj.id, data: proj })
      });
    } catch (err) {
      console.error('Failed to save project:', err);
    }
  };

  const deleteProjectFromDb = async (id: string) => {
    try {
      await fetch('/api/db/deleteDoc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection: PROJECTS_COLL, id })
      });
      const updatedList = projects.filter(p => p.id !== id);
      setProjects(updatedList);
      if (activeProject?.id === id) {
        setActiveProject(updatedList.length > 0 ? updatedList[0] : null);
      }
    } catch (err) {
      console.error('Failed to delete project:', err);
    }
  };

  useEffect(() => {
    loadProfile();
    loadProjects();
  }, []);

  // Handlers
  const handleSaveProfile = () => {
    saveProfileToDb(orgProfile);
  };

  const handleCreateProjectFromGrant = (grant: GrantDetails) => {
    const defaultChecklist = [
      { id: '1', text: 'Obtain SAM.gov Unique Entity ID (UEI) and verify active registration', completed: false },
      { id: '2', text: 'Draft Proposal Section: Abstract and Statement of Need', completed: false },
      { id: '3', text: 'Draft Proposal Section: Program Design and Timeline', completed: false },
      { id: '4', text: 'Detail Budget narrative and cost justifications', completed: false },
      { id: '5', text: 'Establish evaluative KPI metrics and outcomes', completed: false },
      { id: '6', text: 'Conduct Compliance Check and Guidelines Audit', completed: false },
      { id: '7', text: 'Obtain board resolutions and authorization signatures', completed: false },
      { id: '8', text: 'Submit complete package via Grants.gov or agency portal', completed: false }
    ];

    const newProject: GrantProject = {
      id: `grant-project-${Date.now()}`,
      name: `Proposal: ${grant.title}`,
      createdAt: new Date().toISOString().split('T')[0],
      grantDetails: grant,
      sections: { ...defaultSections },
      budgetCategories: [
        { id: 'b1', item: 'Project Director', category: 'Personnel', description: 'Lead oversight and reporting', cost: 45000 },
        { id: 'b2', item: 'Technical Workshop Instructors', category: 'Personnel', description: 'Instructional and training services', cost: 25000 },
        { id: 'b3', item: 'Operational Supplies & Manuals', category: 'Supplies', description: 'Lab tools and textbooks', cost: 12000 }
      ],
      checklist: defaultChecklist
    };

    setProjects(prev => [newProject, ...prev]);
    setActiveProject(newProject);
    saveProjectToDb(newProject);
    setActiveTab('workspace');
  };

  const handleCreateManualProject = () => {
    const emptyGrant: GrantDetails = {
      id: `manual-grant-${Date.now()}`,
      title: 'Manual Grant Intake',
      fundingAgency: 'Federal/Private Agency',
      amount: 'Up to $250,000',
      deadline: 'None specified',
      eligibility: 'Nonprofits, municipal authorities',
      summary: 'Applicant custom intake guidelines.',
      url: 'https://grants.gov',
      guidelines: 'Paste your guidelines or Request For Proposals (RFP) parameters here to audit alignment.'
    };
    handleCreateProjectFromGrant(emptyGrant);
  };

  // Google Grounded Search for active grants
  const handleSearchGrants = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setSearchResults([]);
    try {
      const response = await fetch('/api/grant-writer/search-grants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          query: searchQuery,
          organizationType: 'nonprofit or small business',
          focusArea: orgProfile.focus
        })
      });
      const data = await response.json();
      if (data.grants) {
        setSearchResults(data.grants);
      } else {
        setSearchResults([]);
      }
    } catch (err) {
      console.error('Failed to search grants:', err);
    } finally {
      setIsSearching(false);
    }
  };

  // Generate / Draft section using AI
  const handleDraftWithAI = async () => {
    if (!activeProject) return;
    setIsGenerating(true);
    try {
      const response = await fetch('/api/grant-writer/draft-section', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionId: activeSection,
          grantDetails: activeProject.grantDetails,
          orgProfile,
          customDirectives: directives
        })
      });
      const data = await response.json();
      if (data.draft) {
        const updatedProject = {
          ...activeProject,
          sections: {
            ...activeProject.sections,
            [activeSection]: data.draft
          }
        };
        setActiveProject(updatedProject);
        saveProjectToDb(updatedProject);
        // Force list update too
        setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p));
      }
    } catch (err) {
      console.error('Draft section error:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  // Compliance Audit check on section
  const handleAuditCompliance = async () => {
    if (!activeProject) return;
    setIsAuditing(true);
    try {
      const response = await fetch('/api/grant-writer/audit-compliance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionId: activeSection,
          guidelines: activeProject.grantDetails.guidelines || activeProject.grantDetails.summary,
          draftContent: activeProject.sections[activeSection]
        })
      });
      const data = await response.json();
      if (data) {
        setAuditReports(prev => ({
          ...prev,
          [`${activeProject.id}-${activeSection}`]: {
            score: data.score || 80,
            findings: data.findings || []
          }
        }));
      }
    } catch (err) {
      console.error('Compliance audit failed:', err);
    } finally {
      setIsAuditing(false);
    }
  };

  // Direct edit of sections in active project
  const handleSectionTextEdit = (val: string) => {
    if (!activeProject) return;
    const updatedProject = {
      ...activeProject,
      sections: {
        ...activeProject.sections,
        [activeSection]: val
      }
    };
    setActiveProject(updatedProject);
    setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p));
    // Save draft incrementally
    const timeoutId = setTimeout(() => {
      saveProjectToDb(updatedProject);
    }, 1500);
    return () => clearTimeout(timeoutId);
  };

  // Budget helpers
  const handleAddBudgetItem = () => {
    if (!activeProject || !newBudgetItem || !newBudgetCost) return;
    const cost = parseFloat(newBudgetCost);
    if (isNaN(cost)) return;

    const newAllocation: BudgetAlloc = {
      id: `budget-${Date.now()}`,
      item: newBudgetItem,
      category: newBudgetCategory,
      description: newBudgetDesc,
      cost
    };

    const updatedAllocations = [...activeProject.budgetCategories, newAllocation];
    
    // Auto format a simple markdown table append or update of cost just in drafts if desired
    const updatedProject = {
      ...activeProject,
      budgetCategories: updatedAllocations
    };

    setActiveProject(updatedProject);
    saveProjectToDb(updatedProject);
    setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p));

    setNewBudgetItem('');
    setNewBudgetDesc('');
    setNewBudgetCost('');
  };

  const handleRemoveBudgetItem = (itemId: string) => {
    if (!activeProject) return;
    const updatedAllocations = activeProject.budgetCategories.filter(b => b.id !== itemId);
    const updatedProject = {
      ...activeProject,
      budgetCategories: updatedAllocations
    };
    setActiveProject(updatedProject);
    saveProjectToDb(updatedProject);
    setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p));
  };

  const getTotalBudget = () => {
    if (!activeProject) return 0;
    return activeProject.budgetCategories.reduce((acc, b) => acc + b.cost, 0);
  };

  // Planner handlers
  const handleToggleTask = (taskId: string) => {
    if (!activeProject) return;
    const updatedTasks = activeProject.checklist.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t);
    const updatedProject = { ...activeProject, checklist: updatedTasks };
    setActiveProject(updatedProject);
    saveProjectToDb(updatedProject);
    setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p));
  };

  const handleAddPlannerTask = () => {
    if (!activeProject || !newPlannerTask.trim()) return;
    const newTask = {
      id: `task-${Date.now()}`,
      text: newPlannerTask.trim(),
      completed: false
    };
    const updatedTasks = [...activeProject.checklist, newTask];
    const updatedProject = { ...activeProject, checklist: updatedTasks };
    setActiveProject(updatedProject);
    saveProjectToDb(updatedProject);
    setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p));
    setNewPlannerTask('');
  };

  // Download export helper
  const handleExportMarkdown = () => {
    if (!activeProject) return;
    const mdContent = `
# PROPOSAL: ${activeProject.grantDetails.title}
**Submitting Sponsor:** ${orgProfile.name}
**Tax ID / EIN:** ${orgProfile.ein}
**Funding Agency:** ${activeProject.grantDetails.fundingAgency}
**Expected Award Request:** ${activeProject.grantDetails.amount}
**Target Submission / Deadline:** ${activeProject.grantDetails.deadline}

---

## 1. EXECUTIVE SUMMARY & ABSTRACT
${activeProject.sections.abstract || '*Draft pending AI assembly*'}

## 2. STATEMENT OF NEED & CHALLENGE INDICATORS
${activeProject.sections.statementOfNeed || '*Draft pending AI assembly*'}

## 3. PROGRAM DESIGN & MILESTONES IMPLEMENTATION
${activeProject.sections.programDesign || '*Draft pending AI assembly*'}

## 4. BUDGETS DETAIL & COST JUSTIFICATION
${activeProject.sections.budgetJustification || '*Draft pending AI assembly*'}

### Itemized Calculations
${activeProject.budgetCategories.map(b => `- **${b.item}** (${b.category}): ${b.description} — $${b.cost.toLocaleString()}`).join('\n')}

**GRAND FUNDING TOTAL REQUESTED: $${getTotalBudget().toLocaleString()}**

## 5. EVALUATION METRICS, IMPACT & SUSTAINABILITY
${activeProject.sections.evaluation || '*Draft pending AI assembly*'}
`;

    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${activeProject.grantDetails.title.replace(/\s+/g, '_')}_Proposal_Draft.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    if (!activeProject) return;
    const { jsPDF } = (window as any).jspdf;
    const doc = new jsPDF();
    let y = 20;

    doc.setFontSize(22);
    doc.setFont('Helvetica', 'bold');
    doc.text(`Proposal: ${activeProject.grantDetails.title.substring(0, 45)}`, 20, y);
    y += 12;

    doc.setFontSize(11);
    doc.setFont('Helvetica', 'normal');
    doc.text(`Sponsor Organization: ${orgProfile.name}`, 20, y);
    y += 6;
    doc.text(`EIN: ${orgProfile.ein}  |  Funding Agency: ${activeProject.grantDetails.fundingAgency}`, 20, y);
    y += 6;
    doc.text(`Amount Requested: ${activeProject.grantDetails.amount}  |  Submit Deadline: ${activeProject.grantDetails.deadline}`, 20, y);
    y += 12;

    const sectionsList = [
      { t: '1. Executive Summary', c: activeProject.sections.abstract },
      { t: '2. Statement of Need', c: activeProject.sections.statementOfNeed },
      { t: '3. Program Design', c: activeProject.sections.programDesign },
      { t: '4. Budget Justification', c: activeProject.sections.budgetJustification },
      { t: '5. Program Evaluation & KPIs', c: activeProject.sections.evaluation }
    ];

    sectionsList.forEach(s => {
      if (y > 250) { doc.addPage(); y = 20; }
      doc.setFontSize(14);
      doc.setFont('Helvetica', 'bold');
      doc.text(s.t, 20, y);
      y += 8;

      doc.setFontSize(10);
      doc.setFont('Helvetica', 'normal');
      // Format paragraphs slightly
      const textLines = doc.splitTextToSize(s.c || 'Section pending generation.', 170);
      textLines.forEach((line: string) => {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.text(line, 20, y);
        y += 5.5;
      });
      y += 8;
    });

    doc.save(`${activeProject.grantDetails.title.substring(0, 20).replace(/\s+/g, '_')}_Grant_Proposal.pdf`);
  };

  const handleExportBudgetCSV = () => {
    if (!activeProject) return;
    const headers = 'Item,Category,Description,Cost\n';
    const rows = activeProject.budgetCategories
      .map(b => `"${b.item}","${b.category}","${b.description}",${b.cost}`)
      .join('\n');
    
    const csvContent = "data:text/csv;charset=utf-8," + headers + rows;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${activeProject.grantDetails.title.substring(0, 20).replace(/\s+/g, '_')}_Budget.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Mini Title/Utility Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Project Grant Writer Studio</h2>
          <p className="text-slate-500 font-medium text-sm">Write, match, audit, and compile comprehensive funding proposals in real-time.</p>
        </div>
        <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200 text-xs font-black uppercase tracking-widest text-slate-500 items-center">
          <Building2 className="w-4 h-4 text-slate-400 mr-2 ml-2" />
          <span>Profile: {orgProfile.name.substring(0, 24)}...</span>
        </div>
      </div>

      {/* Primary Project / Workspace Navigator Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Column: Projects & Navigation Tabs */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Saved Projects selection */}
          <div className="bg-white rounded-[2rem] border border-slate-200 p-6 shadow-sm space-y-4">
            <h4 className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Active Grant Drafts</h4>
            
            {projects.length === 0 ? (
              <div className="text-center py-4 text-xs font-bold text-slate-400">
                <span>No proposals created yet.</span>
              </div>
            ) : (
              <div className="space-y-2 max-h-[220px] overflow-y-auto">
                {projects.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setActiveProject(p)}
                    className={`w-full text-left p-3.5 rounded-xl text-xs font-bold flex justify-between items-center transition-all ${activeProject?.id === p.id ? 'bg-slate-900 text-white shadow-md' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'}`}
                  >
                    <span className="truncate pr-2">{p.name || 'Untitled Grant Project'}</span>
                    <button
                      type="button" 
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteProjectFromDb(p.id);
                      }}
                      className="text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={handleCreateManualProject}
              className="w-full py-3 border-2 border-dashed border-slate-200 hover:border-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-700 transition-colors flex items-center justify-center space-x-2"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New Blank Project</span>
            </button>
          </div>

          {/* Module Navigation Tabs */}
          <div className="bg-white rounded-[2rem] border border-slate-200 p-2 shadow-sm space-y-1">
            {[
              { id: 'profile', label: '1. Org Profile', icon: Building2 },
              { id: 'matcher', label: '2. Find Active Grants', icon: Search },
              { id: 'workspace', label: '3. Proposal Studio', icon: FileText },
              { id: 'planner', label: '4. Checklist Planner', icon: CheckSquare },
              { id: 'review', label: '5. Compile & Export', icon: Download }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                }}
                className={`w-full flex items-center space-x-3 p-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === tab.id ? 'bg-slate-100 text-slate-900 font-extrabold border-l-4 border-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-50'}`}
              >
                <tab.icon className="w-4 h-4 mr-0.5" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Column / Center workspace: Tab Specific Contents */}
        <div className="lg:col-span-3 space-y-8">
          
          {/* TAB 1: ORGANIZATION PROFILE SETUP */}
          {activeTab === 'profile' && (
            <div className="bg-white rounded-[3rem] shadow-xl p-8 border border-slate-100 space-y-8">
              <div className="flex items-center space-x-4 border-b border-slate-50 pb-6">
                <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900">Manage Applicant Profile</h3>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">This profile is injected as context when drafting proposals</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="col-span-1 space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Organization/Applicant Name</label>
                  <input
                    type="text"
                    value={orgProfile.name}
                    onChange={(e) => setOrgProfile({ ...orgProfile, name: e.target.value })}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 outline-none focus:border-slate-900 focus:bg-white transition-all text-sm"
                  />
                </div>

                <div className="col-span-1 space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Tax ID / EIN</label>
                  <input
                    type="text"
                    value={orgProfile.ein}
                    onChange={(e) => setOrgProfile({ ...orgProfile, ein: e.target.value })}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 outline-none focus:border-slate-900 focus:bg-white transition-all text-sm"
                    placeholder="e.g. 12-3456789"
                  />
                </div>

                <div className="col-span-2 space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Mission Statement</label>
                  <textarea
                    value={orgProfile.mission}
                    onChange={(e) => setOrgProfile({ ...orgProfile, mission: e.target.value })}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 outline-none focus:border-slate-900 focus:bg-white transition-all h-24 text-sm resize-none"
                  />
                </div>

                <div className="col-span-1 space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Focus Areas / Core Expertise</label>
                  <input
                    type="text"
                    value={orgProfile.focus}
                    onChange={(e) => setOrgProfile({ ...orgProfile, focus: e.target.value })}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 outline-none focus:border-slate-900 focus:bg-white transition-all text-sm"
                    placeholder="e.g. Workforce development"
                  />
                </div>

                <div className="col-span-1 space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Target Population Segment</label>
                  <input
                    type="text"
                    value={orgProfile.targetPopulation}
                    onChange={(e) => setOrgProfile({ ...orgProfile, targetPopulation: e.target.value })}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 outline-none focus:border-slate-900 focus:bg-white transition-all text-sm"
                    placeholder="e.g. Local low-income workers"
                  />
                </div>

                <div className="col-span-2 space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Past Accomplishments / Track Record</label>
                  <textarea
                    value={orgProfile.achievements}
                    onChange={(e) => setOrgProfile({ ...orgProfile, achievements: e.target.value })}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 outline-none focus:border-slate-900 focus:bg-white transition-all h-24 text-sm resize-none"
                    placeholder="Summarize past grant rewards or local community milestones achieved..."
                  />
                </div>
              </div>

              <button
                onClick={handleSaveProfile}
                className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-lg transition-all"
              >
                Save Profile Parameters
              </button>
            </div>
          )}

          {/* TAB 2: ACTIVE MATCHING & GRANT SEARCH */}
          {activeTab === 'matcher' && (
            <div className="bg-white rounded-[3rem] shadow-xl p-8 border border-slate-100 space-y-8">
              <div className="flex items-center space-x-4 border-b border-slate-50 pb-6">
                <div className="w-12 h-12 bg-slate-950 text-white rounded-2xl flex items-center justify-center">
                  <Search className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900">Grant Grounded Matcher</h3>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Perform live search on Google for active organizational grants matching your keywords</p>
                </div>
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder="Focus query (e.g., 'workforce development grant NSF', 'urban farm community grant USDA')"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearchGrants()}
                  className="w-full p-5 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 outline-none focus:border-slate-950 focus:bg-white pl-14 pr-32 transition-all text-sm"
                />
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400" />
                <button
                  onClick={handleSearchGrants}
                  disabled={isSearching}
                  className="absolute right-3 top-1/2 -translate-y-1/2 px-6 py-2.5 bg-slate-950 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-all disabled:opacity-50"
                >
                  {isSearching ? 'Searching...' : 'Search'}
                </button>
              </div>

              {isSearching && (
                <div className="flex flex-col items-center justify-center py-12 space-y-4">
                  <RefreshCw className="w-8 h-8 text-slate-500 animate-spin text-teal-600" />
                  <p className="text-xs font-black text-slate-500 uppercase tracking-widest animate-pulse">Consulting Google Search registry index...</p>
                </div>
              )}

              {!isSearching && searchResults.length > 0 && (
                <div className="space-y-6">
                  <h4 className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Discovered Funding Matches ({searchResults.length})</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {searchResults.map((grant) => (
                      <div key={grant.id} className="bg-slate-50 p-6 rounded-3xl border border-slate-100 flex flex-col justify-between hover:shadow-md transition-all">
                        <div className="space-y-3">
                          <div className="flex justify-between items-start">
                            <span className="px-2.5 py-1 bg-teal-50 text-teal-700 rounded-full font-black text-[9px] uppercase tracking-widest">{grant.fundingAgency}</span>
                            <span className="font-mono text-xs font-black text-slate-900">{grant.amount}</span>
                          </div>
                          <h4 className="text-sm font-black text-slate-900">{grant.title}</h4>
                          <p className="text-xs text-slate-500 line-clamp-3">{grant.summary}</p>
                          <div className="space-y-1">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400"><strong className="text-slate-500">Eligibility:</strong> {grant.eligibility}</p>
                            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400"><strong className="text-slate-500">Deadline:</strong> {grant.deadline}</p>
                          </div>
                        </div>

                        <div className="pt-6 flex items-center justify-between border-t border-slate-200/50 mt-4">
                          {grant.url && (
                            <a
                              href={grant.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[9px] font-black text-slate-400 hover:text-slate-700 uppercase tracking-widest underline"
                            >
                              Official Portal
                            </a>
                          )}
                          <button
                            onClick={() => handleCreateProjectFromGrant(grant)}
                            className="px-4 py-2 bg-slate-900 text-white rounded-lg text-[9.5px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-md"
                          >
                            Activate Project
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!isSearching && searchQuery && searchResults.length === 0 && (
                <div className="text-center py-12 bg-slate-50 rounded-3xl p-6 border border-slate-100 text-xs font-bold text-slate-400">
                  <Info className="w-8 h-8 mx-auto text-slate-300 mb-3" />
                  <span>No active matching grants returned or search yielded no formatted criteria. Click manual input to begin project drafts manually.</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PROPOSAL WRITING WORKSPACE */}
          {activeTab === 'workspace' && (
            <div className="space-y-8 animate-in fade-in duration-300">
              {activeProject ? (
                <div className="bg-white rounded-[3rem] shadow-xl border border-slate-200 overflow-hidden">
                  
                  {/* Proposal Header coordinates */}
                  <div className="p-8 bg-slate-950 text-white flex justify-between items-start gap-4 flex-wrap">
                    <div className="space-y-2">
                      <span className="px-2.5 py-1 bg-white/10 rounded-full font-black text-[9px] uppercase tracking-wider text-teal-400 border border-white/5">{activeProject.grantDetails.fundingAgency}</span>
                      <h3 className="text-lg font-black tracking-tight">{activeProject.name}</h3>
                      <p className="text-xs text-slate-400">Deadline: {activeProject.grantDetails.deadline || 'None'}  •  Current Requested Budget: ${getTotalBudget().toLocaleString()} </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          const guidelines = prompt("RFP / Grant Guidelines Parameters", activeProject.grantDetails.guidelines);
                          if (guidelines !== null) {
                            const updatedProj = { ...activeProject, grantDetails: { ...activeProject.grantDetails, guidelines } };
                            setActiveProject(updatedProj);
                            saveProjectToDb(updatedProj);
                          }
                        }}
                        className="px-3 py-2 bg-white/10 border border-white/5 hover:bg-white/15 rounded-xl text-[9px] font-black uppercase tracking-widest text-slate-300 transition-all"
                      >
                        Guidelines / RFP Setup
                      </button>
                    </div>
                  </div>

                  {/* Section tabs select */}
                  <div className="p-4 bg-slate-100 border-b border-slate-200 flex space-x-1 overflow-x-auto">
                    {[
                      { id: 'abstract', label: '1. Abstract' },
                      { id: 'statementOfNeed', label: '2. Need Statement' },
                      { id: 'programDesign', label: '3. Program Design' },
                      { id: 'budgetJustification', label: '4. Budget' },
                      { id: 'evaluation', label: '5. Evaluation' }
                    ].map((sec) => (
                      <button
                        key={sec.id}
                        onClick={() => setActiveSection(sec.id as any)}
                        className={`px-4 py-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeSection === sec.id ? 'bg-white text-slate-900 border border-slate-200 shadow-sm' : 'text-slate-400 hover:text-slate-700'}`}
                      >
                        {sec.label}
                      </button>
                    ))}
                  </div>

                  {/* Operational Editor Workspace */}
                  <div className="p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                    
                    {/* Left Column: Directives input and AI triggers */}
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Section Baseline Checklist</h4>
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-[11px] text-slate-600 font-bold space-y-1.5 list-disc pl-6 leading-relaxed">
                          {activeSection === 'abstract' && (
                            <>
                              <li>Persuades the reviewer on community impact within 300 words.</li>
                              <li>Contains full award amount, sponsor identity and program objectives.</li>
                            </>
                          )}
                          {activeSection === 'statementOfNeed' && (
                            <>
                              <li>Utilizes quantitative indicators, demographic data and local parameters.</li>
                              <li>Focuses on the target group as key beneficiaries of the funding.</li>
                            </>
                          )}
                          {activeSection === 'programDesign' && (
                            <>
                              <li>Details operational methodology: timeline, staff and milestones.</li>
                              <li>Establishes SMART criteria for each output objective.</li>
                            </>
                          )}
                          {activeSection === 'budgetJustification' && (
                            <>
                              <li>Narrative justifies and defines every financial cost category.</li>
                              <li>Aligned strictly with personnel hours, workshop operations and indirect supplies.</li>
                            </>
                          )}
                          {activeSection === 'evaluation' && (
                            <>
                              <li>Explains metrics, KPIs, tools, and evaluation frequency.</li>
                              <li>Guarantees program sustainability beyond the initial grant award window.</li>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Budget Tab extra: Items Editor */}
                      {activeSection === 'budgetJustification' && (
                        <div className="space-y-4 border border-slate-150 p-6 rounded-[2rem] bg-slate-50/50">
                          <h4 className="text-[10px] font-black tracking-widest text-slate-600 uppercase">Interactive Budget Itemizer</h4>
                          
                          {/* Financial Allocations list */}
                          <div className="space-y-2 max-h-[140px] overflow-y-auto">
                            {activeProject.budgetCategories.map(b => (
                              <div key={b.id} className="bg-white p-3 rounded-xl border border-slate-100 flex justify-between items-center text-xs font-bold shadow-sm">
                                <div>
                                  <span className="font-mono text-[9px] px-1.5 py-0.5 bg-slate-100 rounded text-slate-500 mr-2">{b.category}</span>
                                  <span className="text-slate-800">{b.item}</span>
                                  <p className="text-[10px] text-slate-400 font-semibold">{b.description || 'N/A'}</p>
                                </div>
                                <div className="flex items-center space-x-3">
                                  <span className="font-mono text-slate-900">${b.cost.toLocaleString()}</span>
                                  <button onClick={() => handleRemoveBudgetItem(b.id)} className="text-slate-400 hover:text-red-500 transition-colors">
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="grid grid-cols-2 gap-3 pt-2">
                            <input
                              type="text"
                              placeholder="Item Name"
                              value={newBudgetItem}
                              onChange={e => setNewBudgetItem(e.target.value)}
                              className="col-span-1 p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none"
                            />
                            <select
                              value={newBudgetCategory}
                              onChange={e => setNewBudgetCategory(e.target.value)}
                              className="col-span-1 p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none"
                            >
                              <option value="Personnel">Personnel / Staff</option>
                              <option value="Supplies">Supplies & Material</option>
                              <option value="Travel">Staff Travel</option>
                              <option value="Equipment">Major Equipment</option>
                              <option value="IndirectCost">Indirect Cost / Admin</option>
                            </select>
                            <input
                              type="text"
                              placeholder="Short justification description"
                              value={newBudgetDesc}
                              onChange={e => setNewBudgetDesc(e.target.value)}
                              className="col-span-2 p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none"
                            />
                            <input
                              type="number"
                              placeholder="Amount ($)"
                              value={newBudgetCost}
                              onChange={e => setNewBudgetCost(e.target.value)}
                              className="col-span-1 p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold font-mono outline-none"
                            />
                            <button
                              onClick={handleAddBudgetItem}
                              className="col-span-1 bg-slate-900 hover:bg-slate-850 text-white rounded-xl text-[10px] font-black uppercase tracking-widest font-sans flex items-center justify-center space-x-2 shadow-md"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add Allocation</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Directives prompts */}
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">AI Directives / Custom Context Inputs</label>
                        <textarea
                          placeholder="e.g. 'Align closely with our recent community retraining programs', 'Highlight WeVerify validation metrics', 'Mention low-income housing shortages'"
                          value={directives}
                          onChange={(e) => setDirectives(e.target.value)}
                          className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-900 outline-none focus:border-slate-950 focus:bg-white transition-all h-24 text-sm resize-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <button
                          onClick={handleDraftWithAI}
                          disabled={isGenerating}
                          className="py-4 bg-slate-950 hover:bg-slate-850 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:shadow-lg transition-all flex items-center justify-center space-x-2 disabled:opacity-55"
                        >
                          <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin text-teal-400' : ''}`} />
                          <span>{isGenerating ? 'AI Drafting...' : 'Draft with AI'}</span>
                        </button>

                        <button
                          onClick={handleAuditCompliance}
                          disabled={isAuditing || !activeProject.sections[activeSection]}
                          className="py-4 border shadow-sm hover:bg-slate-50 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center space-x-2 disabled:opacity-55"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          <span>{isAuditing ? 'Auditing...' : 'Verify RFP Rules'}</span>
                        </button>
                      </div>

                      {/* Live Alignment Score reports */}
                      {auditReports[`${activeProject.id}-${activeSection}`] && (
                        <div className="border border-emerald-100 rounded-[2rem] p-6 bg-emerald-50/20 space-y-4">
                          <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Compliance Audit Report</span>
                            <div className="flex items-center space-x-2">
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Score:</span>
                              <span className="font-mono text-sm font-black text-emerald-600">{auditReports[`${activeProject.id}-${activeSection}`].score}%</span>
                            </div>
                          </div>
                          
                          <div className="space-y-3.5">
                            {auditReports[`${activeProject.id}-${activeSection}`].findings.map((item, id) => (
                              <div key={id} className="flex gap-3 text-xs font-semibold leading-relaxed">
                                {item.status === 'success' ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                                ) : item.status === 'error' ? (
                                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                                ) : (
                                  <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                                )}
                                <div>
                                  <p className="text-slate-800 font-extrabold">{item.label}</p>
                                  <p className="text-slate-500 text-[11px] font-medium mt-0.5">{item.detail}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right Column: Markdown Editor / Live View */}
                    <div className="space-y-4 flex flex-col">
                      <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Section Draft Workspace</span>
                        <span className="font-mono text-[9px] font-black uppercase tracking-wider text-slate-400">
                          Chars: {activeProject.sections[activeSection]?.length || 0} | Words: {activeProject.sections[activeSection]?.split(/\s+/).filter(Boolean).length || 0}
                        </span>
                      </div>

                      {/* Multi tab markdown preview toggle */}
                      <div className="grid grid-cols-1 gap-4 flex-grow">
                        <textarea
                          placeholder="Draft markdown sections details here, or click 'Draft with AI' to establish high-impact prose."
                          value={activeProject.sections[activeSection]}
                          onChange={(e) => handleSectionTextEdit(e.target.value)}
                          className="w-full p-5 bg-slate-50/50 border border-slate-200 rounded-3xl font-bold text-slate-800 outline-none focus:border-slate-800 focus:bg-white transition-all h-[360px] text-sm resize-none"
                        />
                        
                        {/* Live Compiled Preview Panel below markdown text */}
                        <div className="border border-slate-150 rounded-3xl p-6 bg-slate-50/20 max-h-[220px] overflow-y-auto">
                          <span className="block text-[8px] font-black uppercase tracking-widest text-slate-400 mb-2">Live Text Styles Render</span>
                          
                          {activeProject.sections[activeSection] ? (
                            <div className="markdown-body font-sans text-xs text-slate-600 leading-relaxed font-semibold space-y-2">
                              <Markdown>{activeProject.sections[activeSection]}</Markdown>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400 italic">No text drafted yet. Complete organization profile coordinates and click generate above.</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-20 bg-white border border-slate-200 rounded-[3rem] p-8 text-xs font-bold text-slate-400">
                  <FileText className="w-12 h-12 mx-auto text-slate-300 mb-4" />
                  <p className="text-slate-500 font-extrabold text-sm mb-2">No Active Project Draft</p>
                  <span>Use 'Find Active Grants' or select an active proposal folder inside the left management panels.</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MILESTONE PLANNER & CHECKLIST */}
          {activeTab === 'planner' && (
            <div className="bg-white rounded-[3rem] shadow-xl p-8 border border-slate-100 space-y-8">
              <div className="flex items-center space-x-4 border-b border-slate-50 pb-6">
                <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center">
                  <CheckSquare className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900">Compliance & Milestone Planner</h3>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Organize administrative tasks and submit guidelines steps</p>
                </div>
              </div>

              {activeProject ? (
                <div className="space-y-6">
                  <div className="flex justify-between items-center flex-wrap gap-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Project Milestone Progress ({activeProject.checklist.filter(t => t.completed).length} of {activeProject.checklist.length} Completed)</span>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-1 max-w-[280px]">
                      <div 
                        className="bg-emerald-500 h-full transition-all duration-300" 
                        style={{ width: `${(activeProject.checklist.filter(t => t.completed).length / activeProject.checklist.length) * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-3.5">
                    {activeProject.checklist.map(task => (
                      <div 
                        key={task.id} 
                        onClick={() => handleToggleTask(task.id)}
                        className={`p-4 rounded-2xl border flex items-center justify-between text-xs font-bold cursor-pointer transition-all ${task.completed ? 'bg-emerald-50/50 border-emerald-100 text-slate-500 line-through decoration-slate-300' : 'bg-slate-50 border-slate-100 text-slate-800 hover:bg-slate-100'}`}
                      >
                        <div className="flex items-center space-x-3.5">
                          <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${task.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 bg-white'}`}>
                            {task.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                          </div>
                          <span>{task.text}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add manual checklist item */}
                  <div className="flex gap-3 pt-4 border-t border-slate-100">
                    <input
                      type="text"
                      placeholder="Add custom operational milestone (e.g., 'Gather engineering diagrams', 'Secure partner endorsement letters')"
                      value={newPlannerTask}
                      onChange={e => setNewPlannerTask(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleAddPlannerTask()}
                      className="flex-grow p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-slate-805"
                    />
                    <button
                      onClick={handleAddPlannerTask}
                      className="px-6 py-4 bg-slate-900 hover:bg-slate-855 text-white rounded-xl text-xs font-black uppercase tracking-widest font-sans flex items-center space-x-2 shadow-md"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Task</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-xs font-bold text-slate-400">
                  <span>Activate a grant proposal workspace to map out administrative milestones.</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: DRAFT COMPILE REVIEW & DOWNLOADS EXPORTS */}
          {activeTab === 'review' && (
            <div className="bg-white rounded-[3rem] shadow-xl p-8 border border-slate-100 space-y-8 animate-in fade-in duration-300">
              <div className="flex items-center space-x-4 border-b border-slate-50 pb-6">
                <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center">
                  <Download className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900">Compile & Export Dossier</h3>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Download clean structured proposal drafts, PDFs, and spreadsheet budget lines</p>
                </div>
              </div>

              {activeProject ? (
                <div className="space-y-8">
                  
                  {/* Export Options selectors row */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 text-center space-y-4">
                      <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-full flex items-center justify-center mx-auto shadow-sm">
                        <FileText className="w-5 h-5 text-indigo-500" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900 uppercase">Markdown Text</h4>
                        <p className="text-[10px] text-slate-400 mt-1">Export raw proposal structured in markup for word processors.</p>
                      </div>
                      <button
                        onClick={handleExportMarkdown}
                        className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[9.5px] font-black uppercase tracking-widest shadow"
                      >
                        Download MD
                      </button>
                    </div>

                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 text-center space-y-4">
                      <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-full flex items-center justify-center mx-auto shadow-sm">
                        <FileDown className="w-5 h-5 text-rose-500" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900 uppercase">Audit Ready PDF</h4>
                        <p className="text-[10px] text-slate-400 mt-1">Compile comprehensive document layout inside standard Portable PDF.</p>
                      </div>
                      <button
                        onClick={handleExportPDF}
                        className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[9.5px] font-black uppercase tracking-widest shadow"
                      >
                        Download PDF
                      </button>
                    </div>

                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 text-center space-y-4">
                      <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-full flex items-center justify-center mx-auto shadow-sm">
                        <Building2 className="w-5 h-5 text-emerald-500" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-slate-900 uppercase">Budget Spreadsheet</h4>
                        <p className="text-[10px] text-slate-400 mt-1">Export structured cost justifications coordinates in CSV sheet format.</p>
                      </div>
                      <button
                        onClick={handleExportBudgetCSV}
                        className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[9.5px] font-black uppercase tracking-widest shadow"
                      >
                        Download CSV Sheet
                      </button>
                    </div>
                  </div>

                  {/* Consolidated full proposal text preview */}
                  <div className="border border-slate-200 rounded-[2rem] overflow-hidden bg-slate-50/15">
                    <div className="bg-slate-900 text-white p-5 flex justify-between items-center">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Composite Proposal Print Preview</span>
                      <button
                        onClick={() => {
                          const compiled = `PROPOSAL: ${activeProject.grantDetails.title}\n\nOrganization: ${orgProfile.name}\n\nINTRUDUCTION:\n${activeProject.sections.abstract}`;
                          navigator.clipboard.writeText(compiled);
                          alert("Consolidated draft templates copied to operational clipboard.");
                        }}
                        className="flex items-center space-x-2 text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-white transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Clipboard</span>
                      </button>
                    </div>

                    <div className="p-8 space-y-8 max-h-[480px] overflow-y-auto font-sans leading-relaxed text-sm text-slate-700 font-semibold bg-white border-t border-slate-100">
                      
                      <div className="text-center pb-8 border-b space-y-2">
                        <h2 className="text-2xl font-black text-slate-950 tracking-tight uppercase">{orgProfile.name}</h2>
                        <p className="font-mono text-xs text-slate-550 uppercase tracking-widest font-extrabold">Tax ID: {orgProfile.ein}  |  Agency: {activeProject.grantDetails.fundingAgency}</p>
                        <h1 className="text-lg font-black text-slate-850 pt-2">{activeProject.grantDetails.title}</h1>
                      </div>

                      <div className="space-y-3">
                        <h3 className="text-xs font-black text-slate-900 uppercase border-l-4 border-slate-900 pl-3">1. Executive Summary & Abstract</h3>
                        <div className="markdown-body text-xs font-semibold text-slate-600 pl-4">
                          <Markdown>{activeProject.sections.abstract || '*Executive Summary draft empty. Open proposal studio tab to assemble.*'}</Markdown>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <h3 className="text-xs font-black text-slate-900 uppercase border-l-4 border-slate-900 pl-3">2. Statement of Need & Demographic Gaps</h3>
                        <div className="markdown-body text-xs font-semibold text-slate-600 pl-4">
                          <Markdown>{activeProject.sections.statementOfNeed || '*Statement of Need draft empty. Open proposal studio tab to assemble.*'}</Markdown>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <h3 className="text-xs font-black text-slate-900 uppercase border-l-4 border-slate-900 pl-3">3. Program Design, Methodology & Timeline</h3>
                        <div className="markdown-body text-xs font-semibold text-slate-600 pl-4">
                          <Markdown>{activeProject.sections.programDesign || '*Program Design draft empty. Open proposal studio tab to assemble.*'}</Markdown>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <h3 className="text-xs font-black text-slate-900 uppercase border-l-4 border-slate-900 pl-3">4. Budget detail & narrative Cost Justifications</h3>
                        <div className="markdown-body text-xs font-semibold text-slate-600 pl-4">
                          <Markdown>{activeProject.sections.budgetJustification || '*Budget narrative draft empty. Open proposal studio tab to translate.*'}</Markdown>
                        </div>
                        
                        {/* Budget summary block table */}
                        <div className="mt-4 bg-slate-50 border p-4 rounded-2xl">
                          <span className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2.5">Tabular Calculations Ledger</span>
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b text-slate-400 text-[10px] uppercase font-black tracking-wider"><th className="pb-2">Allocation Name</th><th className="pb-2">Category</th><th className="pb-2 text-right">Cost</th></tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                              {activeProject.budgetCategories.map(b => (
                                <tr key={b.id}>
                                  <td className="py-2.5">{b.item}</td>
                                  <td className="py-2.5 font-sans uppercase text-[9px] text-slate-400 tracking-wider">{b.category}</td>
                                  <td className="py-2.5 text-right font-mono">${b.cost.toLocaleString()}</td>
                                </tr>
                              ))}
                              <tr>
                                <td colSpan={2} className="py-3 font-black uppercase text-[10px] tracking-wider text-slate-900">Requested Grand Total</td>
                                <td className="py-3 text-right font-mono font-black text-slate-900">${getTotalBudget().toLocaleString()}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <h3 className="text-xs font-black text-slate-900 uppercase border-l-4 border-slate-900 pl-3">5. Evaluation criteria & long-term Sustainability indexes</h3>
                        <div className="markdown-body text-xs font-semibold text-slate-600 pl-4">
                          <Markdown>{activeProject.sections.evaluation || '*Evaluation draft empty. Open proposal studio tab to translate.*'}</Markdown>
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-xs font-bold text-slate-400">
                  <span>Activate a grant proposal workspace to review dossier compilation details.</span>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
