import { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  Zap,
  Wallet,
  MessageSquare,
  Users,
  Loader2,
  Upload,
  Check,
  Send,
  Image as ImageIcon,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { uploadMediaFile } from '../lib/storage';
import { RECHARGE_PACKAGES, SUPER_ADMIN_EMAIL, detectVerifiedLink } from '../lib/constants';
import { getT } from '../lib/i18n';
import type {
  ChatMessage,
  Language,
  ModeratorEntry,
  ReelPost,
  UserProfile,
  WithdrawRequest,
} from '../lib/types';
import { MediaImage } from './MediaImage';

interface AdminPanelProps {
  open: boolean;
  lang: Language;
  currentUser: UserProfile | null;
  reels: ReelPost[];
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function AdminPanel({
  open,
  lang,
  currentUser,
  reels,
  onClose,
  onToast,
}: AdminPanelProps) {
  const t = getT(lang);
  const isSuperAdmin = currentUser?.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

  const [tab, setTab] = useState<'credits' | 'withdrawals' | 'chat' | 'mods'>('credits');
  const [customClicks, setCustomClicks] = useState<Record<string, string>>({});
  const [rechargingId, setRechargingId] = useState<string | null>(null);

  const [withdrawals, setWithdrawals] = useState<WithdrawRequest[]>([]);
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const [uploadingProofId, setUploadingProofId] = useState<string | null>(null);
  const [proofUrls, setProofUrls] = useState<Record<string, string>>({});

  const [allChats, setAllChats] = useState<ChatMessage[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [uploadingChatImg, setUploadingChatImg] = useState(false);

  const [mods, setMods] = useState<ModeratorEntry[]>([]);
  const [modEmail, setModEmail] = useState('');
  const [modName, setModName] = useState('');

  useEffect(() => {
    if (!open || !isSuperAdmin) return;

    const uWithdraw = onSnapshot(
      query(collection(db, 'withdrawals'), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        setWithdrawals(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WithdrawRequest, 'id'>) }))
        );
      },
      () => {}
    );

    const uChats = onSnapshot(
      query(collection(db, 'chats'), orderBy('createdAt', 'asc'), limit(100)),
      (snap) => {
        setAllChats(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }))
        );
      },
      () => {}
    );

    const uMods = onSnapshot(
      query(collection(db, 'moderators'), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        setMods(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ModeratorEntry, 'id'>) }))
        );
      },
      () => {}
    );

    return () => {
      uWithdraw();
      uChats();
      uMods();
    };
  }, [open, isSuperAdmin]);

  if (!open || !isSuperAdmin) return null;

  const liveReels = reels.filter((r) => !r.isSeed);

  const handleRecharge = async (reelId: string, amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    setRechargingId(reelId);
    try {
      await updateDoc(doc(db, 'reels', reelId), {
        creditClicks: increment(Math.round(amount)),
        updatedAt: serverTimestamp(),
      });
      onToast(lang === 'ar' ? `تم شحن +${amount} نقرة بنجاح` : `Added +${amount} clicks`);
      setCustomClicks((prev) => ({ ...prev, [reelId]: '' }));
    } finally {
      setRechargingId(null);
    }
  };

  const handleToggleAdminVerify = async (reel: ReelPost) => {
    const nextVal = !reel.promoAdminVerified;
    await updateDoc(doc(db, 'reels', reel.id), {
      promoAdminVerified: nextVal,
      promoVerified: nextVal || detectVerifiedLink(reel.promoLink).autoVerified,
      updatedAt: serverTimestamp(),
    });
    onToast(
      nextVal
        ? lang === 'ar'
          ? 'تم توثيق الرابط'
          : 'Link verified'
        : lang === 'ar'
        ? 'تم إلغاء التوثيق اليدوي'
        : 'Manual verification removed'
    );
  };

  const handleUploadAdminProof = async (wId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProofId(wId);
    try {
      const url = await uploadMediaFile(file, 'proofs');
      setProofUrls((p) => ({ ...p, [wId]: url }));
      onToast(t.uploadSuccess);
    } catch (err) {
      onToast((err as Error).message || 'Upload failed');
    } finally {
      setUploadingProofId(null);
    }
  };

  const handleUpdateWithdrawal = async (w: WithdrawRequest, status: 'approved' | 'rejected') => {
    await updateDoc(doc(db, 'withdrawals', w.id), {
      status,
      adminNote: adminNotes[w.id] ?? w.adminNote ?? '',
      adminProofUrl: proofUrls[w.id] ?? w.adminProofUrl ?? '',
      updatedAt: serverTimestamp(),
    });
    onToast(status === 'approved' ? t.statusApproved : t.statusRejected);
  };

  // Group chats by threadUserId
  const threadMap = new Map<string, { name: string; email: string; messages: ChatMessage[] }>();
  for (const m of allChats) {
    if (!threadMap.has(m.threadUserId)) {
      threadMap.set(m.threadUserId, {
        name: m.threadUserName,
        email: m.threadUserEmail,
        messages: [],
      });
    }
    threadMap.get(m.threadUserId)!.messages.push(m);
  }
  const threads = Array.from(threadMap.entries());
  const selectedThread = activeThreadId ? threadMap.get(activeThreadId) : threads[0]?.[1];
  const selectedThreadUserId = activeThreadId || threads[0]?.[0] || null;

  const handleAdminReply = async (e: React.FormEvent, imageUrl = '') => {
    e.preventDefault();
    if (!selectedThreadUserId || !selectedThread) return;
    const text = replyText.trim();
    if (!text && !imageUrl) return;
    await addDoc(collection(db, 'chats'), {
      threadUserId: selectedThreadUserId,
      threadUserName: selectedThread.name,
      threadUserEmail: selectedThread.email,
      senderId: currentUser.uid,
      senderName: 'Admin',
      senderRole: 'admin',
      text,
      imageUrl,
      createdAt: serverTimestamp(),
    });
    setReplyText('');
  };

  const handleAdminChatImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingChatImg(true);
    try {
      const url = await uploadMediaFile(file, 'chats');
      await handleAdminReply(new Event('submit') as unknown as React.FormEvent, url);
    } catch (err) {
      onToast((err as Error).message || 'Upload failed');
    } finally {
      setUploadingChatImg(false);
    }
  };

  const handleAddMod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modEmail.trim() || !modName.trim()) return;
    await addDoc(collection(db, 'moderators'), {
      email: modEmail.trim().toLowerCase(),
      name: modName.trim(),
      role: 'moderator',
      active: true,
      addedBy: currentUser.email,
      createdAt: serverTimestamp(),
    });
    setModEmail('');
    setModName('');
    onToast(lang === 'ar' ? 'تم تعيين المشرف' : 'Moderator added');
  };

  const handleToggleMod = async (mod: ModeratorEntry) => {
    await updateDoc(doc(db, 'moderators', mod.id), { active: !mod.active });
  };

  const handleRemoveMod = async (mod: ModeratorEntry) => {
    await deleteDoc(doc(db, 'moderators', mod.id));
  };

  return (
    <div className="fixed inset-0 z-[90] bg-[#0A0A0C] flex flex-col overflow-hidden">
      {/* Header */}
      <header className="pt-safe border-b border-white/10 bg-[#131317] shrink-0">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[#10B981] shrink-0" />
            <h1 className="text-base sm:text-lg font-extrabold text-white truncate">
              {t.adminPanel}
            </h1>
          </div>
          <button
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/8 text-white flex items-center justify-center hover:bg-white/15"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Tabs */}
        <div className="max-w-5xl mx-auto px-4 pb-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'credits', label: t.adminCredits, icon: Zap },
            { id: 'withdrawals', label: t.adminWithdrawals, icon: Wallet },
            { id: 'chat', label: t.adminChat, icon: MessageSquare },
            { id: 'mods', label: t.adminModerators, icon: Users },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id as typeof tab)}
                className={`h-9 px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'bg-[#FF3B5C] text-white' : 'bg-[#0A0A0C] text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto p-4 max-w-5xl w-full mx-auto">
        {tab === 'credits' && (
          <div className="space-y-3">
            {liveReels.length === 0 ? (
              <div className="p-8 text-center text-sm text-zinc-500 rounded-2xl bg-[#131317] border border-white/8">
                {lang === 'ar' ? 'لا توجد منشورات حية للشحن حالياً.' : 'No live posts to recharge yet.'}
              </div>
            ) : (
              liveReels.map((r) => {
                const totalQuota = (r.freeClickLimit ?? 25) + (r.creditClicks ?? 0);
                const linkMeta = r.promoLink
                  ? detectVerifiedLink(r.promoLink, r.promoAdminVerified)
                  : null;
                return (
                  <div
                    key={r.id}
                    className="rounded-2xl bg-[#131317] border border-white/8 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-white truncate">{r.title}</h3>
                        <p className="text-xs text-zinc-400 mt-0.5 font-mono-num">
                          @{r.authorUsername} · {r.promoClicks ?? 0} / {totalQuota} {t.clicksUsed}
                        </p>
                        {linkMeta && (
                          <div className="mt-1 flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-[11px] font-semibold inline-flex items-center gap-1 ${
                                linkMeta.verified ? 'text-[#10B981]' : 'text-zinc-400'
                              }`}
                            >
                              {linkMeta.verified && <ShieldCheck className="w-3.5 h-3.5 shrink-0" />}
                              <span>{lang === 'ar' ? linkMeta.labelAr : linkMeta.labelEn}</span>
                            </span>
                            {!linkMeta.autoVerified && (
                              <button
                                type="button"
                                onClick={() => handleToggleAdminVerify(r)}
                                className={`h-6 px-2 rounded-md text-[10px] font-bold transition-colors ${
                                  r.promoAdminVerified
                                    ? 'bg-zinc-700 text-zinc-200 hover:bg-zinc-600'
                                    : 'bg-[#10B981]/15 text-[#10B981] hover:bg-[#10B981]/25'
                                }`}
                              >
                                {r.promoAdminVerified
                                  ? lang === 'ar'
                                    ? 'إلغاء التوثيق'
                                    : 'Unverify'
                                  : lang === 'ar'
                                  ? 'توثيق الرابط'
                                  : 'Verify Link'}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      <span className="text-xs font-mono-num text-[#10B981] shrink-0">
                        +{r.creditClicks ?? 0}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {RECHARGE_PACKAGES.map((pkg) => (
                        <button
                          key={pkg}
                          disabled={rechargingId === r.id}
                          onClick={() => handleRecharge(r.id, pkg)}
                          className="h-9 px-3 rounded-lg bg-[#10B981]/15 border border-[#10B981]/30 text-[#10B981] text-xs font-bold font-mono-num hover:bg-[#10B981]/25 disabled:opacity-50"
                        >
                          +{pkg}
                        </button>
                      ))}
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="1"
                          value={customClicks[r.id] || ''}
                          onChange={(e) =>
                            setCustomClicks((p) => ({ ...p, [r.id]: e.target.value }))
                          }
                          placeholder={t.customClicks}
                          className="w-28 h-9 px-2.5 rounded-lg bg-[#0A0A0C] border border-white/10 text-xs text-white font-mono-num outline-none focus:border-[#10B981]"
                        />
                        <button
                          disabled={rechargingId === r.id}
                          onClick={() =>
                            handleRecharge(r.id, Number(customClicks[r.id] || 0))
                          }
                          className="h-9 px-3 rounded-lg bg-[#FF3B5C] text-white text-xs font-bold"
                        >
                          {t.recharge}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'withdrawals' && (
          <div className="space-y-3">
            {withdrawals.length === 0 ? (
              <div className="p-8 text-center text-sm text-zinc-500 rounded-2xl bg-[#131317] border border-white/8">
                {lang === 'ar' ? 'لا توجد طلبات سحب.' : 'No withdrawal requests.'}
              </div>
            ) : (
              withdrawals.map((w) => (
                <div
                  key={w.id}
                  className="rounded-2xl bg-[#131317] border border-white/8 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-white">
                        {w.userName}{' '}
                        <span className="text-xs text-zinc-400 font-normal">({w.userEmail})</span>
                      </div>
                      <div className="text-xs text-[#10B981] font-mono-num mt-0.5">
                        ${w.amountUsd.toFixed(2)} · {w.method} · {w.destination}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-zinc-300">
                      {w.status === 'approved'
                        ? t.statusApproved
                        : w.status === 'rejected'
                        ? t.statusRejected
                        : t.statusPending}
                    </span>
                  </div>

                  {w.userProofUrl && (
                    <a
                      href={w.userProofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'مرفق العضو' : 'Member Attachment'}</span>
                    </a>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={adminNotes[w.id] ?? w.adminNote ?? ''}
                      onChange={(e) => setAdminNotes((p) => ({ ...p, [w.id]: e.target.value }))}
                      placeholder={t.adminNote}
                      className="flex-1 h-10 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-xs text-white outline-none focus:border-[#10B981]"
                    />
                    <label className="h-10 px-3 rounded-xl bg-white/8 text-xs text-zinc-200 flex items-center justify-center gap-1.5 cursor-pointer hover:bg-white/14 shrink-0">
                      {uploadingProofId === w.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : proofUrls[w.id] || w.adminProofUrl ? (
                        <Check className="w-3.5 h-3.5 text-[#10B981]" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{t.attachProof}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleUploadAdminProof(w.id, e)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleUpdateWithdrawal(w, 'approved')}
                      className="flex-1 h-10 rounded-xl bg-[#10B981] text-white text-xs font-bold hover:bg-[#0ea372]"
                    >
                      {t.approvePay}
                    </button>
                    <button
                      onClick={() => handleUpdateWithdrawal(w, 'rejected')}
                      className="flex-1 h-10 rounded-xl bg-[#FF3B5C]/15 border border-[#FF3B5C]/30 text-[#FF3B5C] text-xs font-bold hover:bg-[#FF3B5C]/25"
                    >
                      {t.reject}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'chat' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[calc(100dvh-160px)]">
            <div className="rounded-2xl bg-[#131317] border border-white/8 overflow-y-auto p-2 space-y-1">
              {threads.length === 0 ? (
                <div className="p-6 text-center text-xs text-zinc-500">{t.noThreads}</div>
              ) : (
                threads.map(([uid, info]) => (
                  <button
                    key={uid}
                    onClick={() => setActiveThreadId(uid)}
                    className={`w-full text-start p-3 rounded-xl transition-colors ${
                      selectedThreadUserId === uid
                        ? 'bg-[#FF3B5C]/15 text-white'
                        : 'text-zinc-300 hover:bg-white/5'
                    }`}
                  >
                    <div className="text-sm font-bold truncate">{info.name}</div>
                    <div className="text-[11px] text-zinc-400 truncate">{info.email}</div>
                  </button>
                ))
              )}
            </div>

            <div className="md:col-span-2 rounded-2xl bg-[#131317] border border-white/8 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {!selectedThread ? (
                  <div className="h-full flex items-center justify-center text-xs text-zinc-500">
                    {t.noThreads}
                  </div>
                ) : (
                  selectedThread.messages.map((m) => {
                    const isAdminMsg = m.senderRole === 'admin';
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isAdminMsg ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm ${
                            isAdminMsg ? 'bg-[#10B981] text-white' : 'bg-[#1D1D24] text-zinc-100'
                          }`}
                        >
                          {m.imageUrl && (
                            <a href={m.imageUrl} target="_blank" rel="noopener noreferrer" className="block mb-2">
                              <MediaImage
                                src={m.imageUrl}
                                alt="Chat attachment"
                                className="max-h-48 rounded-xl object-cover"
                              />
                            </a>
                          )}
                          {m.text && <p className="break-words">{m.text}</p>}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              {selectedThreadUserId && (
                <form
                  onSubmit={(e) => handleAdminReply(e)}
                  className="p-3 border-t border-white/8 bg-[#0A0A0C] flex items-center gap-2"
                >
                  <label className="min-w-[42px] h-11 rounded-xl bg-white/8 flex items-center justify-center text-zinc-300 cursor-pointer hover:bg-white/15">
                    {uploadingChatImg ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImageIcon className="w-4 h-4" />
                    )}
                    <input type="file" accept="image/*" onChange={handleAdminChatImage} className="hidden" />
                  </label>
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={t.typeMessage}
                    className="flex-1 h-11 px-3 rounded-xl bg-[#131317] border border-white/10 text-sm text-white outline-none focus:border-[#10B981]"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim()}
                    className="min-w-[44px] h-11 rounded-xl bg-[#10B981] text-white flex items-center justify-center disabled:opacity-40"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {tab === 'mods' && (
          <div className="space-y-4">
            <form
              onSubmit={handleAddMod}
              className="rounded-2xl bg-[#131317] border border-white/8 p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
            >
              <input
                type="text"
                required
                value={modName}
                onChange={(e) => setModName(e.target.value)}
                placeholder={t.modName}
                className="h-11 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white outline-none focus:border-[#10B981]"
              />
              <input
                type="email"
                required
                value={modEmail}
                onChange={(e) => setModEmail(e.target.value)}
                placeholder={t.modEmail}
                className="h-11 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white outline-none focus:border-[#10B981]"
              />
              <button
                type="submit"
                className="h-11 px-4 rounded-xl bg-[#FF3B5C] text-white text-sm font-bold hover:bg-[#e73050]"
              >
                {t.addModerator}
              </button>
            </form>

            <div className="space-y-2.5">
              {mods.map((mod) => (
                <div
                  key={mod.id}
                  className="rounded-2xl bg-[#131317] border border-white/8 p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">{mod.name}</div>
                    <div className="text-xs text-zinc-400 truncate">
                      {mod.email} · {mod.active ? t.activate : t.suspend}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleToggleMod(mod)}
                      className={`h-9 px-3 rounded-lg text-xs font-bold ${
                        mod.active
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-[#10B981]/15 text-[#10B981]'
                      }`}
                    >
                      {mod.active ? t.suspend : t.activate}
                    </button>
                    <button
                      onClick={() => handleRemoveMod(mod)}
                      className="h-9 w-9 rounded-lg bg-[#FF3B5C]/12 text-[#FF3B5C] flex items-center justify-center"
                      aria-label={t.remove}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
