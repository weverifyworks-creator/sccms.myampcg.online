import { FileText, Plus, Search } from 'lucide-react';
import { Post } from '../types';

interface PostListProps {
  posts: Post[];
  selectedId: string | null;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSelect: (id: string) => void;
  onCreate: () => void;
}

export function PostList({
  posts,
  selectedId,
  searchQuery,
  onSearchChange,
  onSelect,
  onCreate
}: PostListProps) {
  const filteredPosts = posts.filter(p => 
    p.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-gray-50 border-r border-gray-200 w-80 shrink-0">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-sm font-semibold tracking-wide text-gray-500 uppercase">Contents</h1>
          <button 
            onClick={onCreate}
            className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-200 rounded-md transition-colors"
            title="New Post"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search posts..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {filteredPosts.length === 0 ? (
          <div className="text-center py-8 text-sm text-gray-500">
            No posts found.
          </div>
        ) : (
          filteredPosts.map(post => (
            <button
              key={post.id}
              onClick={() => onSelect(post.id)}
              className={`w-full flex flex-col text-left px-3 py-3 rounded-lg transition-colors ${
                selectedId === post.id 
                  ? 'bg-white border shadow-sm border-gray-200' 
                  : 'border border-transparent hover:bg-gray-100'
              }`}
            >
              <span className={`text-sm font-medium truncate mb-1 ${!post.title ? 'text-gray-400 italic' : 'text-gray-900'}`}>
                {post.title || 'Untitled Post'}
              </span>
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span className="flex items-center gap-1.5 capitalize">
                  <FileText className="w-3.5 h-3.5" />
                  {post.status}
                </span>
                <span>
                  {new Date(post.lastModified).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </span>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
