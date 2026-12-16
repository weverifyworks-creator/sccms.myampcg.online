import React, { useState, useEffect } from 'react';
import { 
  ExternalLink, Globe, FileText, BookOpen, X, ShieldCheck, RefreshCw, Layers, 
  MessageSquare, ThumbsUp, PlusCircle, Pin, Search, Tag, Send, Calendar, User, 
  AlertCircle, CheckCircle2, Bookmark, Share2, Trash2, Megaphone, Filter,
  Image as ImageIcon, Upload, Eye, ZoomIn, Mail, CheckSquare, Square, Paperclip, Copy
} from 'lucide-react';
import * as emailService from '../services/emailService';
import { useData } from '../context/DataContext';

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

  // Data Context Hook
  let dataState: any = null;
  try {
    const dataContext = useData();
    dataState = dataContext?.state;
  } catch {
    // fallback if rendered outside provider
  }

  // Selection state for Topics, Resources, and Posts to send via Email
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedResourceCodes, setSelectedResourceCodes] = useState<string[]>([]);
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);

  // Email Modal state
  const [isEmailModalOpen, setIsEmailModalOpen] = useState<boolean>(false);
  const [emailRecipient, setEmailRecipient] = useState<string>('helpdesk@myampcg.online');
  const [emailSubject, setEmailSubject] = useState<string>('LIHTC Compliance Reference Dispatch');
  const [emailCustomNotes, setEmailCustomNotes] = useState<string>('');
  const [includePdfAttachment, setIncludePdfAttachment] = useState<boolean>(true);
  const [includeImageAttachments, setIncludeImageAttachments] = useState<boolean>(true);
  const [emailSendingStatus, setEmailSendingStatus] = useState<{ type: 'idle' | 'sending' | 'success' | 'error'; message: string }>({ type: 'idle', message: '' });
  const [isSendingEmail, setIsSendingEmail] = useState<boolean>(false);

  // Selection Toggles
  const toggleTopicSelection = (topicName: string) => {
    setSelectedTopics(prev => 
      prev.includes(topicName) ? prev.filter(t => t !== topicName) : [...prev, topicName]
    );
  };

  const toggleResourceSelection = (code: string) => {
    setSelectedResourceCodes(prev => 
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  const togglePostSelection = (postId: string) => {
    setSelectedPostIds(prev => 
      prev.includes(postId) ? prev.filter(id => id !== postId) : [...prev, postId]
    );
  };

  const clearAllSelections = () => {
    setSelectedTopics([]);
    setSelectedResourceCodes([]);
    setSelectedPostIds([]);
  };

  const totalSelectedCount = selectedTopics.length + selectedResourceCodes.length + selectedPostIds.length;

  const handleOpenEmailModal = () => {
    if (totalSelectedCount === 0) {
      alert('Please select at least one Topic, Resource, or Post to send via email.');
      return;
    }
    const defaultSub = `[LIHTC Reference] Selected Compliance Topics & Posts (${totalSelectedCount} Items)`;
    setEmailSubject(defaultSub);
    setEmailSendingStatus({ type: 'idle', message: '' });
    setIsEmailModalOpen(true);
  };

  const openEmailForSingleItem = (type: 'topic' | 'resource' | 'post', idOrName: string) => {
    if (type === 'topic') {
      if (!selectedTopics.includes(idOrName)) setSelectedTopics(prev => [...prev, idOrName]);
    } else if (type === 'resource') {
      if (!selectedResourceCodes.includes(idOrName)) setSelectedResourceCodes(prev => [...prev, idOrName]);
    } else if (type === 'post') {
      if (!selectedPostIds.includes(idOrName)) setSelectedPostIds(prev => [...prev, idOrName]);
    }
    setEmailSendingStatus({ type: 'idle', message: '' });
    setIsEmailModalOpen(true);
  };

  const compileReferenceEmail = () => {
    const selectedTopicsList = selectedTopics;
    const selectedResourcesList = QUICK_HUD_FORMS.filter(f => selectedResourceCodes.includes(f.code));
    const selectedTabResources = tabs.filter(t => selectedResourceCodes.includes(t.id));
    const selectedPostsList = posts.filter(p => selectedPostIds.includes(p.id));

    let plainTextBody = `LIHTC & SUBSIDY COMPLIANCE REFERENCE DISPATCH\n`;
    plainTextBody += `Date Generated: ${new Date().toLocaleString()}\n`;
    if (emailCustomNotes.trim()) {
      plainTextBody += `\nUSER NOTES:\n${emailCustomNotes.trim()}\n`;
    }

    if (selectedTopicsList.length > 0) {
      plainTextBody += `\n========================================\nSELECTED TOPICS & CATEGORIES:\n========================================\n`;
      selectedTopicsList.forEach(t => {
        plainTextBody += `- Topic Category: ${t}\n`;
      });
    }

    if (selectedResourcesList.length > 0 || selectedTabResources.length > 0) {
      plainTextBody += `\n========================================\nSELECTED HUD RESOURCES & HANDBOOKS:\n========================================\n`;
      selectedTabResources.forEach(tr => {
        plainTextBody += `- ${tr.name} (${tr.category})\n  URL: ${tr.url}\n  Description: ${tr.description}\n\n`;
      });
      selectedResourcesList.forEach(r => {
        plainTextBody += `- ${r.code}: ${r.title} [Category: ${r.cat}]\n  URL: ${r.url}\n\n`;
      });
    }

    if (selectedPostsList.length > 0) {
      plainTextBody += `\n========================================\nSELECTED COMPLIANCE BULLETIN POSTS:\n========================================\n`;
      selectedPostsList.forEach(p => {
        plainTextBody += `POST TITLE: ${p.title}\n`;
        plainTextBody += `Author: ${p.author} (${p.role}) | Date: ${p.timestamp}\n`;
        plainTextBody += `Category: ${p.category} | Priority: ${p.priority}\n`;
        if (p.tags && p.tags.length > 0) plainTextBody += `Tags: ${p.tags.join(', ')}\n`;
        if (p.externalUrl) plainTextBody += `Reference Link: ${p.externalUrl}\n`;
        plainTextBody += `\nCONTENT:\n${p.content}\n`;
        if (p.comments && p.comments.length > 0) {
          plainTextBody += `\nDISCUSSIONS (${p.comments.length}):\n`;
          p.comments.forEach(c => {
            plainTextBody += `  * ${c.author} (${c.timestamp}): ${c.content}\n`;
          });
        }
        plainTextBody += `\n----------------------------------------\n`;
      });
    }

    return plainTextBody;
  };

  const compileReferenceHtml = () => {
    const selectedTopicsList = selectedTopics;
    const selectedResourcesList = QUICK_HUD_FORMS.filter(f => selectedResourceCodes.includes(f.code));
    const selectedTabResources = tabs.filter(t => selectedResourceCodes.includes(t.id));
    const selectedPostsList = posts.filter(p => selectedPostIds.includes(p.id));

    let html = `<div style="font-family: Arial, sans-serif; font-size: 14px; color: #1e293b; max-width: 680px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">`;
    html += `<div style="background-color: #1e1b4b; color: #ffffff; padding: 20px; text-align: center;">
      <h2 style="margin: 0; font-size: 18px;">AMPCG Subsidized Housing & LIHTC Compliance Reference</h2>
      <p style="margin: 5px 0 0; font-size: 12px; color: #c7d2fe;">Dispatched Reference Topics, Handbooks & Bulletin Posts</p>
    </div>`;

    html += `<div style="padding: 20px;">`;

    if (emailCustomNotes.trim()) {
      html += `<div style="background-color: #f8fafc; border-left: 4px solid #4f46e5; padding: 12px; margin-bottom: 20px; border-radius: 4px;">
        <strong style="color: #4f46e5; font-size: 12px; text-transform: uppercase;">Note from Sender:</strong>
        <p style="margin: 6px 0 0; font-size: 13px; color: #334155;">${emailCustomNotes.trim().replace(/\n/g, '<br>')}</p>
      </div>`;
    }

    if (selectedTopicsList.length > 0) {
      html += `<div style="margin-bottom: 20px;">
        <h3 style="font-size: 14px; color: #1e1b4b; border-bottom: 2px solid #e0e7ff; padding-bottom: 6px; margin-bottom: 10px;">📌 Selected Topics & Categories</h3>
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">`;
      selectedTopicsList.forEach(t => {
        html += `<span style="background-color: #e0e7ff; color: #3730a3; font-weight: bold; font-size: 12px; padding: 4px 10px; border-radius: 16px; display: inline-block; margin-right: 6px; margin-bottom: 6px;">${t}</span>`;
      });
      html += `</div></div>`;
    }

    if (selectedResourcesList.length > 0 || selectedTabResources.length > 0) {
      html += `<div style="margin-bottom: 20px;">
        <h3 style="font-size: 14px; color: #1e1b4b; border-bottom: 2px solid #e0e7ff; padding-bottom: 6px; margin-bottom: 10px;">📂 Official HUD Handbooks & Resources</h3>
        <ul style="padding-left: 18px; margin: 0; line-height: 1.6;">`;
      selectedTabResources.forEach(tr => {
        html += `<li style="margin-bottom: 8px;">
          <strong>${tr.name}</strong> (${tr.category})<br>
          <span style="font-size: 12px; color: #64748b;">${tr.description}</span><br>
          <a href="${tr.url}" style="color: #4f46e5; font-weight: bold; text-decoration: none;" target="_blank">Access Resource &rarr;</a>
        </li>`;
      });
      selectedResourcesList.forEach(r => {
        html += `<li style="margin-bottom: 8px;">
          <strong style="color: #3730a3;">[${r.code}]</strong> <strong>${r.title}</strong> <span style="font-size: 11px; color: #64748b;">(${r.cat})</span><br>
          <a href="${r.url}" style="color: #4f46e5; font-weight: bold; text-decoration: none;" target="_blank">View HUD Form ${r.code} &rarr;</a>
        </li>`;
      });
      html += `</ul></div>`;
    }

    if (selectedPostsList.length > 0) {
      html += `<div style="margin-bottom: 20px;">
        <h3 style="font-size: 14px; color: #1e1b4b; border-bottom: 2px solid #e0e7ff; padding-bottom: 6px; margin-bottom: 10px;">📢 Compliance Bulletin Posts (${selectedPostsList.length})</h3>`;
      selectedPostsList.forEach(p => {
        html += `<div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin-bottom: 12px;">
          <div style="font-size: 11px; color: #64748b; font-weight: bold; text-transform: uppercase; margin-bottom: 4px;">${p.category} &bull; <span style="color: #b91c1c;">${p.priority}</span></div>
          <h4 style="margin: 0 0 6px; font-size: 15px; color: #0f172a;">${p.title}</h4>
          <div style="font-size: 11px; color: #64748b; margin-bottom: 10px;">By ${p.author} (${p.role}) on ${p.timestamp}</div>
          <div style="font-size: 13px; color: #334155; line-height: 1.5; white-space: pre-wrap; margin-bottom: 10px;">${p.content}</div>`;
        if (p.externalUrl) {
          html += `<div style="margin-top: 8px;"><a href="${p.externalUrl}" style="color: #4f46e5; font-weight: bold; font-size: 12px; text-decoration: none;" target="_blank">🔗 Official Reference URL &rarr;</a></div>`;
        }
        html += `</div>`;
      });
      html += `</div>`;
    }

    html += `<div style="border-top: 1px solid #e2e8f0; padding-top: 15px; font-size: 11px; color: #94a3b8; text-align: center;">
      AMPCG LLP Client Support & Compliance Directorate &bull; <a href="https://www.ampcgfoundation.org" style="color: #4f46e5;">www.ampcgfoundation.org</a>
    </div></div></div>`;

    return html;
  };

  const handleSendReferenceEmail = async () => {
    if (!emailRecipient.trim()) {
      setEmailSendingStatus({ type: 'error', message: 'Please enter a valid recipient email address.' });
      return;
    }

    setIsSendingEmail(true);
    setEmailSendingStatus({ type: 'sending', message: 'Dispatching selected compliance references via email...' });

    const plainTextBody = compileReferenceEmail();
    const htmlBodyContent = compileReferenceHtml();

    const attachmentsList: Array<{ filename: string; content: string; mimeType: string }> = [];

    if (includePdfAttachment) {
      try {
        const base64Txt = btoa(unescape(encodeURIComponent(plainTextBody)));
        attachmentsList.push({
          filename: `LIHTC_Compliance_References_${Date.now()}.txt`,
          content: base64Txt,
          mimeType: 'text/plain'
        });
      } catch (e) {
        console.warn("Failed to encode text attachment:", e);
      }
    }

    if (includeImageAttachments) {
      const selectedPostsList = posts.filter(p => selectedPostIds.includes(p.id));
      selectedPostsList.forEach((p, pIdx) => {
        if (p.images && p.images.length > 0) {
          p.images.forEach((imgStr, imgIdx) => {
            let cleanBase64 = imgStr;
            let mime = 'image/png';
            if (imgStr.startsWith('data:')) {
              const parts = imgStr.split(';base64,');
              if (parts.length === 2) {
                mime = parts[0].replace('data:', '');
                cleanBase64 = parts[1];
              }
            }
            if (cleanBase64.length > 10 && !cleanBase64.startsWith('http')) {
              attachmentsList.push({
                filename: `Post_${pIdx + 1}_Attachment_${imgIdx + 1}.${mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : 'png'}`,
                content: cleanBase64,
                mimeType: mime
              });
            }
          });
        }
      });
    }

    const targetEndpoint = dataState?.emailServiceEndpoint || '/api/email/send';

    try {
      const result = await emailService.sendEmail(targetEndpoint, {
        to: emailRecipient.trim(),
        bcc: dataState?.emailBccAddress || 'helpdesk@myampcg.online',
        replyTo: 'helpdesk@myampcg.online',
        subject: emailSubject,
        body: plainTextBody,
        htmlBody: htmlBodyContent,
        attachments: attachmentsList.length > 0 ? attachmentsList : undefined,
      });

      setIsSendingEmail(false);

      if (result.success) {
        setEmailSendingStatus({
          type: 'success',
          message: `✓ Selected references successfully sent to ${emailRecipient.trim()}!`
        });
      } else {
        setEmailSendingStatus({
          type: 'error',
          message: `Failed to send email: ${result.message}`
        });
      }
    } catch (err: any) {
      setIsSendingEmail(false);
      setEmailSendingStatus({
        type: 'error',
        message: `Email dispatch error: ${err?.message || 'Network exception'}`
      });
    }
  };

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

              {/* Category Pills & Email Reference Selection */}
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                {['All', 'HOTMA Guidance', 'HUD Policy', 'State Agency', 'MOR Audit & HQS', 'General Notice'].map(cat => {
                  const isSelectedTopic = selectedTopics.includes(cat);
                  return (
                    <div key={cat} className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 p-1 rounded-xl">
                      <button
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                          categoryFilter === cat
                            ? 'bg-indigo-900 text-white shadow'
                            : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                      {cat !== 'All' && (
                        <button
                          onClick={() => toggleTopicSelection(cat)}
                          className={`p-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                            isSelectedTopic
                              ? 'bg-emerald-600 text-white shadow-sm'
                              : 'bg-white text-slate-500 hover:bg-slate-200 border border-slate-300'
                          }`}
                          title={isSelectedTopic ? 'Deselect topic reference' : 'Select topic for email reference'}
                        >
                          {isSelectedTopic ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                  );
                })}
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

                        {/* Email Reference Buttons */}
                        <button
                          onClick={() => togglePostSelection(post.id)}
                          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                            selectedPostIds.includes(post.id)
                              ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-400'
                              : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                          }`}
                          title={selectedPostIds.includes(post.id) ? 'Deselect post reference' : 'Select post for email reference'}
                        >
                          {selectedPostIds.includes(post.id) ? (
                            <>
                              <CheckSquare className="w-3.5 h-3.5" />
                              <span>Selected</span>
                            </>
                          ) : (
                            <>
                              <Square className="w-3.5 h-3.5 text-slate-400" />
                              <span>Select for Email</span>
                            </>
                          )}
                        </button>

                        <button
                          onClick={() => openEmailForSingleItem('post', post.id)}
                          className="flex items-center gap-1.5 px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold transition-all"
                          title="Send this post as email reference"
                        >
                          <Mail className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Email Reference</span>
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
              {tabs.filter(t => t.id !== 'compliance-posts').map(tab => {
                const isSelectedRes = selectedResourceCodes.includes(tab.id);
                return (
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
                    <div className="flex flex-col gap-2 pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => { setActiveTabId(tab.id); setViewMode('embedded'); }}
                          className="flex-1 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold rounded-xl transition-colors text-center"
                        >
                          Embed View
                        </button>
                        <a
                          href={tab.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1"
                        >
                          HUD Site <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleResourceSelection(tab.id)}
                          className={`flex-1 py-1.5 px-3 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 border ${
                            isSelectedRes
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {isSelectedRes ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                          <span>{isSelectedRes ? 'Selected Reference' : 'Select for Email'}</span>
                        </button>
                        <button
                          onClick={() => openEmailForSingleItem('resource', tab.id)}
                          className="py-1.5 px-2.5 bg-indigo-100 hover:bg-indigo-200 text-indigo-800 text-xs font-bold rounded-xl transition-colors flex items-center gap-1"
                          title="Email resource as reference"
                        >
                          <Mail className="w-3.5 h-3.5" /> Email
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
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
                {QUICK_HUD_FORMS.map((form, idx) => {
                  const isSelectedRes = selectedResourceCodes.includes(form.code);
                  return (
                    <div key={idx} className="p-4 hover:bg-slate-50 flex flex-wrap items-center justify-between gap-4 transition-colors">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => toggleResourceSelection(form.code)}
                          className={`p-1.5 rounded-lg border transition-colors ${
                            isSelectedRes ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white border-slate-300 text-slate-400 hover:text-slate-600'
                          }`}
                          title={isSelectedRes ? 'Deselect resource' : 'Select resource for email reference'}
                        >
                          {isSelectedRes ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                        </button>
                        <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                          {form.code}
                        </span>
                        <div>
                          <h4 className="text-xs font-bold text-slate-800">{form.title}</h4>
                          <span className="text-[10px] text-slate-500 font-semibold">{form.cat}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEmailForSingleItem('resource', form.code)}
                          className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition-colors"
                          title="Send this HUD form reference via email"
                        >
                          <Mail className="w-3.5 h-3.5" /> Email Reference
                        </button>
                        <a
                          href={form.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex-shrink-0"
                        >
                          Access on HUD <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Selection Bar */}
      {totalSelectedCount > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[5000] bg-slate-900/95 text-white backdrop-blur-md px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex flex-wrap items-center gap-4 animate-in slide-in-from-bottom-5">
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Selected References ({totalSelectedCount}):</span>
            <span className="text-indigo-300 font-mono">
              {selectedTopics.length > 0 && `${selectedTopics.length} Topics `}
              {selectedResourceCodes.length > 0 && `${selectedResourceCodes.length} Resources `}
              {selectedPostIds.length > 0 && `${selectedPostIds.length} Posts`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenEmailModal}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center gap-1.5 active:scale-95"
            >
              <Mail className="w-4 h-4" /> Send Selected via Email
            </button>
            <button
              onClick={clearAllSelections}
              className="p-1.5 text-slate-400 hover:text-rose-300 hover:bg-slate-800 rounded-lg transition-colors text-xs font-bold"
              title="Clear selected references"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Email Reference Composer Modal */}
      {isEmailModalOpen && (
        <div className="fixed inset-0 z-[6500] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border-t-8 border-indigo-900 w-full max-w-3xl max-h-[92vh] overflow-y-auto p-6 space-y-5">
            {/* Modal Header */}
            <div className="flex justify-between items-center border-b pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-100 text-indigo-700 rounded-xl">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900">Email Selected Compliance References & Attachments</h3>
                  <p className="text-xs text-slate-500">Dispatch selected topics, HUD handbooks, and posts directly via email</p>
                </div>
              </div>
              <button onClick={() => setIsEmailModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Recipients & Subject */}
            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Recipient Email (To:)</label>
                  <input
                    type="email"
                    value={emailRecipient}
                    onChange={e => setEmailRecipient(e.target.value)}
                    placeholder="helpdesk@myampcg.online"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Subject Line</label>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={e => setEmailSubject(e.target.value)}
                    placeholder="LIHTC Compliance References"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Personal Message / Note (Optional)</label>
                <textarea
                  rows={2}
                  value={emailCustomNotes}
                  onChange={e => setEmailCustomNotes(e.target.value)}
                  placeholder="e.g. Please review these HOTMA compliance guidelines and HUD 4350.3 handbook references..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 font-medium bg-white resize-none"
                />
              </div>
            </div>

            {/* Included Reference Badges */}
            <div className="space-y-2 border border-slate-200 rounded-xl p-4 bg-white">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-indigo-600" /> Included Items ({totalSelectedCount})
                </span>
                <button
                  type="button"
                  onClick={clearAllSelections}
                  className="text-[11px] font-bold text-rose-600 hover:underline"
                >
                  Clear All
                </button>
              </div>

              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-2 bg-slate-50 rounded-lg border border-slate-100">
                {selectedTopics.map(t => (
                  <span key={t} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-100 text-indigo-900 text-xs font-bold rounded-lg border border-indigo-200">
                    <span>📌 Topic: {t}</span>
                    <button type="button" onClick={() => toggleTopicSelection(t)} className="text-indigo-600 hover:text-rose-600 font-bold ml-1">&times;</button>
                  </span>
                ))}

                {selectedResourceCodes.map(code => {
                  const formObj = QUICK_HUD_FORMS.find(f => f.code === code);
                  const tabObj = tabs.find(t => t.id === code);
                  const label = formObj ? `${formObj.code} - ${formObj.title}` : tabObj ? tabObj.name : code;
                  return (
                    <span key={code} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-100 text-emerald-900 text-xs font-bold rounded-lg border border-emerald-200">
                      <span>📂 Resource: {label}</span>
                      <button type="button" onClick={() => toggleResourceSelection(code)} className="text-emerald-700 hover:text-rose-600 font-bold ml-1">&times;</button>
                    </span>
                  );
                })}

                {selectedPostIds.map(id => {
                  const postObj = posts.find(p => p.id === id);
                  return (
                    <span key={id} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-100 text-amber-900 text-xs font-bold rounded-lg border border-amber-200">
                      <span>📢 Post: {postObj ? postObj.title : id}</span>
                      <button type="button" onClick={() => togglePostSelection(id)} className="text-amber-800 hover:text-rose-600 font-bold ml-1">&times;</button>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Attachments Controls */}
            <div className="space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <span className="font-bold text-slate-700 uppercase tracking-wider block mb-1">Email Attachment Options</span>
              <label className="flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includePdfAttachment}
                  onChange={e => setIncludePdfAttachment(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <Paperclip className="w-3.5 h-3.5 text-indigo-600" />
                <span>Attach structured reference text file (LIHTC_Compliance_References.txt)</span>
              </label>

              <label className="flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeImageAttachments}
                  onChange={e => setIncludeImageAttachments(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                <span>Attach image files from selected posts ({
                  posts.filter(p => selectedPostIds.includes(p.id) && p.images && p.images.length > 0)
                    .reduce((acc, curr) => acc + (curr.images?.length || 0), 0)
                } post images attached)</span>
              </label>
            </div>

            {/* Email HTML Preview */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 uppercase">Compiled Email Body Preview</label>
              <div
                className="p-4 bg-white rounded-xl border border-slate-200 max-h-44 overflow-y-auto text-xs shadow-inner"
                dangerouslySetInnerHTML={{ __html: compileReferenceHtml() }}
              />
            </div>

            {/* Status Message */}
            {emailSendingStatus.message && (
              <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                emailSendingStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' :
                emailSendingStatus.type === 'error' ? 'bg-rose-50 text-rose-800 border border-rose-200' :
                'bg-indigo-50 text-indigo-800 border border-indigo-200'
              }`}>
                {emailSendingStatus.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                {emailSendingStatus.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-600" />}
                {emailSendingStatus.type === 'sending' && <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin" />}
                <span>{emailSendingStatus.message}</span>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-3 border-t">
              <button
                type="button"
                onClick={() => setIsEmailModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSendingEmail || totalSelectedCount === 0 || !emailRecipient.trim()}
                onClick={handleSendReferenceEmail}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow flex items-center gap-2 transition-all disabled:opacity-50 active:scale-95"
              >
                {isSendingEmail ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Dispatched Reference Email...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> Send Reference Email
                  </>
                )}
              </button>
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
