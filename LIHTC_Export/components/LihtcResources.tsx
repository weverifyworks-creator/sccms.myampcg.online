import React, { useState, useEffect } from 'react';
import { 
  ExternalLink, Globe, FileText, BookOpen, X, ShieldCheck, RefreshCw, Layers, 
  MessageSquare, ThumbsUp, PlusCircle, Pin, Search, Tag, Send, Calendar, User, 
  AlertCircle, CheckCircle2, Bookmark, Share2, Trash2, Megaphone, Filter,
  Image as ImageIcon, Upload, Eye, ZoomIn
} from 'lucide-react';

interface LihtcResourcesProps {
  onClose: () => void;
  embedUrl?: string;
}

interface ResourceTab {
  id: string;
  name: string;
  shortLabel: string;
  url: string;
  description: string;
  badge: string;
  category: string;
}

export interface PostComment {
  id: string;
  author: string;
  role: string;
  content: string;
  timestamp: string;
}

export interface CompliancePost {
  id: string;
  title: string;
  author: string;
  role: string;
  category: 'HOTMA Guidance' | 'HUD Policy' | 'State Agency' | 'MOR Audit & HQS' | 'General Notice';
  priority: 'Critical Directive' | 'Important Update' | 'Routine Notice';
  content: string;
  excerpt: string;
  timestamp: string;
  pinned?: boolean;
  likes: number;
  likedByMe?: boolean;
  comments: PostComment[];
  externalUrl?: string;
  tags: string[];
  images?: string[];
}

const RESOURCE_TABS: ResourceTab[] = [
  {
    id: 'hud-clips',
    name: 'HUD Clips Forms & Handbooks',
    shortLabel: 'HUDClips Forms',
    url: 'https://www.hud.gov/hudclips#Forms',
    description: 'Official HUD repository for housing forms, handbooks, directives, and notices.',
    badge: 'HUD.gov Official',
    category: 'Forms & Directives'
  },
  {
    id: 'hud-policies',
    name: 'HUD Partners Policies & Guidance Forms',
    shortLabel: 'HUD Policies & Guidance',
    url: 'https://www.hud.gov/hud-partners#PoliciesGuidanceForms',
    description: 'Multifamily housing policies, HOTMA compliance directives, and operational forms.',
    badge: 'Policy Portal',
    category: 'Multifamily Guidance'
  },
  {
    id: 'resource-hub',
    name: 'Subsidy & LIHTC Organizational Resource Hub',
    shortLabel: 'Subsidy Resource Hub',
    url: 'https://sites.google.com/ampcgllp.online/lihtc-resources/home',
    description: 'Internal compliance guidebook, state agency matrices, and subsidy calculator tools.',
    badge: 'Internal Library',
    category: 'Compliance Matrix'
  },
  {
    id: 'compliance-posts',
    name: 'Subsidy Compliance Bulletin Posts',
    shortLabel: 'Compliance Posts',
    url: '#posts',
    description: 'Interactive policy posts, compliance announcements, and operational Q&A updates.',
    badge: 'Bulletin Board',
    category: 'Posts & Updates'
  }
];

const INITIAL_POSTS: CompliancePost[] = [
  {
    id: 'post-1',
    title: 'HOTMA Final Rule Implementation Guidelines & Income Verification Updates',
    author: 'AMPCAP Compliance Directorate',
    role: 'Senior Compliance Auditor',
    category: 'HOTMA Guidance',
    priority: 'Critical Directive',
    content: `All property managers, compliance specialists, and intake officers must review the mandatory HOTMA (Housing Opportunities Through Modernization Act) phase-in directives under HUD Notice H 2023-10.\n\nKey Operational Changes:\n1. Asset Limitation & Passbook Savings Rate: Net family assets exceeding $50,000 must use the updated HUD passbook rate.\n2. Interim Re-certifications: Threshold increased to 10% change in adjusted annual income.\n3. Student Financial Assistance & Foster Care Exclusion guidelines updated.\n\nPlease refer to HUD Clips Handbook 4350.3 REV-1 for full form reference updates.`,
    excerpt: 'Mandatory HOTMA phase-in updates covering asset limits, interim re-certification thresholds, and passbook savings rate changes.',
    timestamp: '2026-08-01 09:30 AM',
    pinned: true,
    likes: 12,
    likedByMe: false,
    externalUrl: 'https://www.hud.gov/hud-partners#PoliciesGuidanceForms',
    tags: ['HOTMA', 'HUD 4350.3', 'Income Verification', 'Asset Limit'],
    comments: [
      {
        id: 'c1',
        author: 'Evelyn Reed',
        role: 'Site Property Manager',
        content: 'Is the $50,000 asset threshold applicable to annual recertifications starting Q3?',
        timestamp: '2026-08-01 11:15 AM'
      },
      {
        id: 'c2',
        author: 'AMPCAP Compliance Directorate',
        role: 'Senior Compliance Auditor',
        content: 'Yes Evelyn, all recertifications with effective dates on or after July 1st must adhere to the $50k threshold.',
        timestamp: '2026-08-01 01:45 PM'
      }
    ]
  },
  {
    id: 'post-2',
    title: 'Management & Occupancy Review (MOR) Pre-Audit Checklist & Form HUD-9834',
    author: 'Quality Assurance Team',
    role: 'MOR Audit Specialist',
    category: 'MOR Audit & HQS',
    priority: 'Important Update',
    content: `Preparing for an upcoming Management & Occupancy Review (MOR) by your State Housing Finance Agency or HUD Performance-Based Contract Administrator (PBCA):\n\n- Ensure Form HUD-9834 is fully populated.\n- Verify all Tenant Income Certifications (TIC) are signed within the mandatory 120-day recertification window.\n- Confirm proof of income verifications (W-2, 6 consecutive paystubs, or third-party verification) are stored in client files.`,
    excerpt: 'Essential pre-audit compliance checklist for Form HUD-9834 and annual tenant file reviews.',
    timestamp: '2026-07-28 02:00 PM',
    pinned: true,
    likes: 8,
    likedByMe: false,
    externalUrl: 'https://www.hud.gov/hudclips#Forms',
    tags: ['MOR', 'HUD-9834', 'Audit Prep', 'TIC Verification'],
    comments: []
  },
  {
    id: 'post-3',
    title: 'State Agency LIHTC Compliance Matrix & Utility Allowance Schedule',
    author: 'Subsidy Analytics Division',
    role: 'Policy Specialist',
    category: 'State Agency',
    priority: 'Routine Notice',
    content: `Updated utility allowance charts for local Public Housing Authorities (PHAs) and state LIHTC monitoring agencies have been synchronized. Remember that utility allowances must be updated annually within 90 days of the PHA effective date.`,
    excerpt: 'Annual utility allowance schedule updates for local PHAs and state LIHTC monitoring programs.',
    timestamp: '2026-07-20 10:15 AM',
    pinned: false,
    likes: 5,
    likedByMe: false,
    externalUrl: 'https://sites.google.com/ampcgllp.online/lihtc-resources/home',
    tags: ['Utility Allowance', 'LIHTC', 'PHA Matrix'],
    comments: []
  }
];

const QUICK_HUD_FORMS = [
  { code: 'HUD-50059', title: "Owner's Certification of Compliance with Tenant's Eligibility & Rent", url: 'https://www.hud.gov/hudclips#Forms', cat: 'Certification' },
  { code: 'HUD-9834', title: 'Management and Occupancy Review (MOR) Form', url: 'https://www.hud.gov/hudclips#Forms', cat: 'MOR Audit' },
  { code: 'HUD-9887/9887-A', title: 'Notice & Consent for Release of Information', url: 'https://www.hud.gov/hudclips#Forms', cat: 'Consent' },
  { code: 'HUD-27061-H', title: 'Race and Ethnic Data Reporting Form', url: 'https://www.hud.gov/hudclips#Forms', cat: 'Demographics' },
  { code: 'HUD Handbook 4350.3', title: 'Occupancy Requirements of Subsidized Multifamily Housing Programs', url: 'https://www.hud.gov/hud-partners#PoliciesGuidanceForms', cat: 'Handbook' },
  { code: 'HOTMA Guidance', title: 'Housing Opportunities Through Modernization Act (Notice H 2023-10)', url: 'https://www.hud.gov/hud-partners#PoliciesGuidanceForms', cat: 'Policy' },
];

const STORAGE_KEY = 'subsidy_compliance_posts_v1';

const LihtcResources: React.FC<LihtcResourcesProps> = ({ onClose, embedUrl }) => {
  const defaultHubUrl = embedUrl || 'https://sites.google.com/ampcgllp.online/lihtc-resources/home';
  
  const tabs = RESOURCE_TABS.map(t => t.id === 'resource-hub' ? { ...t, url: defaultHubUrl } : t);
  const [activeTabId, setActiveTabId] = useState<string>('hud-clips');
  const [iframeKey, setIframeKey] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'embedded' | 'directory'>('embedded');

  // Posts State
  const [posts, setPosts] = useState<CompliancePost[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback to initial
    }
    return INITIAL_POSTS;
  });

  // Post Filters & New Post State
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [isNewPostOpen, setIsNewPostOpen] = useState(false);
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [newCommentText, setNewCommentText] = useState('');

  // Form state for creating a post
  const [postTitle, setPostTitle] = useState('');
  const [postAuthor, setPostAuthor] = useState('');
  const [postRole, setPostRole] = useState('Compliance Specialist');
  const [postCategory, setPostCategory] = useState<CompliancePost['category']>('General Notice');
  const [postPriority, setPostPriority] = useState<CompliancePost['priority']>('Important Update');
  const [postContent, setPostContent] = useState('');
  const [postExternalUrl, setPostExternalUrl] = useState('');
  const [postTagsInput, setPostTagsInput] = useState('');
  const [postImages, setPostImages] = useState<string[]>([]);
  const [postImageUrlInput, setPostImageUrlInput] = useState<string>('');
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      files.forEach(file => {
        if (!file.type.startsWith('image/')) {
          alert('Please select a valid image file (PNG, JPG, WEBP, GIF)');
          return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            setPostImages(prev => [...prev, event.target!.result as string]);
          }
        };
        reader.readAsDataURL(file);
      });
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    if (postImageUrlInput.trim()) {
      setPostImages(prev => [...prev, postImageUrlInput.trim()]);
      setPostImageUrlInput('');
    }
  };

  const handleRemoveImage = (index: number) => {
    setPostImages(prev => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    } catch (err) {
      console.error('Failed to persist posts', err);
    }
  }, [posts]);

  const activeTab = tabs.find(t => t.id === activeTabId) || tabs[0];

  const handleRefreshIframe = () => {
    setIframeKey(prev => prev + 1);
  };

  const handleToggleLike = (postId: string) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        const liked = !p.likedByMe;
        return {
          ...p,
          likedByMe: liked,
          likes: liked ? p.likes + 1 : Math.max(0, p.likes - 1)
        };
      }
      return p;
    }));
  };

  const handleTogglePin = (postId: string) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return { ...p, pinned: !p.pinned };
      }
      return p;
    }));
  };

  const handleDeletePost = (postId: string) => {
    if (confirm('Are you sure you want to remove this compliance post?')) {
      setPosts(prev => prev.filter(p => p.id !== postId));
    }
  };

  const handleAddComment = (postId: string) => {
    if (!newCommentText.trim()) return;
    const commentObj: PostComment = {
      id: 'comm-' + Date.now(),
      author: postAuthor.trim() || 'Compliance Officer',
      role: 'Staff Member',
      content: newCommentText.trim(),
      timestamp: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })
    };

    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return {
          ...p,
          comments: [...p.comments, commentObj]
        };
      }
      return p;
    }));

    setNewCommentText('');
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) {
      alert('Please provide a title and content for the compliance post.');
      return;
    }

    const tagsArr = postTagsInput
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const newPost: CompliancePost = {
      id: 'post-' + Date.now(),
      title: postTitle.trim(),
      author: postAuthor.trim() || 'Compliance Admin',
      role: postRole.trim() || 'Compliance Officer',
      category: postCategory,
      priority: postPriority,
      content: postContent.trim(),
      excerpt: postContent.trim().length > 140 ? postContent.trim().substring(0, 140) + '...' : postContent.trim(),
      timestamp: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
      pinned: false,
      likes: 1,
      likedByMe: true,
      comments: [],
      externalUrl: postExternalUrl.trim() || undefined,
      tags: tagsArr.length > 0 ? tagsArr : [postCategory],
      images: postImages.length > 0 ? [...postImages] : undefined
    };

    setPosts(prev => [newPost, ...prev]);

    // Reset Form
    setPostTitle('');
    setPostContent('');
    setPostExternalUrl('');
    setPostTagsInput('');
    setPostImages([]);
    setPostImageUrlInput('');
    setIsNewPostOpen(false);
  };

  // Filtered Posts
  const filteredPosts = posts
    .filter(p => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = p.title.toLowerCase().includes(q);
        const matchContent = p.content.toLowerCase().includes(q);
        const matchAuthor = p.author.toLowerCase().includes(q);
        const matchTags = p.tags.some(t => t.toLowerCase().includes(q));
        return matchTitle || matchContent || matchAuthor || matchTags;
      }
      return true;
    })
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  return (
    <div style={{ width: '94vw', height: '92vh', maxWidth: '1650px' }} className="bg-white rounded-2xl shadow-2xl border-t-8 border-indigo-900 flex flex-col overflow-hidden text-slate-800">
      {/* Header */}
      <header className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center flex-shrink-0 shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-600/30 border border-indigo-400/40 rounded-xl text-indigo-300">
            <ShieldCheck className="w-6 h-6 text-indigo-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white">Subsidy Compliance Resources</h1>
              <span className="bg-indigo-500/20 text-indigo-300 text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded border border-indigo-500/30">
                HUD & LIHTC Portal
              </span>
            </div>
            <p className="text-xs text-slate-300 font-medium mt-0.5">
              Official HUD Forms Repository, Multifamily Guidance & Interactive Compliance Posts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {activeTab.id !== 'compliance-posts' && (
            <button
              onClick={() => window.open(activeTab.url, '_blank')}
              className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-all shadow"
              title="Open active link in a new browser tab"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Link in New Tab
            </button>
          )}
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors text-xl font-bold"
            aria-label="Close modal"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* Navigation Sub-Bar */}
      <div className="bg-slate-100 border-b border-slate-200 px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
        {/* Tab Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map(tab => {
            const isActive = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                onClick={() => { setActiveTabId(tab.id); if (tab.id !== 'compliance-posts') setViewMode('embedded'); }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-indigo-900 text-white shadow-md ring-2 ring-indigo-600'
                    : 'bg-white text-slate-700 hover:bg-slate-200/80 border border-slate-300'
                }`}
              >
                {tab.id === 'hud-clips' && <FileText className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-300' : 'text-slate-500'}`} />}
                {tab.id === 'hud-policies' && <BookOpen className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-300' : 'text-slate-500'}`} />}
                {tab.id === 'resource-hub' && <Globe className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-300' : 'text-slate-500'}`} />}
                {tab.id === 'compliance-posts' && <Megaphone className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-300' : 'text-amber-500'}`} />}
                <span>{tab.shortLabel}</span>
                <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono ${
                  isActive ? 'bg-indigo-800 text-indigo-200' : 'bg-slate-200 text-slate-600'
                }`}>
                  {tab.id === 'compliance-posts' ? `${posts.length} Posts` : tab.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* View Controls */}
        {activeTabId !== 'compliance-posts' ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode(viewMode === 'embedded' ? 'directory' : 'embedded')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 shadow-sm transition-all"
            >
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              {viewMode === 'embedded' ? 'Quick Form Directory' : 'Embedded Web View'}
            </button>
            {viewMode === 'embedded' && (
              <button
                onClick={handleRefreshIframe}
                className="p-1.5 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg text-slate-600 transition-all shadow-sm"
                title="Reload frame"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <button
            onClick={() => setIsNewPostOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow transition-all active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            Create Compliance Post
          </button>
        )}
      </div>

      {/* Notice Banner */}
      <div className="bg-amber-50/90 border-b border-amber-200/70 px-6 py-2 flex items-center justify-between text-xs text-amber-900 flex-shrink-0">
        <div className="flex items-center gap-2 truncate">
          <span className="font-bold uppercase tracking-wider text-[10px] bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded flex-shrink-0">Active Resource</span>
          <span className="font-semibold flex-shrink-0">{activeTab.name}:</span>
          <span className="text-amber-800 truncate">{activeTab.description}</span>
        </div>
        {activeTab.id !== 'compliance-posts' && (
          <a
            href={activeTab.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-indigo-700 hover:text-indigo-900 font-bold underline text-xs flex-shrink-0 ml-2"
          >
            Direct Link <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      {/* Content Area Rendering */}
      {activeTabId === 'compliance-posts' ? (
        /* COMPLIANCE POSTS SYSTEM */
        <div className="flex-1 overflow-y-auto bg-slate-100 p-6">
          <div className="max-w-6xl mx-auto space-y-6">
            
            {/* Top Toolbar: Search & Category Filter */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search posts, tags, or topics..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                />
              </div>

              {/* Category Pills */}
              <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
                {['All', 'HOTMA Guidance', 'HUD Policy', 'State Agency', 'MOR Audit & HQS', 'General Notice'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      categoryFilter === cat
                        ? 'bg-indigo-900 text-white shadow'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* New Post Modal */}
            {isNewPostOpen && (
              <div className="fixed inset-0 z-[6000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-2xl border-t-8 border-indigo-900 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
                  <div className="flex justify-between items-center border-b pb-3">
                    <div className="flex items-center gap-2">
                      <Megaphone className="w-5 h-5 text-indigo-600" />
                      <h3 className="font-bold text-lg text-slate-900">Publish Subsidy Compliance Post</h3>
                    </div>
                    <button onClick={() => setIsNewPostOpen(false)} className="text-slate-400 hover:text-slate-700">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleCreatePost} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Post Title *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., 2026 HUD Passbook Interest Rate Adjustment Notice"
                        value={postTitle}
                        onChange={e => setPostTitle(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Author Name</label>
                        <input
                          type="text"
                          placeholder="Your Name / Department"
                          value={postAuthor}
                          onChange={e => setPostAuthor(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Author Role</label>
                        <input
                          type="text"
                          placeholder="e.g. Compliance Officer"
                          value={postRole}
                          onChange={e => setPostRole(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Category</label>
                        <select
                          value={postCategory}
                          onChange={e => setPostCategory(e.target.value as any)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                        >
                          <option value="HOTMA Guidance">HOTMA Guidance</option>
                          <option value="HUD Policy">HUD Policy</option>
                          <option value="State Agency">State Agency</option>
                          <option value="MOR Audit & HQS">MOR Audit & HQS</option>
                          <option value="General Notice">General Notice</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Priority Level</label>
                        <select
                          value={postPriority}
                          onChange={e => setPostPriority(e.target.value as any)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                        >
                          <option value="Routine Notice">Routine Notice</option>
                          <option value="Important Update">Important Update</option>
                          <option value="Critical Directive">Critical Directive</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Post Content & Directive Details *</label>
                      <textarea
                        required
                        rows={5}
                        placeholder="Write full compliance instructions, HUD handbook references, or operational requirements..."
                        value={postContent}
                        onChange={e => setPostContent(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium leading-relaxed"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">External HUD or Reference URL</label>
                        <input
                          type="url"
                          placeholder="https://www.hud.gov/..."
                          value={postExternalUrl}
                          onChange={e => setPostExternalUrl(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Tags (Comma-separated)</label>
                        <input
                          type="text"
                          placeholder="HOTMA, Income, Handbook 4350"
                          value={postTagsInput}
                          onChange={e => setPostTagsInput(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium"
                        />
                      </div>
                    </div>

                    {/* Image Upload & Attachments Section */}
                    <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5">
                          <ImageIcon className="w-4 h-4 text-indigo-600" />
                          Compliance Post Images & Attachments
                        </label>
                        <span className="text-[10px] text-slate-500 font-medium">PNG, JPG, WEBP, GIF or Image URL</span>
                      </div>

                      {/* File Upload Drop Zone */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-white rounded-xl cursor-pointer transition-colors text-center group">
                          <Upload className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 mb-1 transition-colors" />
                          <span className="text-xs font-bold text-slate-700 group-hover:text-indigo-700">Upload Image File</span>
                          <span className="text-[10px] text-slate-400">Click or drag & drop</span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleImageFileUpload}
                            className="hidden"
                          />
                        </label>

                        {/* Image URL Input */}
                        <div className="flex flex-col justify-center space-y-1.5 bg-white p-3 rounded-xl border border-slate-200">
                          <span className="text-xs font-bold text-slate-700">Add Image URL</span>
                          <div className="flex gap-1.5">
                            <input
                              type="url"
                              placeholder="https://example.com/image.png"
                              value={postImageUrlInput}
                              onChange={e => setPostImageUrlInput(e.target.value)}
                              className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-medium"
                            />
                            <button
                              type="button"
                              onClick={handleAddImageUrl}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow transition-colors flex-shrink-0"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Uploaded Image Thumbnails Preview */}
                      {postImages.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <span className="text-[10px] font-bold text-slate-500 uppercase">Attached Images ({postImages.length}):</span>
                          <div className="flex flex-wrap gap-2">
                            {postImages.map((img, idx) => (
                              <div key={idx} className="relative group w-20 h-20 rounded-xl overflow-hidden border border-slate-300 bg-slate-200 flex-shrink-0 shadow-sm">
                                <img src={img} alt={`Attached ${idx + 1}`} className="w-full h-full object-cover" />
                                <button
                                  type="button"
                                  onClick={() => handleRemoveImage(idx)}
                                  className="absolute top-1 right-1 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded-full transition-colors shadow"
                                  title="Remove image"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end gap-3 pt-3 border-t">
                      <button
                        type="button"
                        onClick={() => setIsNewPostOpen(false)}
                        className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-200"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow"
                      >
                        Publish Post
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Posts List */}
            {filteredPosts.length === 0 ? (
              <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
                <Megaphone className="w-10 h-10 text-slate-300 mx-auto" />
                <h3 className="text-base font-bold text-slate-700">No Compliance Posts Found</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  There are no compliance posts matching your current search or category filter. Try clearing filters or create a new post.
                </p>
                <button
                  onClick={() => { setSearchQuery(''); setCategoryFilter('All'); }}
                  className="px-4 py-2 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-xl border border-indigo-200 hover:bg-indigo-100"
                >
                  Reset Search & Filters
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPosts.map(post => (
                  <article
                    key={post.id}
                    className={`bg-white rounded-2xl border transition-all shadow-sm overflow-hidden ${
                      post.pinned ? 'border-amber-300 ring-1 ring-amber-200' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {/* Post Card Header */}
                    <div className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {post.pinned && (
                            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-md border border-amber-300">
                              <Pin className="w-3 h-3 fill-amber-700 text-amber-700" /> Pinned Post
                            </span>
                          )}
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md border ${
                            post.priority === 'Critical Directive'
                              ? 'bg-rose-100 text-rose-800 border-rose-200'
                              : post.priority === 'Important Update'
                              ? 'bg-amber-100 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}>
                            {post.priority}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-800 px-2.5 py-0.5 rounded-md border border-indigo-100">
                            {post.category}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-slate-400">
                          <button
                            onClick={() => handleTogglePin(post.id)}
                            className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${
                              post.pinned ? 'text-amber-600' : 'text-slate-400'
                            }`}
                            title={post.pinned ? 'Unpin post' : 'Pin post to top'}
                          >
                            <Pin className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeletePost(post.id)}
                            className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors"
                            title="Delete post"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Post Title */}
                      <h2 className="text-base font-bold text-slate-900 leading-snug">{post.title}</h2>

                      {/* Metadata Bar */}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-indigo-600" />
                          <span className="font-bold text-slate-800">{post.author}</span>
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-mono">{post.role}</span>
                        </div>
                        <span className="text-slate-300">•</span>
                        <div className="flex items-center gap-1 text-slate-500">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{post.timestamp}</span>
                        </div>
                      </div>

                      {/* Content Body */}
                      <div className="text-xs text-slate-700 leading-relaxed space-y-2 whitespace-pre-line font-normal pt-2 bg-slate-50/70 p-4 rounded-xl border border-slate-100">
                        {post.content}
                      </div>

                      {/* Attached Images Gallery */}
                      {post.images && post.images.length > 0 && (
                        <div className="pt-2">
                          <div className={`grid gap-2.5 ${
                            post.images.length === 1 ? 'grid-cols-1' : post.images.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'
                          }`}>
                            {post.images.map((imgUrl, imgIdx) => (
                              <div
                                key={imgIdx}
                                onClick={() => setLightboxImage(imgUrl)}
                                className="relative group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-slate-100 max-h-72 flex items-center justify-center shadow-sm hover:border-indigo-400 transition-all"
                              >
                                <img
                                  src={imgUrl}
                                  alt={`Post attachment ${imgIdx + 1}`}
                                  className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-bold">
                                  <ZoomIn className="w-4 h-4" /> Expand Image
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Reference Link & Tags */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {post.tags.map((tag, idx) => (
                            <span key={idx} className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                              <Tag className="w-2.5 h-2.5 text-slate-400" /> {tag}
                            </span>
                          ))}
                        </div>

                        {post.externalUrl && (
                          <a
                            href={post.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:text-indigo-900 hover:underline"
                          >
                            Official Reference Link <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Footer Interactions */}
                    <div className="bg-slate-50 px-5 py-3 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => handleToggleLike(post.id)}
                          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                            post.likedByMe
                              ? 'bg-indigo-600 text-white shadow'
                              : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          <ThumbsUp className={`w-3.5 h-3.5 ${post.likedByMe ? 'fill-white' : ''}`} />
                          <span>{post.likes} {post.likes === 1 ? 'Helpful' : 'Helpful'}</span>
                        </button>

                        <button
                          onClick={() => setActiveCommentPostId(activeCommentPostId === post.id ? null : post.id)}
                          className="flex items-center gap-1.5 px-3 py-1 bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 rounded-lg text-xs font-bold transition-all"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                          <span>{post.comments.length} Comments</span>
                        </button>
                      </div>

                      <span className="text-[10px] font-mono text-slate-400">ID: {post.id}</span>
                    </div>

                    {/* Comments Section */}
                    {activeCommentPostId === post.id && (
                      <div className="p-5 bg-slate-100/80 border-t border-slate-200 space-y-3">
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-indigo-600" /> Discussion & Operational Clarifications
                        </h4>

                        {post.comments.length > 0 ? (
                          <div className="space-y-2">
                            {post.comments.map(c => (
                              <div key={c.id} className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-1 shadow-sm">
                                <div className="flex justify-between items-center text-slate-500">
                                  <span className="font-bold text-slate-800">{c.author} <span className="font-normal text-[10px] text-slate-400">({c.role})</span></span>
                                  <span className="text-[10px]">{c.timestamp}</span>
                                </div>
                                <p className="text-slate-700 leading-relaxed">{c.content}</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 italic">No comments yet. Start the conversation below!</p>
                        )}

                        {/* Add Comment Input */}
                        <div className="flex gap-2 pt-2">
                          <input
                            type="text"
                            placeholder="Type a clarifying question or site note..."
                            value={newCommentText}
                            onChange={e => setNewCommentText(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleAddComment(post.id)}
                            className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                          />
                          <button
                            onClick={() => handleAddComment(post.id)}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow flex items-center gap-1"
                          >
                            <Send className="w-3.5 h-3.5" /> Post
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : viewMode === 'embedded' ? (
        /* EMBEDDED IFRAME VIEW */
        <div className="flex-1 relative bg-slate-50 overflow-hidden">
          <iframe
            key={`${activeTab.id}-${iframeKey}`}
            src={activeTab.url}
            width="100%"
            height="100%"
            frameBorder="0"
            title={activeTab.name}
            className="block w-full h-full"
            allow="fullscreen"
          >
            Loading {activeTab.name}...
          </iframe>
          
          {/* Overlay notice for frame restrictions fallback */}
          <div className="absolute bottom-3 left-3 right-3 pointer-events-none flex justify-center">
            <div className="pointer-events-auto bg-slate-900/90 text-white text-xs px-4 py-2 rounded-xl shadow-xl flex items-center gap-3 border border-slate-700 backdrop-blur-sm">
              <span>If HUD.gov restricts inline browser framing, click to view directly on HUD:</span>
              <a
                href={activeTab.url}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-1 rounded-lg transition-colors flex items-center gap-1.5 shadow"
              >
                Open {activeTab.shortLabel} <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      ) : (
        /* QUICK DIRECTORY VIEW */
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
          <div className="max-w-5xl mx-auto space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                HUD Subsidized Housing Forms & Policy Quick Directory
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Direct access links to official HUD Forms, HUDClips Library, and Multifamily Compliance Handbooks.
              </p>
            </div>

            {/* Main Category Cards */}
            <div className="grid md:grid-cols-3 gap-4">
              {tabs.filter(t => t.id !== 'compliance-posts').map(tab => (
                <div key={tab.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                        {tab.category}
                      </span>
                      <span className="text-[10px] font-mono font-semibold text-slate-400">{tab.badge}</span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm mb-1">{tab.name}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed mb-4">{tab.description}</p>
                  </div>
                  <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                    <button
                      onClick={() => { setActiveTabId(tab.id); setViewMode('embedded'); }}
                      className="flex-1 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold rounded-xl transition-colors text-center"
                    >
                      Embed View
                    </button>
                    <a
                      href={tab.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1"
                    >
                      HUD Site <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Form Shortcuts Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-slate-900 text-white flex justify-between items-center">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-indigo-400" />
                  Key HUD Compliance Forms & Directives
                </h3>
                <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded">HUD Official Index</span>
              </div>
              <div className="divide-y divide-slate-100">
                {QUICK_HUD_FORMS.map((form, idx) => (
                  <div key={idx} className="p-4 hover:bg-slate-50 flex items-center justify-between gap-4 transition-colors">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                        {form.code}
                      </span>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">{form.title}</h4>
                        <span className="text-[10px] text-slate-500 font-semibold">{form.cat}</span>
                      </div>
                    </div>
                    <a
                      href={form.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex-shrink-0"
                    >
                      Access on HUD <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[7000] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-5xl max-h-[90vh] bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-700 p-3 flex flex-col items-center justify-center"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setLightboxImage(null)}
              className="absolute top-4 right-4 p-2 bg-slate-800/90 hover:bg-slate-700 text-white rounded-full transition-colors z-10 shadow-lg"
              aria-label="Close image preview"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={lightboxImage}
              alt="Compliance Attachment Preview"
              className="max-h-[80vh] max-w-full object-contain rounded-xl"
            />
            <div className="mt-3 flex items-center gap-3">
              <a
                href={lightboxImage}
                target="_blank"
                rel="noopener noreferrer"
                download="compliance-attachment"
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open / Download Image
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LihtcResources;
