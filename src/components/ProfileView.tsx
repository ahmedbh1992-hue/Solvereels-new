import { useEffect, useState } from 'react';
import {
  Share2,
  Edit3,
  Trash2,
  LogOut,
  Wallet,
  ShieldCheck,
  Loader2,
  Upload,
  Check,
  X,
  MessageSquare,
  Send,
  Image as ImageIcon,
  ExternalLink,
  AlertCircle,
  Bookmark,
  Film,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, signOutUser } from '../lib/firebase';
import { uploadMediaFile } from '../lib/storage';
import {
  MAD_PER_USD,
  USD_PER_1000_VIEWS,
  formatCompactNumber,
  toMillis,
} from '../lib/constants';
import { getT } from '../lib/i18n';
import type { ChatMessage, Language, ReelPost, UserProfile, WithdrawRequest } from '../lib/types';
import { MediaImage } from './MediaImage';

interface ProfileViewProps {
  lang: Language;
  currentUser: UserProfile | null;
  viewingProfile: UserProfile | null;
  reels: ReelPost[];
  isAdmin: boolean;
  onRequireAuth: () => void;
  onEditReel: (reel: ReelPost) => void;
  onOpenAdmin: () => void;
  onClearViewingProfile: () => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onToast: (msg: string) => void;
}

export function ProfileView({
  lang,
  currentUser,
  viewingProfile,
  reels,
  isAdmin,
  onRequireAuth,
  onEditReel,
  onOpenAdmin,
  onClearViewingProfile,
  onUpdateProfile,
  onToast,
}: ProfileViewProps) {
  const t = getT(lang);
  const isOwn = !viewingProfile || viewingProfile.uid === currentUser?.uid;
  const activeProfile = isOwn ? currentUser : viewingProfile;

  const [tab, setTab] = useState<'reels' | 'saved' | 'wallet'>('reels');
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
  const [username, setUsername] = useState(currentUser?.username || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.photoURL || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Withdrawal state
  const [withdrawals, setWithdrawals] = useState<WithdrawRequest[]>([]);
  const [method, setMethod] = useState<'MAD' | 'USDT'>('MAD');
  const [amountUsd, setAmountUsd] = useState('5');
  const [destination, setDestination] = useState('');
  const [userProofUrl, setUserProofUrl] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);

  // Member support chat state
  const [showSupportChat, setShowSupportChat] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatText, setChatText] = useState('');
  const [uploadingChatImg, setUploadingChatImg] = useState(false);
  const [sendingChat, setSendingChat] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setDisplayName(currentUser.displayName);
      setUsername(currentUser.username);
      setBio(currentUser.bio || '');
      setAvatarUrl(currentUser.photoURL);
    }
  }, [currentUser]);

  // Listen to user's withdrawals
  useEffect(() => {
    if (!currentUser || !isOwn) return;
    const q = query(
      collection(db, 'withdrawals'),
      where('userId', '==', currentUser.uid),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<WithdrawRequest, 'id'>) }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setWithdrawals(list);
      },
      () => setWithdrawals([])
    );
    return () => unsub();
  }, [currentUser, isOwn]);

  // Listen to user's support chat
  useEffect(() => {
    if (!currentUser || !showSupportChat) return;
    const q = query(
      collection(db, 'chats'),
      where('threadUserId', '==', currentUser.uid),
      orderBy('createdAt', 'asc'),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setChatMessages(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }))
        );
      },
      () => setChatMessages([])
    );
    return () => unsub();
  }, [currentUser, showSupportChat]);

  if (!activeProfile) {
    return (
      <div className="min-h-[100dvh] bg-[#0A0A0C] flex flex-col items-center justify-center px-6 pb-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#131317] border border-white/10 flex items-center justify-center mb-4">
          <Wallet className="w-7 h-7 text-[#FF3B5C]" />
        </div>
        <h1 className="text-xl font-bold text-white">{t.signInTitle}</h1>
        <p className="text-sm text-zinc-400 mt-2 max-w-sm leading-relaxed">{t.signInDesc}</p>
        <button
          onClick={onRequireAuth}
          className="mt-6 h-12 px-6 rounded-xl bg-[#FF3B5C] text-white text-sm font-bold hover:bg-[#e73050] transition-colors"
        >
          {t.signInGoogle}
        </button>
      </div>
    );
  }

  const userReels = reels.filter(
    (r) =>
      r.authorId === activeProfile.uid ||
      r.authorUsername.toLowerCase() === activeProfile.username.toLowerCase()
  );
  const savedReels = reels.filter((r) => currentUser?.savedReelIds?.includes(r.id));

  const totalViews = userReels.reduce((sum, r) => sum + (r.views || 0), 0);
  const rawEarningsUsd = (totalViews / 1000) * USD_PER_1000_VIEWS + (activeProfile.bonusBalanceUsd || 0);
  const pendingOrPaidUsd = withdrawals
    .filter((w) => w.status === 'pending' || w.status === 'approved')
    .reduce((sum, w) => sum + (w.amountUsd || 0), 0);
  const availableUsd = Math.max(0, rawEarningsUsd - pendingOrPaidUsd);

  const handleShareProfile = async () => {
    const url = `${window.location.origin}/?profile=${encodeURIComponent(activeProfile.username)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${activeProfile.displayName} | SolveReels`, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // ignore
    }
    onToast(t.profileLinkCopied);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadMediaFile(file, 'avatars');
      setAvatarUrl(url);
      onToast(t.uploadSuccess);
    } catch (err) {
      onToast((err as Error).message || 'Upload failed');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setSavingProfile(true);
    try {
      const cleanUser = username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '') || currentUser.username;
      const basePatch = {
        displayName: displayName.trim() || currentUser.displayName,
        username: cleanUser,
        bio: bio.trim(),
        photoURL: avatarUrl || currentUser.photoURL,
      };
      await updateDoc(doc(db, 'users', currentUser.uid), {
        ...basePatch,
        updatedAt: serverTimestamp(),
      });
      onUpdateProfile({
        ...basePatch,
        updatedAt: Date.now(),
      });
      setEditing(false);
      onToast(lang === 'ar' ? 'تم حفظ الملف الشخصي' : 'Profile updated');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeleteReel = async (reel: ReelPost) => {
    if (reel.isSeed) return;
    const confirmed = window.confirm(t.deleteConfirm);
    if (!confirmed) return;
    await deleteDoc(doc(db, 'reels', reel.id));
    onToast(t.deletedMsg);
  };

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    try {
      const url = await uploadMediaFile(file, 'proofs');
      setUserProofUrl(url);
      onToast(t.uploadSuccess);
    } catch (err) {
      onToast((err as Error).message || 'Upload failed');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleRequestWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const amt = parseFloat(amountUsd);
    if (!Number.isFinite(amt) || amt <= 0) {
      onToast(lang === 'ar' ? 'أدخل مبلغاً صحيحاً' : 'Enter a valid amount');
      return;
    }
    if (!destination.trim()) {
      onToast(lang === 'ar' ? 'أدخل تفاصيل الدفع' : 'Enter payout destination');
      return;
    }
    setSubmittingWithdraw(true);
    try {
      await addDoc(collection(db, 'withdrawals'), {
        userId: currentUser.uid,
        userEmail: currentUser.email,
        userName: currentUser.displayName,
        amountUsd: amt,
        method,
        destination: destination.trim(),
        userProofUrl: userProofUrl || '',
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setDestination('');
      setUserProofUrl('');
      onToast(lang === 'ar' ? 'تم إرسال طلب السحب للإدارة' : 'Withdrawal request submitted');
    } finally {
      setSubmittingWithdraw(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent, imageUrl = '') => {
    e.preventDefault();
    if (!currentUser) return;
    const text = chatText.trim();
    if (!text && !imageUrl) return;
    setSendingChat(true);
    try {
      await addDoc(collection(db, 'chats'), {
        threadUserId: currentUser.uid,
        threadUserName: currentUser.displayName,
        threadUserEmail: currentUser.email,
        senderId: currentUser.uid,
        senderName: currentUser.displayName,
        senderRole: isAdmin ? 'admin' : 'member',
        text,
        imageUrl,
        createdAt: serverTimestamp(),
      });
      setChatText('');
    } finally {
      setSendingChat(false);
    }
  };

  const handleChatImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingChatImg(true);
    try {
      const url = await uploadMediaFile(file, 'chats');
      await handleSendChat(new Event('submit') as unknown as React.FormEvent, url);
    } catch (err) {
      onToast((err as Error).message || 'Upload failed');
    } finally {
      setUploadingChatImg(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#0A0A0C] pb-24 pt-safe">
      <div className="max-w-3xl mx-auto px-4 pt-5">
        {!isOwn && (
          <button
            onClick={onClearViewingProfile}
            className="mb-4 text-sm text-[#FF3B5C] font-semibold hover:underline"
          >
            {lang === 'ar' ? 'العودة إلى حسابي' : 'Back to my profile'}
          </button>
        )}

        {/* Profile Header Card */}
        <div className="rounded-2xl bg-[#131317] border border-white/8 p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <MediaImage
                src={activeProfile.photoURL}
                alt={activeProfile.displayName}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-[#FF3B5C]/70 shrink-0"
              />
              <div className="min-w-0">
                <h1 className="text-xl font-extrabold text-white truncate">
                  {activeProfile.displayName}
                </h1>
                <p className="text-xs text-zinc-400 font-mono-num truncate">
                  @{activeProfile.username}
                </p>
                {activeProfile.bio && (
                  <p className="text-sm text-zinc-300 mt-1.5 leading-relaxed line-clamp-2">
                    {activeProfile.bio}
                  </p>
                )}
              </div>
            </div>

            {isOwn && isAdmin && (
              <button
                onClick={onOpenAdmin}
                className="h-10 px-3.5 rounded-xl bg-[#10B981]/15 border border-[#10B981]/35 text-[#10B981] text-xs font-bold flex items-center gap-1.5 hover:bg-[#10B981]/25 transition-colors whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{t.adminPanel}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-white/8 text-center">
            <div>
              <div className="text-lg font-extrabold text-white font-mono-num">
                {userReels.length}
              </div>
              <div className="text-xs text-zinc-400">{t.myReels}</div>
            </div>
            <div>
              <div className="text-lg font-extrabold text-white font-mono-num">
                {formatCompactNumber(totalViews)}
              </div>
              <div className="text-xs text-zinc-400">{t.totalViews}</div>
            </div>
            <div>
              <div className="text-lg font-extrabold text-[#10B981] font-mono-num">
                ${availableUsd.toFixed(2)}
              </div>
              <div className="text-xs text-zinc-400">{t.estimatedEarnings}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-4">
            <button
              onClick={handleShareProfile}
              className="flex-1 min-w-[120px] h-10 px-3 rounded-xl bg-[#FF3B5C] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#e73050] transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t.shareProfile}</span>
            </button>
            {isOwn && (
              <>
                <button
                  onClick={() => setEditing(true)}
                  className="flex-1 min-w-[110px] h-10 px-3 rounded-xl bg-white/8 border border-white/10 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-white/14 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{t.editProfile}</span>
                </button>
                <button
                  onClick={() => setShowSupportChat(true)}
                  className="h-10 px-3 rounded-xl bg-white/8 border border-white/10 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-white/14 transition-colors"
                  title={t.supportChat}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.supportChat}</span>
                </button>
                <button
                  onClick={() => signOutUser()}
                  className="h-10 px-3 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-[#FF3B5C] flex items-center justify-center transition-colors"
                  aria-label={t.signOut}
                  title={t.signOut}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Segmented Tabs */}
        {isOwn && (
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#131317] border border-white/8 mt-4">
            <button
              onClick={() => setTab('reels')}
              className={`h-10 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'reels' ? 'bg-[#FF3B5C] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>{t.myReels}</span>
            </button>
            <button
              onClick={() => setTab('saved')}
              className={`h-10 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'saved' ? 'bg-[#FF3B5C] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{t.savedReels}</span>
            </button>
            <button
              onClick={() => setTab('wallet')}
              className={`h-10 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'wallet' ? 'bg-[#10B981] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>{t.wallet}</span>
            </button>
          </div>
        )}

        {/* Reels Grid */}
        {(tab === 'reels' || !isOwn) && (
          <div className="mt-4">
            {userReels.length === 0 ? (
              <div className="py-12 text-center text-sm text-zinc-500 rounded-2xl bg-[#131317] border border-white/8">
                {t.noPostsYet}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {userReels.map((r) => {
                  const quota = (r.freeClickLimit ?? 25) + (r.creditClicks ?? 0);
                  const rem = Math.max(0, quota - (r.promoClicks ?? 0));
                  return (
                    <div
                      key={r.id}
                      className="rounded-2xl bg-[#131317] border border-white/8 overflow-hidden flex flex-col"
                    >
                      <div className="flex gap-3 p-3">
                        <MediaImage
                          src={r.posterUrl || r.mediaUrl}
                          alt={r.title}
                          className="w-20 h-24 rounded-xl object-cover shrink-0 bg-black"
                        />
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <h3 className="text-sm font-bold text-white line-clamp-2">{r.title}</h3>
                            <div className="text-[11px] text-zinc-400 mt-1 font-mono-num flex items-center gap-1.5 flex-wrap">
                              <span>
                                {formatCompactNumber(r.views)} {t.viewsLabel}
                              </span>
                              <span>·</span>
                              <span className={rem > 0 ? 'text-[#10B981]' : 'text-amber-400'}>
                                {rem}/{quota} {t.clicksRemaining}
                              </span>
                            </div>
                          </div>

                          {isOwn && !r.isSeed && (
                            <div className="flex items-center gap-2 mt-2">
                              <button
                                onClick={() => onEditReel(r)}
                                className="h-8 px-2.5 rounded-lg bg-white/8 text-white text-xs font-semibold flex items-center gap-1 hover:bg-white/14"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>{t.edit}</span>
                              </button>
                              <button
                                onClick={() => handleDeleteReel(r)}
                                className="h-8 px-2.5 rounded-lg bg-[#FF3B5C]/12 text-[#FF3B5C] text-xs font-semibold flex items-center gap-1 hover:bg-[#FF3B5C]/20"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>{t.delete}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Saved Reels */}
        {isOwn && tab === 'saved' && (
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {savedReels.length === 0 ? (
              <div className="col-span-full py-12 text-center text-sm text-zinc-500 rounded-2xl bg-[#131317] border border-white/8">
                {t.emptyFeed}
              </div>
            ) : (
              savedReels.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl overflow-hidden bg-[#131317] border border-white/8"
                >
                  <MediaImage
                    src={r.posterUrl || r.mediaUrl}
                    alt={r.title}
                    className="w-full aspect-[3/4] object-cover"
                  />
                  <div className="p-2.5">
                    <p className="text-xs font-semibold text-white line-clamp-2">{r.title}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Wallet & Withdrawals */}
        {isOwn && tab === 'wallet' && (
          <div className="mt-4 space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-[#10B981]/18 via-[#131317] to-[#131317] border border-[#10B981]/30 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs text-zinc-300">{t.estimatedEarnings}</span>
                  <div className="text-3xl font-extrabold text-white font-mono-num mt-1">
                    ${availableUsd.toFixed(2)}
                  </div>
                  <div className="text-xs text-[#10B981] font-mono-num mt-1">
                    ≈ {(availableUsd * MAD_PER_USD).toFixed(0)} MAD · {t.rateNotice}
                  </div>
                </div>
                <Wallet className="w-8 h-8 text-[#10B981]" />
              </div>
            </div>

            <form
              onSubmit={handleRequestWithdraw}
              className="rounded-2xl bg-[#131317] border border-white/8 p-4 space-y-3"
            >
              <h2 className="text-base font-bold text-white">{t.withdrawBtn}</h2>
              <div className="grid grid-cols-2 gap-2">
                {(['MAD', 'USDT'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`h-11 rounded-xl text-sm font-bold border transition-colors ${
                      method === m
                        ? 'bg-[#10B981]/15 border-[#10B981] text-[#10B981]'
                        : 'bg-[#0A0A0C] border-white/10 text-zinc-400'
                    }`}
                  >
                    {m === 'MAD' ? 'MAD (Bank / Cash)' : 'USDT (TRC20)'}
                  </button>
                ))}
              </div>
              <input
                type="number"
                step="0.5"
                min="1"
                value={amountUsd}
                onChange={(e) => setAmountUsd(e.target.value)}
                placeholder={t.withdrawAmount}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white font-mono-num outline-none focus:border-[#10B981]"
              />
              <input
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder={t.withdrawDest}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white outline-none focus:border-[#10B981]"
              />
              <label className="h-11 px-3 rounded-xl bg-[#0A0A0C] border border-dashed border-white/15 flex items-center justify-center gap-2 text-xs text-zinc-300 cursor-pointer hover:border-[#10B981]">
                {uploadingProof ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : userProofUrl ? (
                  <Check className="w-4 h-4 text-[#10B981]" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>{userProofUrl ? t.uploadSuccess : t.withdrawProof}</span>
                <input type="file" accept="image/*" onChange={handleProofUpload} className="hidden" />
              </label>
              <button
                type="submit"
                disabled={submittingWithdraw || uploadingProof}
                className="w-full h-11 rounded-xl bg-[#10B981] hover:bg-[#0ea372] text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submittingWithdraw && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.withdrawBtn}</span>
              </button>
            </form>

            {/* History */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-zinc-200">{t.withdrawHistory}</h3>
              {withdrawals.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#131317] border border-white/8 text-center text-xs text-zinc-500">
                  {lang === 'ar' ? 'لا توجد طلبات سحب بعد' : 'No withdrawal requests yet'}
                </div>
              ) : (
                withdrawals.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-2xl bg-[#131317] border border-white/8 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-white font-mono-num">
                        ${w.amountUsd.toFixed(2)} · {w.method}
                      </span>
                      <span
                        className={`text-xs font-semibold flex items-center gap-1 ${
                          w.status === 'approved'
                            ? 'text-[#10B981]'
                            : w.status === 'rejected'
                            ? 'text-[#FF3B5C]'
                            : 'text-amber-400'
                        }`}
                      >
                        {w.status === 'approved' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : w.status === 'rejected' ? (
                          <AlertCircle className="w-3.5 h-3.5" />
                        ) : null}
                        {w.status === 'approved'
                          ? t.statusApproved
                          : w.status === 'rejected'
                          ? t.statusRejected
                          : t.statusPending}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 break-all">{w.destination}</p>
                    {w.adminNote && <p className="text-xs text-zinc-300">{w.adminNote}</p>}
                    {w.adminProofUrl && (
                      <a
                        href={w.adminProofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-[#10B981] font-semibold hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'عرض إثبات الدفع' : 'View Payment Proof'}</span>
                      </a>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {editing && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
          <form
            onSubmit={handleSaveProfile}
            className="animate-sheet-up w-full sm:max-w-md bg-[#131317] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-lg font-bold text-white">{t.editProfile}</h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center gap-4">
              <MediaImage
                src={avatarUrl}
                alt={displayName}
                className="w-16 h-16 rounded-full object-cover border border-white/15"
              />
              <label className="h-10 px-4 rounded-xl bg-white/8 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer hover:bg-white/14">
                {uploadingAvatar ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                <span>{t.changeAvatar}</span>
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </label>
            </div>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t.displayName}
              className="w-full h-11 px-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white outline-none focus:border-[#FF3B5C]"
            />
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={t.username}
              className="w-full h-11 px-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white font-mono-num outline-none focus:border-[#FF3B5C]"
            />
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={t.bio}
              className="w-full p-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white outline-none focus:border-[#FF3B5C] resize-none"
            />
            <button
              type="submit"
              disabled={savingProfile || uploadingAvatar}
              className="w-full h-11 rounded-xl bg-[#FF3B5C] text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{t.saveChanges}</span>
            </button>
          </form>
        </div>
      )}

      {/* Member Support Chat Modal */}
      {showSupportChat && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="animate-sheet-up w-full sm:max-w-md h-[74dvh] sm:h-[560px] flex flex-col bg-[#131317] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/8 flex items-center justify-between">
              <h2 className="text-base font-bold text-white">{t.supportChat}</h2>
              <button
                onClick={() => setShowSupportChat(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatMessages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-zinc-500">
                  {lang === 'ar' ? 'ابدأ محادثة مع الإدارة' : 'Start a conversation with Admin'}
                </div>
              ) : (
                chatMessages.map((m) => {
                  const mine = m.senderId === currentUser?.uid;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm ${
                          mine ? 'bg-[#FF3B5C] text-white' : 'bg-[#1D1D24] text-zinc-100'
                        }`}
                      >
                        {m.imageUrl && (
                          <a href={m.imageUrl} target="_blank" rel="noopener noreferrer" className="block mb-2">
                            <MediaImage
                              src={m.imageUrl}
                              alt="Attachment"
                              className="max-h-48 rounded-xl object-cover"
                            />
                          </a>
                        )}
                        {m.text && <p className="leading-relaxed break-words">{m.text}</p>}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <form
              onSubmit={(e) => handleSendChat(e)}
              className="p-3 border-t border-white/8 bg-[#0A0A0C] flex items-center gap-2"
            >
              <label className="min-w-[42px] h-11 rounded-xl bg-white/8 flex items-center justify-center text-zinc-300 cursor-pointer hover:bg-white/15">
                {uploadingChatImg ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ImageIcon className="w-4 h-4" />
                )}
                <input type="file" accept="image/*" onChange={handleChatImage} className="hidden" />
              </label>
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder={t.typeMessage}
                className="flex-1 h-11 px-3 rounded-xl bg-[#131317] border border-white/10 text-sm text-white outline-none focus:border-[#FF3B5C]"
              />
              <button
                type="submit"
                disabled={sendingChat || !chatText.trim()}
                className="min-w-[44px] h-11 rounded-xl bg-[#FF3B5C] text-white flex items-center justify-center disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
