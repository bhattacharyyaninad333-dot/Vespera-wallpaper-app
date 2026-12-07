import React, { useState } from 'react';
import { Check, FolderPlus, X } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import type { Wallpaper } from '../types/wallpaper';

interface CollectionPickerModalProps {
  wallpaper: Wallpaper | null;
  onClose: () => void;
}

export const CollectionPickerModal: React.FC<CollectionPickerModalProps> = ({
  wallpaper,
  onClose,
}) => {
  const { collections, createCollection, addToCollection } = useLibrary();
  const [name, setName] = useState('');
  const [addedTo, setAddedTo] = useState<string | null>(null);

  if (!wallpaper) return null;

  const handleAdd = async (collectionId: string) => {
    await addToCollection(collectionId, wallpaper);
    setAddedTo(collectionId);
    setTimeout(() => {
      setAddedTo(null);
      onClose();
    }, 650);
  };

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const id = await createCollection(name, '');
    if (id) {
      await addToCollection(id, wallpaper);
      setName('');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Save to Collection"
    >
      <div className="max-w-md w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold">Add to Collection</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close collection picker"
            className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
          <img
            src={wallpaper.thumbUrl}
            alt={wallpaper.title}
            className="w-14 h-10 rounded-lg object-cover shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate">{wallpaper.title}</p>
            <p className="text-[11px] font-mono text-zinc-500">
              {wallpaper.width} × {wallpaper.height}
            </p>
          </div>
        </div>

        <div className="space-y-2 max-h-56 overflow-y-auto">
          {collections.length === 0 ? (
            <p className="text-xs text-zinc-500 text-center py-4">
              No custom collections yet. Create one below.
            </p>
          ) : (
            collections.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => void handleAdd(col.id)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-amber-500/60 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 text-left cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold">{col.name}</p>
                  <p className="text-[11px] text-zinc-500 font-mono tabular-nums">
                    {col.itemCount} items
                  </p>
                </div>
                {addedTo === col.id && <Check className="w-4 h-4 text-emerald-500" />}
              </button>
            ))
          )}
        </div>

        <form onSubmit={(e) => void handleCreateAndAdd(e)} className="flex gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <input
            type="text"
            maxLength={80}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New collection name..."
            className="flex-1 px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-zinc-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap shrink-0"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Create & Add</span>
          </button>
        </form>
      </div>
    </div>
  );
};
