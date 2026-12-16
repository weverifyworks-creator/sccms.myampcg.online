import { Post } from '../types';

const STORAGE_KEY = 'minimal_cms_posts';

export function loadPosts(): Post[] {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error('Failed to parse posts', e);
    }
  }
  return [
    {
      id: crypto.randomUUID(),
      title: 'Welcome to Your CMS',
      content: 'This is a minimal, single-screen content management system.\n\n- Create new posts using the button in the sidebar.\n- Edit your content in this plain-text editor.\n- Toggle between Draft and Published status.\n- All changes are saved locally to your browser.',
      status: 'published',
      lastModified: Date.now()
    }
  ];
}

export function savePosts(posts: Post[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
}
