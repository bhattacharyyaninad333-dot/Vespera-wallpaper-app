import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { DeviceType, HistoryEntry, UserCollection, UserProfile, Wallpaper } from '../types/wallpaper';

interface LibraryContextValue {
  user: User | null;
  authReady: boolean;
  isVerified: boolean;
  profile: UserProfile;
  favorites: Wallpaper[];
  collections: UserCollection[];
  history: HistoryEntry[];
  reportedIds: string[];
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  updatePreferences: (prefs: Partial<Pick<UserProfile, 'preferredDevice' | 'preferredResolution'>>) => Promise<void>;
  isFavorite: (wallpaperId: string) => boolean;
  toggleFavorite: (wallpaper: Wallpaper) => Promise<void>;
  createCollection: (name: string, description: string) => Promise<string | null>;
  deleteCollection: (collectionId: string) => Promise<void>;
  addToCollection: (collectionId: string, wallpaper: Wallpaper) => Promise<void>;
  removeFromCollection: (collectionId: string, itemId: string) => Promise<void>;
  getCollectionItems: (collectionId: string) => Promise<Wallpaper[]>;
  recordHistory: (entryType: 'view' | 'download', wallpaper: Wallpaper, requestedResolution?: string, format?: string) => Promise<void>;
  submitReport: (wallpaper: Wallpaper, reason: string, details: string) => Promise<void>;
  clearLocalHistory: () => void;
}

const DEFAULT_PROFILE: UserProfile = {
  uid: 'guest',
  displayName: 'Guest Curator',
  preferredDevice: 'desktop',
  preferredResolution: '3840x2160',
  theme: 'dark',
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || `id_${Date.now()}`;
}

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('vespera_theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('vespera_profile');
      return saved ? { ...DEFAULT_PROFILE, ...JSON.parse(saved) } : DEFAULT_PROFILE;
    } catch {
      return DEFAULT_PROFILE;
    }
  });

  const [favorites, setFavorites] = useState<Wallpaper[]>(() => {
    try {
      const saved = localStorage.getItem('vespera_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [collections, setCollections] = useState<UserCollection[]>(() => {
    try {
      const saved = localStorage.getItem('vespera_collections');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [localCollectionItems, setLocalCollectionItems] = useState<Record<string, Wallpaper[]>>(() => {
    try {
      const saved = localStorage.getItem('vespera_collection_items');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem('vespera_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [reportedIds, setReportedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('vespera_reported');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const isVerified = Boolean(user && user.emailVerified);

  // Sync HTML class for Tailwind dark variant
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('vespera_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Ensure Firestore user profile exists and subscribe to cloud Favorites, Collections, and History when verified
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    const uid = user.uid;

    const ensureProfile = async () => {
      const profilePath = `users/${uid}`;
      try {
        const snap = await getDoc(doc(db, 'users', uid));
        if (!snap.exists()) {
          const initial: Record<string, unknown> = {
            uid,
            displayName: (user.displayName || user.email?.split('@')[0] || 'Vespera Member').slice(0, 100),
            preferredDevice: profile.preferredDevice,
            preferredResolution: profile.preferredResolution,
            theme,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'users', uid), initial);
        } else {
          const data = snap.data();
          setProfile({
            uid,
            displayName: String(data.displayName || 'Vespera Member'),
            preferredDevice: (data.preferredDevice || 'desktop') as DeviceType,
            preferredResolution: String(data.preferredResolution || '3840x2160'),
            theme: data.theme === 'light' ? 'light' : 'dark',
          });
          if (data.theme === 'light' || data.theme === 'dark') {
            setTheme(data.theme);
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, profilePath);
      }
    };

    void ensureProfile();

    const favPath = `users/${uid}/favorites`;
    const favQ = query(collection(db, favPath), where('userId', '==', uid), orderBy('createdAt', 'desc'), limit(100));
    const unsubFav = onSnapshot(
      favQ,
      (snap) => {
        const list: Wallpaper[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.wallpaperId),
            title: String(data.title),
            description: '',
            thumbUrl: String(data.thumbUrl),
            fullUrl: String(data.fullUrl),
            width: Number(data.width),
            height: Number(data.height),
            aspectRatio: String(data.aspectRatio),
            orientation: (data.orientation || 'landscape') as Wallpaper['orientation'],
            fileSizeBytes: 0,
            format: String(data.format || 'jpeg'),
            category: String(data.category || 'nature'),
            subcategory: '',
            tags: [],
            photographer: String(data.photographer || 'Creator'),
            source: (data.source || 'Wikimedia Commons') as Wallpaper['source'],
            sourceUrl: String(data.sourceUrl || ''),
            license: 'Verified Archive',
            dominantColor: String(data.dominantColor || '#334155'),
            colorName: 'slate',
            medium: 'photography',
            uploadedAt: new Date().toISOString(),
            downloads: 0,
            views: 0,
          };
        });
        setFavorites(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, favPath);
      }
    );

    const colPath = `users/${uid}/collections`;
    const colQ = query(collection(db, colPath), where('userId', '==', uid), orderBy('updatedAt', 'desc'), limit(50));
    const unsubCol = onSnapshot(
      colQ,
      (snap) => {
        const list: UserCollection[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id),
            userId: String(data.userId),
            name: String(data.name),
            description: String(data.description || ''),
            coverUrl: String(data.coverUrl || ''),
            itemCount: Number(data.itemCount || 0),
          };
        });
        setCollections(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, colPath);
      }
    );

    const histPath = `users/${uid}/history`;
    const histQ = query(collection(db, histPath), where('userId', '==', uid), orderBy('createdAt', 'desc'), limit(60));
    const unsubHist = onSnapshot(
      histQ,
      (snap) => {
        const list: HistoryEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id),
            userId: String(data.userId),
            entryType: data.entryType === 'download' ? 'download' : 'view',
            wallpaperId: String(data.wallpaperId),
            title: String(data.title),
            thumbUrl: String(data.thumbUrl),
            width: Number(data.width),
            height: Number(data.height),
            requestedResolution: String(data.requestedResolution),
            format: String(data.format),
            category: String(data.category),
            createdAt: data.createdAt,
          };
        });
        setHistory(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, histPath);
      }
    );

    return () => {
      unsubFav();
      unsubCol();
      unsubHist();
    };
  }, [authReady, user]);

  // Persist guest library changes locally when signed out
  useEffect(() => {
    if (user && user.emailVerified) return;
    try {
      localStorage.setItem('vespera_profile', JSON.stringify(profile));
      localStorage.setItem('vespera_favorites', JSON.stringify(favorites));
      localStorage.setItem('vespera_collections', JSON.stringify(collections));
      localStorage.setItem('vespera_collection_items', JSON.stringify(localCollectionItems));
      localStorage.setItem('vespera_history', JSON.stringify(history));
    } catch {
      // ignore quota errors
    }
  }, [user, profile, favorites, collections, localCollectionItems, history]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (user && user.emailVerified) {
        updateDoc(doc(db, 'users', user.uid), {
          theme: next,
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`));
      }
      return next;
    });
  }, [user]);

  const updatePreferences = useCallback(
    async (prefs: Partial<Pick<UserProfile, 'preferredDevice' | 'preferredResolution'>>) => {
      setProfile((prev) => ({ ...prev, ...prefs }));
      if (user && user.emailVerified) {
        const p = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            ...prefs,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, p);
        }
      }
    },
    [user]
  );

  const isFavorite = useCallback(
    (wallpaperId: string) => favorites.some((f) => f.id === wallpaperId),
    [favorites]
  );

  const toggleFavorite = useCallback(
    async (wallpaper: Wallpaper) => {
      const exists = favorites.some((f) => f.id === wallpaper.id);
      if (user && user.emailVerified) {
        const fid = safeId(wallpaper.id);
        const path = `users/${user.uid}/favorites/${fid}`;
        try {
          if (exists) {
            await deleteDoc(doc(db, 'users', user.uid, 'favorites', fid));
          } else {
            await setDoc(doc(db, 'users', user.uid, 'favorites', fid), {
              id: fid,
              userId: user.uid,
              wallpaperId: wallpaper.id.slice(0, 128),
              title: wallpaper.title.slice(0, 240) || 'Wallpaper',
              thumbUrl: wallpaper.thumbUrl.slice(0, 1000),
              fullUrl: wallpaper.fullUrl.slice(0, 1000),
              width: Math.max(100, Math.min(20000, Math.round(wallpaper.width))),
              height: Math.max(100, Math.min(20000, Math.round(wallpaper.height))),
              aspectRatio: wallpaper.aspectRatio.slice(0, 32),
              orientation: wallpaper.orientation,
              category: wallpaper.category.slice(0, 80),
              photographer: wallpaper.photographer.slice(0, 160),
              source: wallpaper.source.slice(0, 64),
              sourceUrl: (wallpaper.sourceUrl || 'https://vespera.gallery').slice(0, 1000),
              dominantColor: wallpaper.dominantColor.slice(0, 32),
              format: wallpaper.format.slice(0, 16),
              createdAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, exists ? OperationType.DELETE : OperationType.CREATE, path);
        }
      } else {
        setFavorites((prev) =>
          exists ? prev.filter((f) => f.id !== wallpaper.id) : [wallpaper, ...prev]
        );
      }
    },
    [favorites, user]
  );

  const createCollection = useCallback(
    async (name: string, description: string): Promise<string | null> => {
      const cleanName = name.trim().slice(0, 80);
      if (!cleanName) return null;
      const cleanDesc = description.trim().slice(0, 300);
      const colId = `col_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      if (user && user.emailVerified) {
        const path = `users/${user.uid}/collections/${colId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'collections', colId), {
            id: colId,
            userId: user.uid,
            name: cleanName,
            description: cleanDesc,
            coverUrl: '',
            itemCount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return colId;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setCollections((prev) => [
          {
            id: colId,
            userId: 'guest',
            name: cleanName,
            description: cleanDesc,
            coverUrl: '',
            itemCount: 0,
          },
          ...prev,
        ]);
        return colId;
      }
    },
    [user]
  );

  const deleteCollection = useCallback(
    async (collectionId: string) => {
      if (user && user.emailVerified) {
        const path = `users/${user.uid}/collections/${collectionId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'collections', collectionId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setCollections((prev) => prev.filter((c) => c.id !== collectionId));
        setLocalCollectionItems((prev) => {
          const copy = { ...prev };
          delete copy[collectionId];
          return copy;
        });
      }
    },
    [user]
  );

  const addToCollection = useCallback(
    async (collectionId: string, wallpaper: Wallpaper) => {
      const col = collections.find((c) => c.id === collectionId);
      if (!col) return;

      if (user && user.emailVerified) {
        const itemId = safeId(wallpaper.id);
        const itemPath = `users/${user.uid}/collections/${collectionId}/items/${itemId}`;
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'users', user.uid, 'collections', collectionId, 'items', itemId), {
            id: itemId,
            userId: user.uid,
            collectionId,
            wallpaperId: wallpaper.id.slice(0, 128),
            title: wallpaper.title.slice(0, 240),
            thumbUrl: wallpaper.thumbUrl.slice(0, 1000),
            fullUrl: wallpaper.fullUrl.slice(0, 1000),
            width: Math.max(100, Math.min(20000, Math.round(wallpaper.width))),
            height: Math.max(100, Math.min(20000, Math.round(wallpaper.height))),
            aspectRatio: wallpaper.aspectRatio.slice(0, 32),
            category: wallpaper.category.slice(0, 80),
            photographer: wallpaper.photographer.slice(0, 160),
            source: wallpaper.source.slice(0, 64),
            createdAt: serverTimestamp(),
          });
          batch.update(doc(db, 'users', user.uid, 'collections', collectionId), {
            coverUrl: col.coverUrl || wallpaper.thumbUrl.slice(0, 1000),
            itemCount: col.itemCount + 1,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, itemPath);
        }
      } else {
        const existingItems = localCollectionItems[collectionId] || [];
        if (existingItems.some((i) => i.id === wallpaper.id)) return;
        const nextItems = [wallpaper, ...existingItems];
        setLocalCollectionItems((prev) => ({ ...prev, [collectionId]: nextItems }));
        setCollections((prev) =>
          prev.map((c) =>
            c.id === collectionId
              ? { ...c, coverUrl: c.coverUrl || wallpaper.thumbUrl, itemCount: nextItems.length }
              : c
          )
        );
      }
    },
    [collections, localCollectionItems, user]
  );

  const removeFromCollection = useCallback(
    async (collectionId: string, itemId: string) => {
      const col = collections.find((c) => c.id === collectionId);
      if (!col) return;

      if (user && user.emailVerified) {
        const fid = safeId(itemId);
        const path = `users/${user.uid}/collections/${collectionId}/items/${fid}`;
        try {
          const batch = writeBatch(db);
          batch.delete(doc(db, 'users', user.uid, 'collections', collectionId, 'items', fid));
          batch.update(doc(db, 'users', user.uid, 'collections', collectionId), {
            itemCount: Math.max(0, col.itemCount - 1),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        const nextItems = (localCollectionItems[collectionId] || []).filter((i) => i.id !== itemId);
        setLocalCollectionItems((prev) => ({ ...prev, [collectionId]: nextItems }));
        setCollections((prev) =>
          prev.map((c) => (c.id === collectionId ? { ...c, itemCount: nextItems.length } : c))
        );
      }
    },
    [collections, localCollectionItems, user]
  );

  const getCollectionItems = useCallback(
    async (collectionId: string): Promise<Wallpaper[]> => {
      if (user && user.emailVerified) {
        const path = `users/${user.uid}/collections/${collectionId}/items`;
        try {
          const q = query(
            collection(db, path),
            where('userId', '==', user.uid),
            where('collectionId', '==', collectionId),
            limit(100)
          );
          const snap = await getDocs(q);
          return snap.docs.map((d) => {
            const data = d.data();
            return {
              id: String(data.wallpaperId),
              title: String(data.title),
              description: '',
              thumbUrl: String(data.thumbUrl),
              fullUrl: String(data.fullUrl),
              width: Number(data.width),
              height: Number(data.height),
              aspectRatio: String(data.aspectRatio),
              orientation: Number(data.width) > Number(data.height) ? 'landscape' : 'portrait',
              fileSizeBytes: 0,
              format: 'jpeg',
              category: String(data.category),
              subcategory: '',
              tags: [],
              photographer: String(data.photographer),
              source: (data.source || 'Wikimedia Commons') as Wallpaper['source'],
              sourceUrl: '',
              license: 'Verified Archive',
              dominantColor: '#334155',
              colorName: 'slate',
              medium: 'photography',
              uploadedAt: new Date().toISOString(),
              downloads: 0,
              views: 0,
            };
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, path);
        }
      }
      return localCollectionItems[collectionId] || [];
    },
    [localCollectionItems, user]
  );

  const recordHistory = useCallback(
    async (
      entryType: 'view' | 'download',
      wallpaper: Wallpaper,
      requestedResolution?: string,
      format?: string
    ) => {
      const resLabel = requestedResolution || `${wallpaper.width}x${wallpaper.height}`;
      const fmtLabel = format || wallpaper.format || 'jpeg';
      const entryId = `${entryType}_${safeId(wallpaper.id)}_${Date.now()}`;

      if (user && user.emailVerified) {
        const path = `users/${user.uid}/history/${entryId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'history', entryId), {
            id: entryId,
            userId: user.uid,
            entryType,
            wallpaperId: wallpaper.id.slice(0, 128),
            title: wallpaper.title.slice(0, 240),
            thumbUrl: wallpaper.thumbUrl.slice(0, 1000),
            width: Math.max(100, Math.min(20000, Math.round(wallpaper.width))),
            height: Math.max(100, Math.min(20000, Math.round(wallpaper.height))),
            requestedResolution: resLabel.slice(0, 32),
            format: fmtLabel.slice(0, 16),
            category: wallpaper.category.slice(0, 80),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setHistory((prev) => {
          const filtered =
            entryType === 'view'
              ? prev.filter((h) => !(h.entryType === 'view' && h.wallpaperId === wallpaper.id))
              : prev;
          return [
            {
              id: entryId,
              userId: 'guest',
              entryType,
              wallpaperId: wallpaper.id,
              title: wallpaper.title,
              thumbUrl: wallpaper.thumbUrl,
              width: wallpaper.width,
              height: wallpaper.height,
              requestedResolution: resLabel,
              format: fmtLabel,
              category: wallpaper.category,
              createdAt: new Date().toISOString(),
            },
            ...filtered,
          ].slice(0, 60);
        });
      }
    },
    [user]
  );

  const submitReport = useCallback(
    async (wallpaper: Wallpaper, reason: string, details: string) => {
      // Immediately suppress on server & locally
      setReportedIds((prev) => {
        const next = Array.from(new Set([...prev, wallpaper.id]));
        try {
          localStorage.setItem('vespera_reported', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wallpaperId: wallpaper.id }),
      }).catch(() => {});

      if (user && user.emailVerified) {
        const reportId = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const path = `reports/${reportId}`;
        try {
          await setDoc(doc(db, 'reports', reportId), {
            id: reportId,
            reporterId: user.uid,
            wallpaperId: wallpaper.id.slice(0, 128),
            source: wallpaper.source.slice(0, 64),
            reason,
            details: details.trim().slice(0, 500),
            status: 'pending',
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [user]
  );

  const clearLocalHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem('vespera_history');
    } catch {
      // ignore
    }
  }, []);

  return (
    <LibraryContext.Provider
      value={{
        user,
        authReady,
        isVerified,
        profile,
        favorites,
        collections,
        history,
        reportedIds,
        theme,
        toggleTheme,
        updatePreferences,
        isFavorite,
        toggleFavorite,
        createCollection,
        deleteCollection,
        addToCollection,
        removeFromCollection,
        getCollectionItems,
        recordHistory,
        submitReport,
        clearLocalHistory,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
};

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used within LibraryProvider');
  return ctx;
}
