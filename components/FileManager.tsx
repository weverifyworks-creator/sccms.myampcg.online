
import React, { useState, useRef, DragEvent, ChangeEvent, useEffect, useMemo, MouseEvent as ReactMouseEvent, Dispatch, SetStateAction, KeyboardEvent } from 'react';
import { ManagedFile, Folder } from '../types';

interface FileManagerProps {
  onClose?: () => void;
  files: ManagedFile[];
  onFilesChange: (files: ManagedFile[]) => void;
  folders: Folder[];
  onFoldersChange: (folders: Folder[]) => void;
  onScheduleSigningCall?: (file: ManagedFile) => void;
  onOpenFile: (file: ManagedFile) => void;
  initialFileOrFolderId?: string | null;
}

type FileManagerItem = (Folder & { itemType: 'folder' }) | (ManagedFile & { itemType: 'file' });

const SECURE_FOLDER_ID = 'secure-review-files-folder';
const HANDBOOKS_FOLDER_ID = 'folder-handbooks-policies-manuals';
const SHARED_DRIVE_FOLDER_ID = 'google-drive-shared';
// Using the embedded folder view URL structure for the requested folder ID
// Folder ID: 1zggNK441P8L_X8v2mLliFQnpMFU1es8C
const GOOGLE_DRIVE_EMBED_URL = 'https://drive.google.com/embeddedfolderview?id=1zggNK441P8L_X8v2mLliFQnpMFU1es8C#list';

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getItemIcon = (item: FileManagerItem): string => {
  if (item.itemType === 'folder') {
      if (item.id === SECURE_FOLDER_ID) return '🛡️';
      if (item.id === HANDBOOKS_FOLDER_ID || item.name.toLowerCase().includes('handbook')) return '📚';
      return '📁';
  }
  if (item.type.startsWith('image/')) return '🖼️';
  if (item.type === 'application/pdf') return '📄';
  if (item.type.includes('document') || item.type.includes('text')) return '📝';
  if (item.type.includes('sheet') || item.type.includes('csv')) return '📊';
  return '📎';
};

type MenuItem = 
    | { label: string; action: string; icon: string; disabled?: boolean; className?: string; }
    | { type: 'divider' };

interface ContextMenuProps {
    x: number;
    y: number;
    targetItem: FileManagerItem | null;
    clipboard: { id: string; type: 'file' | 'folder' } | null;
    onAction: (action: string, item: FileManagerItem | null) => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, targetItem, onAction, clipboard }) => {
    
    const isImage = targetItem?.itemType === 'file' && (targetItem as ManagedFile).type.startsWith('image/');
    const isPdf = targetItem?.itemType === 'file' && (targetItem as ManagedFile).type === 'application/pdf';
    
    const menuItems: { background: MenuItem[], file: MenuItem[], folder: MenuItem[] } = {
        background: [ 
            { label: 'New Folder', action: 'new-folder', icon: '➕' },
            { label: 'Upload File', action: 'upload-file', icon: '⬆️' },
            { label: 'Paste', action: 'paste', icon: '📋', disabled: !clipboard }
        ],
        file: [
            { label: 'View/Edit', action: 'view', icon: '👁️', disabled: !isPdf },
            { label: 'Preview', action: 'preview', icon: '👀', disabled: !isImage },
            ...(isImage ? ([
                { type: 'divider' as const },
                { label: (targetItem as ManagedFile)?.isPublic ? 'Make Private' : 'Make Public', action: (targetItem as ManagedFile)?.isPublic ? 'make-private' : 'make-public', icon: '🌐' as const },
                { label: 'Copy Public Link', action: 'copy-public-link', icon: '🔗' as const, disabled: !(targetItem as ManagedFile)?.isPublic },
            ] as MenuItem[]) : []),
            { type: 'divider' },
            { label: 'Download', action: 'download', icon: '⬇️' },
            { label: 'Schedule Signing', action: 'schedule-signing', icon: '📞', disabled: !isPdf },
            { type: 'divider' },
            { label: 'Cut', action: 'cut', icon: '✂️' },
            { label: 'Rename', action: 'rename', icon: '✏️' },
            { label: 'Delete', action: 'delete', icon: '🗑️', className: 'text-red-600' }
        ],
        folder: [
            { label: 'Open', action: 'open', icon: '📂' },
            { type: 'divider' },
            { label: 'Cut', action: 'cut', icon: '✂️' },
            { label: 'Rename', action: 'rename', icon: '✏️' },
            { type: 'divider' },
            { label: 'Delete', action: 'delete', icon: '🗑️', className: 'text-red-600' }
        ]
    };
    
    const itemsToShow = targetItem ? menuItems[targetItem.itemType] : menuItems.background;

    return (
        <div style={{ top: y, left: x }} className="context-menu-container fixed bg-white rounded-md shadow-lg border z-[1003] py-1 w-48 animate-fade-in-fast">
            {itemsToShow.map((item, index) => {
                if ('action' in item) {
                    return (
                     <button 
                        key={item.action} 
                        onClick={() => onAction(item.action, targetItem)} 
                        disabled={item.disabled}
                        className={`flex items-center gap-3 w-full text-left px-3 py-2 text-sm text-gray-800 hover:bg-gray-100 disabled:opacity-50 disabled:bg-transparent disabled:cursor-not-allowed ${item.className || ''}`}
                    >
                        <span className="w-4 text-center">{item.icon}</span>
                        <span>{item.label}</span>
                     </button>
                    );
                } else {
                    return <div key={index} className="h-px bg-gray-200 my-1" />;
                }
            })}
        </div>
    );
};

interface ItemProps {
  item: FileManagerItem;
  clipboard: { id: string; type: 'file' | 'folder' } | null;
  dragOverFolderId: string | null;
  draggedItem: { id: string; type: 'file' | 'folder' } | null;
  handleDragStart: (e: DragEvent<HTMLElement>, id: string, type: 'file' | 'folder') => void;
  setDraggedItem: Dispatch<SetStateAction<{ id: string; type: 'file' | 'folder' } | null>>;
  handleDragEnter: (e: DragEvent<HTMLElement>, folderId: string | null) => void;
  handleDrop: (e: DragEvent<HTMLElement>, targetFolderId: string | null) => void;
  setCurrentFolderId: Dispatch<SetStateAction<string | null>>;
  handleContextMenu: (e: ReactMouseEvent, targetId: string | null, targetType: 'file' | 'folder') => void;
  onDoubleClick: (item: FileManagerItem) => void;
  isSelected: boolean;
}

const Item: React.FC<ItemProps> = ({
  item,
  clipboard,
  dragOverFolderId,
  draggedItem,
  handleDragStart,
  setDraggedItem,
  handleDragEnter,
  handleDrop,
  setCurrentFolderId,
  handleContextMenu,
  onDoubleClick,
  isSelected
}) => {
  const isCut = clipboard?.id === item.id;
  const isDropTarget =
    item.itemType === 'folder' &&
    dragOverFolderId === item.id &&
    draggedItem?.id !== item.id;

  return (
    <div
      draggable
      onDragStart={(e) => handleDragStart(e, item.id, item.itemType)}
      onDragEnd={() => setDraggedItem(null)}
      onDragEnter={(e) => item.itemType === 'folder' && handleDragEnter(e, item.id)}
      onDrop={(e) => item.itemType === 'folder' && handleDrop(e, item.id)}
      onDoubleClick={() => onDoubleClick(item)}
      onContextMenu={(e) => handleContextMenu(e, item.id, item.itemType)}
      className={`p-3 border rounded-lg flex flex-col items-center justify-center text-center cursor-pointer transition-all aspect-square hover:shadow-md
        ${isCut ? 'opacity-40 border-dashed border-gray-500' : 'border-gray-200'}
        ${isDropTarget ? 'bg-blue-200 border-blue-400' : 'bg-gray-50'}
        ${isSelected ? 'ring-2 ring-blue-500 bg-blue-100' : ''}
      `}
    >
      <span className="text-5xl">{getItemIcon(item)}</span>
      <p className="font-semibold text-gray-800 truncate w-full mt-2" title={item.name}>
        {item.itemType === 'file' && item.isPublic && <span title="Public" className="mr-1">🌐</span>}
        {item.name}
      </p>
      {item.itemType === 'file' && <p className="text-sm text-gray-500">{formatFileSize((item as ManagedFile).size)}</p>}
    </div>
  );
};

const FolderTree: React.FC<{
    folders: Folder[];
    currentFolderId: string | null;
    onSelectFolder: (id: string | null) => void;
    parentId: string | null;
    level: number;
}> = ({ folders, currentFolderId, onSelectFolder, parentId, level }) => {
    const childFolders = useMemo(() => folders.filter(f => f.parentId === parentId).sort((a,b)=>a.name.localeCompare(b.name)), [folders, parentId]);

    if (childFolders.length === 0) return null;

    return (
        <ul className={level > 0 ? "pl-4" : ""}>
            {childFolders.map(folder => (
                <li key={folder.id}>
                    <button 
                        onClick={() => onSelectFolder(folder.id)}
                        className={`w-full text-left p-1 rounded text-sm flex items-center gap-2 ${currentFolderId === folder.id ? 'bg-blue-100 font-semibold text-blue-800' : 'hover:bg-gray-100'}`}
                    >
                        <span>{folder.id === SECURE_FOLDER_ID ? '🛡️' : '📁'}</span>
                        <span className="truncate">{folder.name}</span>
                    </button>
                    <FolderTree 
                        folders={folders} 
                        currentFolderId={currentFolderId} 
                        onSelectFolder={onSelectFolder} 
                        parentId={folder.id}
                        level={level + 1}
                    />
                </li>
            ))}
        </ul>
    );
};

const PinModal: React.FC<{ onSubmit?: (pin: string) => void; onCancel: () => void; error: string; }> = ({ onSubmit, onCancel, error }) => {
    const [pin, setPin] = useState('');
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (typeof onSubmit === 'function') {
            onSubmit(pin);
        }
    };

    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center p-4 z-[1004]">
            <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-xl w-full max-w-sm text-center">
                <h3 className="text-lg font-bold text-gray-800 mb-2">PIN Required</h3>
                <p className="text-sm text-gray-600 mb-4">Enter the PIN to access contents in this secure folder.</p>
                <input
                    type="password"
                    pattern="\d*"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    className="w-40 mx-auto p-2 border rounded-md text-center text-3xl tracking-[0.5em] font-mono"
                    autoFocus
                />
                {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
                <div className="flex justify-center gap-4 mt-6">
                    <button type="button" onClick={onCancel} className="py-2 px-6 bg-gray-200 text-gray-800 rounded-md font-semibold">Cancel</button>
                    <button type="submit" className="py-2 px-6 bg-blue-600 text-white rounded-md font-semibold">Unlock</button>
                </div>
            </form>
        </div>
    );
};


const FileManager: React.FC<FileManagerProps> = ({ onClose, files, onFilesChange, folders, onFoldersChange, onScheduleSigningCall, onOpenFile, initialFileOrFolderId }) => {
  const opsFolder = useMemo(() => folders.find(f => f.name === 'AMPCGLLP Operations' && f.parentId === null), [folders]);
  const opsFolderId = useMemo(() => opsFolder?.id || null, [opsFolder]);

  const [previewFile, setPreviewFile] = useState<ManagedFile | null>(null);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(initialFileOrFolderId ? null : null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; targetId: string | null; targetType: 'file' | 'folder' | 'background' } | null>(null);
  const [creatingItem, setCreatingItem] = useState<'folder' | null>(null);
  const [newItemName, setNewItemName] = useState('');
  const [draggedItem, setDraggedItem] = useState<{ id: string; type: 'file' | 'folder' } | null>(null);
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);
  const [clipboard, setClipboard] = useState<{ id: string; type: 'file' | 'folder' } | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(initialFileOrFolderId);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const [isSecureFolderUnlocked, setIsSecureFolderUnlocked] = useState(false);
  const [showSecurePinModal, setShowSecurePinModal] = useState(false);
  const [pinError, setPinError] = useState('');
  const [uploadNotice, setUploadNotice] = useState<{ type: 'warning' | 'error'; message: string } | null>(null);
  const pendingSecureActionRef = useRef<(() => void) | null>(null);


  useEffect(() => {
    if (initialFileOrFolderId) {
        const isFolder = folders.some(f => f.id === initialFileOrFolderId);
        if (isFolder) {
            setCurrentFolderId(initialFileOrFolderId);
            setSelectedItemId(initialFileOrFolderId);
        } else {
            const item = files.find(f => f.id === initialFileOrFolderId);
            if (item) {
                setCurrentFolderId(item.parentId);
                setSelectedItemId(initialFileOrFolderId);
            }
        }
    }
  }, [initialFileOrFolderId, files, folders]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.context-menu-container')) {
        setContextMenu(null);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);
  
  const breadcrumbs = useMemo(() => {
    if (currentFolderId === SHARED_DRIVE_FOLDER_ID) {
        return [{ id: SHARED_DRIVE_FOLDER_ID, name: 'Shared Resources (Drive)', parentId: null }];
    }
    const path: Folder[] = [];
    let currentId = currentFolderId;
    while (currentId) {
      const folder = folders.find(f => f.id === currentId);
      if (folder) {
        if (folder.id === opsFolderId) {
          break;
        }
        path.unshift(folder);
        currentId = folder.parentId;
      } else { break; }
    }
    return path;
  }, [currentFolderId, folders, opsFolderId]);

  const combinedItems: FileManagerItem[] = useMemo(() => {
    if (currentFolderId === SHARED_DRIVE_FOLDER_ID) return [];
    const currentFolders = folders.filter(f => f.parentId === currentFolderId).map(f => ({ ...f, itemType: 'folder' as const }));
    const currentFiles = files.filter(f => f.parentId === currentFolderId).map(f => ({ ...f, itemType: 'file' as const }));
    return [...currentFolders.sort((a,b)=>a.name.localeCompare(b.name)), ...currentFiles.sort((a,b)=>a.name.localeCompare(b.name))];
  }, [currentFolderId, folders, files]);

  const processFiles = (fileList: FileList) => {
    const incoming = Array.from(fileList);
    const totalFiles = incoming.length;
    if (totalFiles === 0) return;

    const newFiles: ManagedFile[] = [];
    const skippedDuplicates: string[] = [];
    let processedCount = 0;

    const existingFolderKeys = new Set(
      files
        .filter((f) => f.parentId === currentFolderId)
        .map((f) => `${f.name.trim().toLowerCase()}::${f.size}`)
    );
    const existingContents = new Set(
      files.map((f) => f.content).filter((c): c is string => Boolean(c))
    );
    const batchKeys = new Set<string>();
    const batchContents = new Set<string>();

    const finalizeIfDone = () => {
      processedCount++;
      if (processedCount === totalFiles) {
        if (newFiles.length > 0) {
          onFilesChange([...files, ...newFiles]);
        }
        if (skippedDuplicates.length > 0) {
          setUploadNotice({
            type: 'warning',
            message: `Duplicate upload blocked: ${skippedDuplicates.join(', ')} already exists.`,
          });
        } else {
          setUploadNotice(null);
        }
        if (inputRef.current) {
          inputRef.current.value = '';
        }
      }
    };

    incoming.forEach((file) => {
      const fileKey = `${file.name.trim().toLowerCase()}::${file.size}`;
      if (existingFolderKeys.has(fileKey) || batchKeys.has(fileKey)) {
        skippedDuplicates.push(file.name);
        finalizeIfDone();
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const content = (reader.result as string) || '';
        if (
          existingFolderKeys.has(fileKey) ||
          batchKeys.has(fileKey) ||
          (content && (existingContents.has(content) || batchContents.has(content)))
        ) {
          skippedDuplicates.push(file.name);
        } else {
          batchKeys.add(fileKey);
          if (content) batchContents.add(content);
          newFiles.push({
            id: `file-${Date.now()}-${Math.random()}`,
            name: file.name,
            type: file.type,
            size: file.size,
            content,
            parentId: currentFolderId,
          });
        }
        finalizeIfDone();
      };
      reader.onerror = () => {
        finalizeIfDone();
      };
      reader.readAsDataURL(file);
    });
  };

  const moveItem = (itemId: string, itemType: 'file' | 'folder', targetFolderId: string | null) => {
    const sourceItem = itemType === 'file' ? files.find(f => f.id === itemId) : folders.find(f => f.id === itemId);
    const existingItem = [...files, ...folders].find(i => i.parentId === targetFolderId && i.name === sourceItem?.name && i.id !== itemId);
    if (existingItem) {
        setUploadNotice({
          type: 'error',
          message: `An item named "${sourceItem?.name}" already exists in the destination. Duplicate items are not allowed.`,
        });
        return;
    }

    if (itemType === 'folder') {
      if (itemId === targetFolderId) return; 
      let currentParentId = targetFolderId;
      while (currentParentId) {
        if (currentParentId === itemId) {
          setUploadNotice({
            type: 'error',
            message: 'Cannot move a folder into one of its own subfolders.',
          });
          return;
        }
        const parentFolder = folders.find(f => f.id === currentParentId);
        currentParentId = parentFolder ? parentFolder.parentId : null;
      }
      onFoldersChange(folders.map(f => f.id === itemId ? { ...f, parentId: targetFolderId } : f));
    } else {
      onFilesChange(files.map(f => f.id === itemId ? { ...f, parentId: targetFolderId } : f));
    }
  };

  const handleDragStart = (e: DragEvent<HTMLElement>, id: string, type: 'file' | 'folder') => {
    setDraggedItem({ id, type });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: DragEvent<HTMLElement>) => e.preventDefault();
  const handleDragEnter = (e: DragEvent<HTMLElement>, folderId: string | null) => {
    e.preventDefault();
    setDragOverFolderId(folderId);
  };
  
  const handleDrop = (e: DragEvent<HTMLElement>, targetFolderId: string | null) => {
    e.preventDefault();
    setDragOverFolderId(null);
    if (!draggedItem) return;
    moveItem(draggedItem.id, draggedItem.type, targetFolderId);
    setDraggedItem(null);
  };

  const handleContextMenu = (e: ReactMouseEvent, targetId: string | null, targetType: 'file' | 'folder' | 'background') => {
      e.preventDefault();
      e.stopPropagation();
      if (currentFolderId === SHARED_DRIVE_FOLDER_ID) return; // Disable context menu in Drive view
      setContextMenu({ x: e.pageX, y: e.pageY, targetId, targetType });
  };

  const handlePinSubmit = (pin: string) => {
    if (pin === '1234') {
        setIsSecureFolderUnlocked(true);
        setShowSecurePinModal(false);
        setPinError('');
        if (pendingSecureActionRef.current) {
            pendingSecureActionRef.current();
        }
        pendingSecureActionRef.current = null;
    } else {
        setPinError('Incorrect PIN.');
    }
  };
  
  const handleItemDoubleClick = (item: FileManagerItem) => {
    const execute = () => {
        if (item.itemType === 'folder') {
            setCurrentFolderId(item.id);
        } else {
            const fileItem = item as ManagedFile;
            if (fileItem.type === 'application/pdf') {
                onOpenFile(fileItem);
            } else if (fileItem.type.startsWith('image/')) {
                setPreviewFile(fileItem);
            } else {
                const link = document.createElement('a');
                link.href = fileItem.content;
                link.download = fileItem.name;
                link.click();
            }
        }
    };
    
    if (item.parentId === SECURE_FOLDER_ID && !isSecureFolderUnlocked) {
        pendingSecureActionRef.current = execute;
        setShowSecurePinModal(true);
        setPinError('');
    } else {
        execute();
    }
  };

  const handleMenuAction = (action: string, item: FileManagerItem | null) => {
    const executeAction = () => {
        if (!item) { // Background actions
            if (action === 'new-folder') {
                setCreatingItem('folder');
            } else if (action === 'upload-file') {
                inputRef.current?.click();
            } else if (action === 'paste' && clipboard) {
                moveItem(clipboard.id, clipboard.type, currentFolderId);
                setClipboard(null);
            }
            return;
        }

        const targetId = item.id;
        const targetType = item.itemType;

        switch (action) {
          case 'open': 
            if (targetType === 'folder') setCurrentFolderId(targetId); 
            break;
          case 'view':
            if (item.itemType === 'file' && (item as ManagedFile).type === 'application/pdf') {
              onOpenFile(item as ManagedFile);
            }
            break;
          case 'cut': 
            setClipboard({ id: targetId, type: targetType }); 
            break;
          case 'rename': 
            const newName = prompt('Enter new name:', item.name);
            if (newName && newName.trim() && newName.trim() !== item.name) {
                if (targetType === 'file') {
                    onFilesChange(files.map(f => f.id === targetId ? { ...f, name: newName } : f));
                } else {
                    onFoldersChange(folders.map(f => f.id === targetId ? { ...f, name: newName } : f));
                }
            }
            break;
          case 'delete': 
            if (window.confirm(`Are you sure you want to delete "${item.name}"? This action cannot be undone.`)) {
                if (targetType === 'file') {
                    onFilesChange(files.filter(f => f.id !== targetId));
                } else if (targetType === 'folder') {
                    const getDescendants = (folderId: string): { files: string[], folders: string[] } => {
                      let childFiles = files.filter(f => f.parentId === folderId).map(f => f.id);
                      let childFolders = folders.filter(f => f.parentId === folderId);
                      let descendantFiles = [...childFiles];
                      let descendantFolders = childFolders.map(f => f.id);
                      childFolders.forEach(folder => {
                          const descendants = getDescendants(folder.id);
                          descendantFiles.push(...descendants.files);
                          descendantFolders.push(...descendants.folders);
                      });
                      return { files: descendantFiles, folders: descendantFolders };
                    };
                    const descendants = getDescendants(targetId);
                    const foldersToDelete = [targetId, ...descendants.folders];
                    onFilesChange(files.filter(f => !descendants.files.includes(f.id)));
                    onFoldersChange(folders.filter(f => !foldersToDelete.includes(f.id)));
                }
            }
            break;
          case 'download':
            if (targetType === 'file') {
                const fileItem = item as ManagedFile;
                const link = document.createElement('a');
                link.href = fileItem.content;
                link.download = fileItem.name;
                link.click();
            }
            break;
          case 'preview':
            if (targetType === 'file') {
                const fileItem = item as ManagedFile;
                if (fileItem.type.startsWith('image/')) {
                    setPreviewFile(fileItem);
                }
            }
            break;
          case 'make-public':
            if (targetType === 'file') {
              onFilesChange(files.map(f => (f.id === targetId ? { ...f, isPublic: true } : f)));
            }
            break;
          case 'make-private':
            if (targetType === 'file') {
              onFilesChange(files.map(f => (f.id === targetId ? { ...f, isPublic: false } : f)));
            }
            break;
          case 'copy-public-link':
            if (targetType === 'file' && (item as ManagedFile).isPublic) {
              const publicUrl = new URL(`public.html?id=${item.id}`, window.location.href).href;
              navigator.clipboard.writeText(publicUrl).then(() => alert('Public link copied!'));
            }
            break;
          case 'schedule-signing':
            if (item?.itemType === 'file' && onScheduleSigningCall) {
                onScheduleSigningCall(item as ManagedFile);
            }
            break;
        }
    };
    
    setContextMenu(null);

    const protectedActions = ['view', 'preview', 'download', 'cut', 'rename', 'delete', 'schedule-signing'];
    if (item && item.parentId === SECURE_FOLDER_ID && protectedActions.includes(action) && !isSecureFolderUnlocked) {
         pendingSecureActionRef.current = executeAction;
         setShowSecurePinModal(true);
         setPinError('');
    } else {
         executeAction();
    }
  };

  const handleCreateItem = () => {
    if (creatingItem === 'folder' && newItemName.trim()) {
      const newFolder: Folder = { id: `folder-${Date.now()}`, name: newItemName.trim(), parentId: currentFolderId };
      onFoldersChange([...folders, newFolder]);
    }
    setCreatingItem(null); setNewItemName('');
  };
  
  const handleNewItemKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
        handleCreateItem();
    } else if (e.key === 'Escape') {
        setCreatingItem(null);
        setNewItemName('');
    }
  };
  
  const fullContextMenuTarget = useMemo(() => {
    if (!contextMenu || contextMenu.targetType === 'background' || !contextMenu.targetId) return null;
    const item = combinedItems.find(i => i.id === contextMenu.targetId);
    return item || null;
  }, [contextMenu, combinedItems]);

  return (
    <>
      <div className="bg-white rounded-xl shadow-lg h-full flex flex-col">
        <header className="p-4 border-b flex justify-between items-center bg-gray-50 flex-shrink-0">
          <h1 className="text-2xl font-bold text-gray-800">DOC</h1>
          {onClose && <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold">&times;</button>}
        </header>

        <nav className="p-2 border-b text-sm text-gray-600 flex items-center gap-2 bg-gray-50 flex-wrap flex-shrink-0">
          {currentFolderId === SHARED_DRIVE_FOLDER_ID ? (
              <span className="font-semibold">Shared Resources (Drive)</span>
          ) : (
              <>
                {opsFolder && (
                    <button onClick={() => setCurrentFolderId(opsFolder.id)} className="hover:underline font-semibold">{opsFolder.name}</button>
                )}
                {breadcrumbs.map(f => <React.Fragment key={f.id}><span className="text-gray-400">/</span><button onClick={() => setCurrentFolderId(f.id)} className="hover:underline">{f.name}</button></React.Fragment>)}
              </>
          )}
        </nav>
        
        <div className="flex-1 flex overflow-hidden">
            <aside className="w-64 border-r overflow-y-auto p-2 bg-gray-50 flex-shrink-0">
                {opsFolder && (
                    <>
                        <button onClick={() => setCurrentFolderId(opsFolder.id)} className={`w-full text-left p-2 rounded text-sm flex items-center gap-2 font-semibold ${currentFolderId === opsFolder.id ? 'bg-blue-100 text-blue-800' : 'hover:bg-gray-100'}`}>
                            🗄️ {opsFolder.name}
                        </button>
                        <FolderTree 
                            folders={folders} 
                            currentFolderId={currentFolderId}
                            onSelectFolder={setCurrentFolderId}
                            parentId={opsFolder.id}
                            level={1}
                        />
                    </>
                )}
                 <div className="mt-4 pt-4 border-t border-gray-300">
                     <h4 className="text-xs font-bold text-gray-500 uppercase mb-2 px-2">External Drives</h4>
                     <button 
                        onClick={() => setCurrentFolderId(SHARED_DRIVE_FOLDER_ID)} 
                        className={`w-full text-left p-2 rounded text-sm flex items-center gap-2 font-semibold ${currentFolderId === SHARED_DRIVE_FOLDER_ID ? 'bg-blue-100 text-blue-800' : 'hover:bg-gray-100'}`}
                    >
                        📁 Shared Resources
                    </button>
                 </div>
            </aside>
            <main 
                className="flex-1 overflow-y-auto p-4" 
                onContextMenu={(e) => handleContextMenu(e, null, 'background')}
                onDragEnter={(e) => handleDragEnter(e, currentFolderId)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, currentFolderId)}
            >
                {currentFolderId === SHARED_DRIVE_FOLDER_ID ? (
                    <iframe 
                        src={GOOGLE_DRIVE_EMBED_URL} 
                        className="w-full h-full border-none" 
                        title="Shared Resources Folder"
                        allow="fullscreen"
                    />
                ) : (
                    <>
                        <div className="flex justify-end items-center mb-4">
                             <button onClick={() => handleMenuAction('new-folder', null)} className="py-2 px-4 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300 text-sm">➕ New Folder</button>
                             <button onClick={() => handleMenuAction('upload-file', null)} className="ml-2 py-2 px-4 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 text-sm">⬆️ Upload File</button>
                             <input ref={inputRef} type="file" multiple className="hidden" onChange={(e) => e.target.files && processFiles(e.target.files)} />
                        </div>

                        {uploadNotice && (
                            <div className={`mb-4 px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-3 ${
                              uploadNotice.type === 'error'
                                ? 'bg-red-50 border-red-300 text-red-900'
                                : 'bg-amber-50 border-amber-300 text-amber-900'
                            }`}>
                                <span className="font-medium">{uploadNotice.message}</span>
                                <button
                                    type="button"
                                    onClick={() => setUploadNotice(null)}
                                    className="font-bold text-current opacity-70 hover:opacity-100 px-1"
                                >
                                    &times;
                                </button>
                            </div>
                        )}
                        
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                            {creatingItem === 'folder' && (
                                <div className="p-3 bg-yellow-50 border-2 border-blue-400 rounded-lg flex flex-col items-center justify-center text-center aspect-square">
                                <span className="text-5xl">📁</span>
                                <input autoFocus value={newItemName} onChange={(e) => setNewItemName(e.target.value)} onBlur={handleCreateItem} onKeyDown={handleNewItemKeyDown} className="w-full text-center bg-transparent border-b-2 border-blue-500 outline-none mt-2" placeholder="Folder Name"/>
                                </div>
                            )}
                            {combinedItems.map((item: FileManagerItem) => <Item 
                                key={item.id} 
                                item={item}
                                clipboard={clipboard}
                                dragOverFolderId={dragOverFolderId}
                                draggedItem={draggedItem}
                                handleDragStart={handleDragStart}
                                setDraggedItem={setDraggedItem}
                                handleDragEnter={handleDragEnter}
                                handleDrop={handleDrop}
                                setCurrentFolderId={setCurrentFolderId}
                                handleContextMenu={(e, id, type) => handleContextMenu(e, id, type)}
                                onDoubleClick={handleItemDoubleClick}
                                isSelected={item.id === selectedItemId}
                            />)}
                        </div>
                        {combinedItems.length === 0 && !creatingItem && <p className="text-center text-gray-500 pt-8">This folder is empty.</p>}
                    </>
                )}
            </main>
        </div>
      </div>
      
      {contextMenu && <ContextMenu x={contextMenu.x} y={contextMenu.y} targetItem={fullContextMenuTarget} onAction={(action, item) => handleMenuAction(action, item)} clipboard={clipboard} />}
      {previewFile && (
          <div className="fixed inset-0 bg-gray-900 bg-opacity-80 flex items-center justify-center p-4 z-[1002]" onClick={() => setPreviewFile(null)}>
              <div className="relative max-w-4xl max-h-[80vh] bg-white p-2 rounded-lg" onClick={e => e.stopPropagation()}>
                  <img src={previewFile.content} alt={previewFile.name} className="max-w-full max-h-full object-contain rounded-md" />
                  <button onClick={() => setPreviewFile(null)} className="absolute -top-3 -right-3 bg-white rounded-full p-1 text-2xl text-gray-800 hover:bg-gray-200 shadow-lg">&times;</button>
              </div>
          </div>
      )}
      {showSecurePinModal && <PinModal onSubmit={handlePinSubmit} onCancel={() => { setShowSecurePinModal(false); setPinError(''); pendingSecureActionRef.current = null; }} error={pinError} />}
    </>
  );
};

export default FileManager;
