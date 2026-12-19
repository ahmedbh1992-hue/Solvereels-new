import { useCallback, useEffect, useMemo, useState } from 'react';
import { Clapperboard, Newspaper, PlusSquare, User } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { APP_SHARE_URL, SEED_GUIDES, SEED_REELS, SUPER_ADMIN_EMAIL } from './lib/constants';
import { getT } from './lib/i18n';
import type {
  AppTab,
  GuideArticle,
  Language,
  LegalDocKey,
  ReelPost,
  UserProfile,
} from './lib/types';
import { ReelsFeed } from './components/ReelsFeed';
import { GuidesView } from './components/GuidesView';
import { PublishView } from './components/PublishView';
import { ProfileView } from './components/ProfileView';
import { AdminPanel } from './components/AdminPanel';
import {
  AuthModal,
  CommentsSheet,
  CountryModal,
  LegalModal,
  ReportModal,
  SearchModal,
  Toast,
} from './components/Overlays';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('solvereels_lang');
    return saved === 'en' ? 'en' : 'ar';
  });
  const [activeTab, setActiveTab] = useState<AppTab>('reels');

  const [selectedCategory, setSelectedCategory] = useState<string>('trending');
  const [selectedCountry, setSelectedCountry] = useState<string>('GLOBAL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [liveReels, setLiveReels] = useState<ReelPost[]>([]);
  const [seedOverrides, setSeedOverrides] = useState<Record<string, Partial<ReelPost>>>({});
  const [liveGuides, setLiveGuides] = useState<GuideArticle[]>([]);
  const [seedGuideViews, setSeedGuideViews] = useState<Record<string, number>>({});

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [viewingProfile, setViewingProfile] = useState<UserProfile | null>(null);
  const [editingReel, setEditingReel] = useState<ReelPost | null>(null);

  // Modals & sheets
  const [authOpen, setAuthOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const [commentsReel, setCommentsReel] = useState<ReelPost | null>(null);
  const [reportReel, setReportReel] = useState<ReelPost | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const t = getT(lang);
  const isSuperAdmin =
    currentUser?.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  // Sync HTML dir & lang attributes
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    localStorage.setItem('solvereels_lang', lang);
  }, [lang]);

  // Subscribe to Firebase Auth & hydrate user profile from Firestore
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        return;
      }
      const userRef = doc(db, 'users', fbUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          setCurrentUser(snap.data() as UserProfile);
        } else {
          const baseUsername = (fbUser.email || 'creator')
            .split('@')[0]
            .toLowerCase()
            .replace(/[^a-z0-9_.-]/g, '')
            .slice(0, 20);
          const baseProfile = {
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName: fbUser.displayName || baseUsername,
            username: baseUsername || `user_${fbUser.uid.slice(0, 5)}`,
            photoURL: fbUser.photoURL || '/src/assets/images/creator_avatar_1797700875868.jpg',
            bio: '',
            followingIds: [] as string[],
            savedReelIds: [] as string[],
            likedReelIds: [] as string[],
            bonusBalanceUsd: 0,
          };
          await setDoc(userRef, {
            ...baseProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setCurrentUser({
            ...baseProfile,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          });
        }
      } catch {
        setCurrentUser({
          uid: fbUser.uid,
          email: fbUser.email || '',
          displayName: fbUser.displayName || 'Creator',
          username: (fbUser.email || 'user').split('@')[0],
          photoURL: fbUser.photoURL || '/src/assets/images/creator_avatar_1797700875868.jpg',
          bio: '',
          followingIds: [],
          savedReelIds: [],
          likedReelIds: [],
          bonusBalanceUsd: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to Reels collection
  useEffect(() => {
    const q = query(collection(db, 'reels'), orderBy('createdAt', 'desc'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setLiveReels(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReelPost, 'id'>) }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'reels');
        setLiveReels([]);
      }
    );
    return () => unsub();
  }, []);

  // Subscribe to SEO Guides collection
  useEffect(() => {
    const q = query(collection(db, 'guides'), orderBy('createdAt', 'desc'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setLiveGuides(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GuideArticle, 'id'>) }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'guides');
        setLiveGuides([]);
      }
    );
    return () => unsub();
  }, []);

  // Merge live Firestore reels with showcase seed reels for instant Guest experience
  const allReels = useMemo(() => {
    const mergedSeeds = SEED_REELS.map((s) => ({
      ...s,
      ...(seedOverrides[s.id] || {}),
    }));
    return [...liveReels, ...mergedSeeds];
  }, [liveReels, seedOverrides]);

  const allGuides = useMemo(() => {
    const mergedSeeds = SEED_GUIDES.map((g) => ({
      ...g,
      views: g.views + (seedGuideViews[g.id] || 0),
    }));
    return [...liveGuides, ...mergedSeeds];
  }, [liveGuides, seedGuideViews]);

  // Handle shareable ?profile=username URL parameter on initial load
  const openCreatorProfileByUsername = useCallback(
    async (username: string) => {
      const clean = username.trim().toLowerCase();
      if (!clean) return;
      try {
        const snap = await getDocs(
          query(collection(db, 'users'), where('username', '==', clean), limit(1))
        );
        if (!snap.empty) {
          setViewingProfile(snap.docs[0].data() as UserProfile);
          setActiveTab('profile');
          return;
        }
      } catch {
        // fallback to matching reel author
      }
      const matchReel = allReels.find(
        (r) => r.authorUsername.toLowerCase() === clean
      );
      if (matchReel) {
        setViewingProfile({
          uid: matchReel.authorId,
          email: '',
          displayName: matchReel.authorName,
          username: matchReel.authorUsername,
          photoURL: matchReel.authorAvatar,
          bio: '',
          followingIds: [],
          savedReelIds: [],
          likedReelIds: [],
          bonusBalanceUsd: 0,
          createdAt: matchReel.createdAt,
          updatedAt: matchReel.createdAt,
        });
        setActiveTab('profile');
      }
    },
    [allReels]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const profileParam = params.get('profile');
    if (profileParam) {
      openCreatorProfileByUsername(profileParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filtered Reels Feed
  const filteredReels = useMemo(() => {
    let list = allReels;
    if (selectedCountry !== 'GLOBAL') {
      list = list.filter((r) => r.country === selectedCountry || r.country === 'GLOBAL');
    }
    if (selectedCategory === 'following') {
      const followed = currentUser?.followingIds || [];
      list = list.filter((r) => followed.includes(r.authorId));
    } else if (selectedCategory === 'trending') {
      list = [...list].sort((a, b) => b.views + b.likes * 3 - (a.views + a.likes * 3));
    } else if (selectedCategory !== 'all') {
      list = list.filter((r) => r.category === selectedCategory);
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.caption.toLowerCase().includes(q) ||
          r.authorUsername.toLowerCase().includes(q) ||
          r.authorName.toLowerCase().includes(q) ||
          (r.promoCode || '').toLowerCase().includes(q) ||
          (r.promoTitle || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [allReels, selectedCountry, selectedCategory, searchQuery, currentUser]);

  // Actions
  const handleShareApp = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'SolveReels',
          text:
            lang === 'ar'
              ? 'اكتشف تطبيق SolveReels للفيديوهات القصيرة والحلول الذكية'
              : 'Check out SolveReels for short smart-hack videos and verified links',
          url: APP_SHARE_URL,
        });
        return;
      } catch {
        // fallback copy
      }
    }
    try {
      await navigator.clipboard.writeText(APP_SHARE_URL);
    } catch {
      // ignore
    }
    showToast(t.appLinkCopied);
  };

  const handleLike = async (reel: ReelPost) => {
    if (!currentUser) {
      setAuthOpen(true);
      return;
    }
    const alreadyLiked = currentUser.likedReelIds?.includes(reel.id);
    const nextIds = alreadyLiked
      ? currentUser.likedReelIds.filter((id) => id !== reel.id)
      : [...(currentUser.likedReelIds || []), reel.id];

    setCurrentUser({ ...currentUser, likedReelIds: nextIds });
    if (reel.isSeed) {
      setSeedOverrides((p) => ({
        ...p,
        [reel.id]: {
          ...p[reel.id],
          likes: Math.max(0, (p[reel.id]?.likes ?? reel.likes) + (alreadyLiked ? -1 : 1)),
        },
      }));
    } else {
      await updateDoc(doc(db, 'reels', reel.id), {
        likes: increment(alreadyLiked ? -1 : 1),
      }).catch(() => {});
    }
    await updateDoc(doc(db, 'users', currentUser.uid), {
      likedReelIds: alreadyLiked ? arrayRemove(reel.id) : arrayUnion(reel.id),
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  };

  const handleSave = async (reel: ReelPost) => {
    if (!currentUser) {
      setAuthOpen(true);
      return;
    }
    const alreadySaved = currentUser.savedReelIds?.includes(reel.id);
    const nextIds = alreadySaved
      ? currentUser.savedReelIds.filter((id) => id !== reel.id)
      : [...(currentUser.savedReelIds || []), reel.id];

    setCurrentUser({ ...currentUser, savedReelIds: nextIds });
    if (reel.isSeed) {
      setSeedOverrides((p) => ({
        ...p,
        [reel.id]: {
          ...p[reel.id],
          saves: Math.max(0, (p[reel.id]?.saves ?? reel.saves) + (alreadySaved ? -1 : 1)),
        },
      }));
    } else {
      await updateDoc(doc(db, 'reels', reel.id), {
        saves: increment(alreadySaved ? -1 : 1),
      }).catch(() => {});
    }
    await updateDoc(doc(db, 'users', currentUser.uid), {
      savedReelIds: alreadySaved ? arrayRemove(reel.id) : arrayUnion(reel.id),
      updatedAt: serverTimestamp(),
    }).catch(() => {});
    showToast(alreadySaved ? (lang === 'ar' ? 'تمت الإزالة من المحفوظات' : 'Removed from saved') : t.saved);
  };

  const handleFollow = async (authorId: string) => {
    if (!currentUser) {
      setAuthOpen(true);
      return;
    }
    const isFollowing = currentUser.followingIds?.includes(authorId);
    const nextIds = isFollowing
      ? currentUser.followingIds.filter((id) => id !== authorId)
      : [...(currentUser.followingIds || []), authorId];
    setCurrentUser({ ...currentUser, followingIds: nextIds });
    await updateDoc(doc(db, 'users', currentUser.uid), {
      followingIds: isFollowing ? arrayRemove(authorId) : arrayUnion(authorId),
      updatedAt: serverTimestamp(),
    }).catch(() => {});
    showToast(isFollowing ? (lang === 'ar' ? 'تم إلغاء المتابعة' : 'Unfollowed') : t.following);
  };

  const handlePromoClick = async (reel: ReelPost) => {
    if (reel.isSeed) {
      setSeedOverrides((p) => ({
        ...p,
        [reel.id]: {
          ...p[reel.id],
          promoClicks: (p[reel.id]?.promoClicks ?? reel.promoClicks) + 1,
        },
      }));
      return;
    }
    await updateDoc(doc(db, 'reels', reel.id), {
      promoClicks: increment(1),
    }).catch(() => {});
  };

  const handleViewReel = useCallback(async (reel: ReelPost) => {
    if (reel.isSeed) {
      setSeedOverrides((p) => ({
        ...p,
        [reel.id]: {
          ...p[reel.id],
          views: (p[reel.id]?.views ?? reel.views) + 1,
        },
      }));
      return;
    }
    await updateDoc(doc(db, 'reels', reel.id), {
      views: increment(1),
    }).catch(() => {});
  }, []);

  const handleGuideViewed = useCallback((guide: GuideArticle) => {
    if (guide.isSeed) {
      setSeedGuideViews((p) => ({
        ...p,
        [guide.id]: (p[guide.id] || 0) + 1,
      }));
    }
  }, []);

  return (
    <div className="min-h-[100dvh] bg-[#0A0A0C] text-white">
      {/* Main Views */}
      {activeTab === 'reels' && (
        <ReelsFeed
          reels={filteredReels}
          lang={lang}
          selectedCategory={selectedCategory}
          selectedCountry={selectedCountry}
          searchQuery={searchQuery}
          userProfile={currentUser}
          onToggleLang={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
          onOpenSearch={() => setSearchOpen(true)}
          onShareApp={handleShareApp}
          onOpenCountry={() => setCountryOpen(true)}
          onSelectCategory={(cat) => setSelectedCategory(cat)}
          onResetFilters={() => {
            setSearchQuery('');
            setSelectedCountry('GLOBAL');
            setSelectedCategory('all');
          }}
          onLike={handleLike}
          onSave={handleSave}
          onFollow={handleFollow}
          onOpenComments={(reel) => setCommentsReel(reel)}
          onOpenReport={(reel) => setReportReel(reel)}
          onPromoClick={handlePromoClick}
          onViewReel={handleViewReel}
          onOpenCreatorProfile={openCreatorProfileByUsername}
          onToast={showToast}
        />
      )}

      {activeTab === 'guides' && (
        <GuidesView
          guides={allGuides}
          lang={lang}
          isAdmin={isSuperAdmin}
          onOpenLegal={(docKey) => setLegalDoc(docKey)}
          onGuideViewed={handleGuideViewed}
          onToast={showToast}
        />
      )}

      {activeTab === 'publish' && (
        <PublishView
          lang={lang}
          userProfile={currentUser}
          editingReel={editingReel}
          onCancelEdit={() => {
            setEditingReel(null);
            setActiveTab('profile');
          }}
          onRequireAuth={() => setAuthOpen(true)}
          onPublished={() => {
            setEditingReel(null);
            setActiveTab('reels');
          }}
          onToast={showToast}
        />
      )}

      {activeTab === 'profile' && (
        <ProfileView
          lang={lang}
          currentUser={currentUser}
          viewingProfile={viewingProfile}
          reels={allReels}
          isAdmin={isSuperAdmin}
          onRequireAuth={() => setAuthOpen(true)}
          onEditReel={(reel) => {
            setEditingReel(reel);
            setActiveTab('publish');
          }}
          onOpenAdmin={() => setAdminOpen(true)}
          onClearViewingProfile={() => {
            setViewingProfile(null);
            window.history.replaceState({}, '', window.location.pathname);
          }}
          onUpdateProfile={(patch) =>
            setCurrentUser((prev) => (prev ? { ...prev, ...patch } : prev))
          }
          onToast={showToast}
        />
      )}

      {/* Fixed 60px Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[#0A0A0C]/92 backdrop-blur-md border-t border-white/10 pb-safe">
        <div className="max-w-lg mx-auto h-[60px] grid grid-cols-4 items-center px-2">
          <button
            onClick={() => setActiveTab('reels')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'reels' ? 'text-[#FF3B5C]' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Clapperboard className="w-5 h-5" />
            <span className="text-[11px] font-semibold">{t.navReels}</span>
          </button>

          <button
            onClick={() => setActiveTab('guides')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'guides' ? 'text-[#FF3B5C]' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Newspaper className="w-5 h-5" />
            <span className="text-[11px] font-semibold">{t.navGuides}</span>
          </button>

          <button
            onClick={() => {
              setEditingReel(null);
              setActiveTab('publish');
            }}
            className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'publish' ? 'text-[#FF3B5C]' : 'text-white'
            }`}
          >
            <span className="w-10 h-7 rounded-lg bg-[#FF3B5C] flex items-center justify-center text-white">
              <PlusSquare className="w-4 h-4" />
            </span>
            <span className="text-[10px] font-semibold">{t.navPublish}</span>
          </button>

          <button
            onClick={() => {
              setViewingProfile(null);
              setActiveTab('profile');
            }}
            className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'profile' ? 'text-[#FF3B5C]' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="text-[11px] font-semibold">{t.navProfile}</span>
          </button>
        </div>
      </nav>

      {/* Modals & Sheets */}
      <AuthModal open={authOpen} lang={lang} onClose={() => setAuthOpen(false)} />
      <SearchModal
        open={searchOpen}
        lang={lang}
        value={searchQuery}
        onChange={setSearchQuery}
        onClose={() => setSearchOpen(false)}
      />
      <CountryModal
        open={countryOpen}
        lang={lang}
        selectedCode={selectedCountry}
        onSelect={setSelectedCountry}
        onClose={() => setCountryOpen(false)}
      />
      <CommentsSheet
        reel={commentsReel}
        lang={lang}
        userProfile={currentUser}
        onRequireAuth={() => setAuthOpen(true)}
        onClose={() => setCommentsReel(null)}
      />
      <ReportModal
        reel={reportReel}
        lang={lang}
        userProfile={currentUser}
        onRequireAuth={() => setAuthOpen(true)}
        onSuccess={showToast}
        onClose={() => setReportReel(null)}
      />
      <LegalModal docKey={legalDoc} lang={lang} onClose={() => setLegalDoc(null)} />
      <AdminPanel
        open={adminOpen}
        lang={lang}
        currentUser={currentUser}
        reels={allReels}
        onClose={() => setAdminOpen(false)}
        onToast={showToast}
      />
      <Toast message={toastMsg} />
    </div>
  );
}
