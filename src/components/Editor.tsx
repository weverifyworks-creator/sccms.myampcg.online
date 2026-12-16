import { useEffect, useState } from 'react';
import { Trash2, Save, Clock, CheckCircle2 } from 'lucide-react';
import { Post } from '../types';

interface EditorProps {
  post: Post;
  onSave: (post: Post) => void;
  onDelete: (id: string) => void;
}

export function Editor({ post, onSave, onDelete }: EditorProps) {
  const [draft, setDraft] = useState<Post>(post);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setDraft(post);
  }, [post.id]);

  const handleSave = () => {
    setIsSaving(true);
    onSave({ ...draft, lastModified: Date.now() });
    setTimeout(() => setIsSaving(false), 500); // Visual UI feedback
  };

  const hasChanges = draft.title !== post.title || 
                     draft.content !== post.content || 
                     draft.status !== post.status;

  return (
    <div className="flex-1 flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-8 py-5 border-b border-gray-100 shrink-0">
        <div className="flex items-center gap-4 text-sm">
          <select
            value={draft.status}
            onChange={(e) => setDraft({ ...draft, status: e.target.value as any })}
            className="bg-gray-50 border border-gray-200 text-gray-700 py-1.5 px-3 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
          <span className="text-gray-400 flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            Last edited {new Date(post.lastModified).toLocaleString()}
          </span>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={() => onDelete(post.id)}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
            title="Delete Post"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          
          <button
            onClick={handleSave}
            disabled={!hasChanges && !isSaving}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
              isSaving 
                ? 'bg-green-500 text-white' 
                : hasChanges 
                  ? 'bg-blue-600 text-white hover:bg-blue-700' 
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            {isSaving ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {isSaving ? 'Saved' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-8 py-10">
        <div className="max-w-4xl w-full mx-auto h-full flex flex-col">
          <input
            type="text"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            placeholder="Post Title"
            className="w-full text-4xl font-bold text-gray-900 placeholder-gray-300 border-none focus:outline-none focus:ring-0 bg-transparent mb-8 shrink-0"
          />
          
          <textarea
            value={draft.content}
            onChange={(e) => setDraft({ ...draft, content: e.target.value })}
            placeholder="Write your content here..."
            className="flex-1 w-full resize-none text-lg text-gray-700 leading-relaxed placeholder-gray-300 border-none focus:outline-none focus:ring-0 bg-transparent font-sans pb-10"
          />
        </div>
      </div>
    </div>
  );
}
