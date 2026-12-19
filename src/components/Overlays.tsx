import { useEffect, useState } from 'react';
import {
  X,
  Search,
  Send,
  ShieldCheck,
  AlertTriangle,
  Check,
  Loader2,
  Globe,
} from 'lucide-react';
import {
  addDoc,
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, signInWithGoogle } from '../lib/firebase';
import { COUNTRIES, LEGAL_DOCS, toMillis } from '../lib/constants';
import type { Language, LegalDocKey, ReelComment, ReelPost, UserProfile } from '../lib/types';
import { getT } from '../lib/i18n';
import { MediaImage } from './MediaImage';

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] pointer-events-none px-4 w-full max-w-xs flex justify-center">
      <div className="animate-sheet-up bg-[#18181F]/95 backdrop-blur-md border border-white/12 text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2">
        <Check className="w-4 h-4 text-[#10B981] shrink-0" />
        <span className="truncate">{message}</span>
      </div>
    </div>
  );
}

export function AuthModal({
  open,
  lang,
  onClose,
}: {
  open: boolean;
  lang: Language;
  onClose: () => void;
}) {
  const t = getT(lang);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleGoogle = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await signInWithGoogle();
      if (res) onClose();
    } catch {
      setError(t.authError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
      <div className="animate-sheet-up w-full sm:max-w-md bg-[#131317] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl p-6 pb-8">
        <div className="w-10 h-1 bg-white/15 rounded-full mx-auto mb-5 sm:hidden" />
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl font-bold text-white">{t.signInTitle}</h2>
            <p className="text-sm text-zinc-400 mt-1.5 leading-relaxed">{t.signInDesc}</p>
          </div>
          <button
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#FF3B5C]/10 border border-[#FF3B5C]/30 text-[#FF3B5C] text-sm">
            {error}
          </div>
        )}

        <button
          onClick={handleGoogle}
          disabled={loading}
          className="w-full h-12 rounded-xl bg-white text-[#0A0A0C] font-semibold text-sm flex items-center justify-center gap-3 hover:bg-zinc-100 active:scale-[0.98] transition disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t.signingIn}</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{t.signInGoogle}</span>
            </>
          )}
        </button>

        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-zinc-500">
          <ShieldCheck className="w-4 h-4 text-[#10B981]" />
          <span>{t.freeClicksNote}</span>
        </div>
      </div>
    </div>
  );
}

export function SearchModal({
  open,
  lang,
  value,
  onChange,
  onClose,
}: {
  open: boolean;
  lang: Language;
  value: string;
  onChange: (val: string) => void;
  onClose: () => void;
}) {
  const t = getT(lang);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[75] flex items-start justify-center bg-black/75 backdrop-blur-sm p-4 pt-16">
      <div className="animate-sheet-up w-full max-w-lg bg-[#131317] border border-white/10 rounded-2xl p-4 shadow-2xl">
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2.5 bg-[#0A0A0C] border border-white/10 rounded-xl px-3 h-11 focus-within:border-[#FF3B5C]">
            <Search className="w-4 h-4 text-zinc-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 outline-none"
            />
            {value && (
              <button
                onClick={() => onChange('')}
                className="text-zinc-400 hover:text-white p-1"
                aria-label="Clear"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            onClick={onClose}
            className="h-11 px-4 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-[#e73050] transition-colors"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CountryModal({
  open,
  lang,
  selectedCode,
  onSelect,
  onClose,
}: {
  open: boolean;
  lang: Language;
  selectedCode: string;
  onSelect: (code: string) => void;
  onClose: () => void;
}) {
  const t = getT(lang);
  const [filter, setFilter] = useState('');

  if (!open) return null;

  const list = COUNTRIES.filter((c) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return (
      c.nameAr.toLowerCase().includes(q) ||
      c.nameEn.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
      <div className="animate-sheet-up w-full sm:max-w-md max-h-[82dvh] flex flex-col bg-[#131317] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/8 shrink-0">
          <div className="w-10 h-1 bg-white/15 rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#FF3B5C]" />
              <h2 className="text-base font-bold text-white">{t.filterCountry}</h2>
            </div>
            <button
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/5"
              aria-label={t.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={t.search}
            className="w-full h-10 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-[#FF3B5C]"
          />
        </div>

        <div className="overflow-y-auto p-3 grid grid-cols-1 gap-1">
          {list.map((c) => {
            const active = c.code === selectedCode;
            return (
              <button
                key={c.code}
                onClick={() => {
                  onSelect(c.code);
                  onClose();
                }}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl flex items-center justify-between text-sm transition-colors ${
                  active
                    ? 'bg-[#FF3B5C]/15 text-white font-semibold'
                    : 'text-zinc-300 hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span className="text-base">{c.flag}</span>
                  <span>{lang === 'ar' ? c.nameAr : c.nameEn}</span>
                </span>
                {active && <Check className="w-4 h-4 text-[#FF3B5C] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CommentsSheet({
  reel,
  lang,
  userProfile,
  onRequireAuth,
  onClose,
}: {
  reel: ReelPost | null;
  lang: Language;
  userProfile: UserProfile | null;
  onRequireAuth: () => void;
  onClose: () => void;
}) {
  const t = getT(lang);
  const [comments, setComments] = useState<ReelComment[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!reel) return;
    const q = query(
      collection(db, 'reels', reel.id, 'comments'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ReelComment[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ReelComment, 'id'>),
        }));
        setComments(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `reels/${reel.id}/comments`);
        setComments([]);
      }
    );
    return () => unsub();
  }, [reel]);

  if (!reel) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const payload = {
        reelId: reel.id,
        userId: userProfile.uid,
        userName: userProfile.displayName,
        userAvatar: userProfile.photoURL,
        text: body,
        createdAt: serverTimestamp(),
      };
      await addDoc(collection(db, 'reels', reel.id, 'comments'), payload);
      if (!reel.isSeed) {
        await updateDoc(doc(db, 'reels', reel.id), {
          commentsCount: increment(1),
        }).catch(() => {});
      }
      setText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="animate-sheet-up w-full sm:max-w-md h-[70dvh] sm:h-[540px] flex flex-col bg-[#131317] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-white/8 shrink-0">
          <div className="w-10 h-1 bg-white/15 rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span>{t.comments}</span>
              <span className="text-xs text-zinc-400 font-mono-num">{comments.length}</span>
            </h2>
            <button
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/5"
              aria-label={t.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {comments.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-zinc-500 text-center px-6">
              {t.noComments}
            </div>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="flex items-start gap-3">
                <MediaImage
                  src={c.userAvatar}
                  alt={c.userName}
                  className="w-9 h-9 rounded-full object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-white truncate">{c.userName}</span>
                    <span className="text-zinc-500">·</span>
                    <span className="text-zinc-500 font-mono-num">
                      {new Date(toMillis(c.createdAt) || Date.now()).toLocaleDateString(
                        lang === 'ar' ? 'ar-MA' : 'en-US'
                      )}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-200 mt-1 break-words leading-relaxed">{c.text}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-3 border-t border-white/8 flex items-center gap-2 shrink-0 bg-[#0A0A0C]">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={userProfile ? t.writeComment : t.loginRequired}
            onFocus={() => {
              if (!userProfile) onRequireAuth();
            }}
            className="flex-1 h-11 px-3.5 rounded-xl bg-[#131317] border border-white/10 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-[#FF3B5C]"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="min-w-[44px] h-11 rounded-xl bg-[#FF3B5C] text-white flex items-center justify-center hover:bg-[#e73050] disabled:opacity-40 transition-colors"
            aria-label={t.send}
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}

export function ReportModal({
  reel,
  lang,
  userProfile,
  onRequireAuth,
  onSuccess,
  onClose,
}: {
  reel: ReelPost | null;
  lang: Language;
  userProfile: UserProfile | null;
  onRequireAuth: () => void;
  onSuccess: (msg: string) => void;
  onClose: () => void;
}) {
  const t = getT(lang);
  const [reason, setReason] = useState<string>(t.reportReasons[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!reel) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'reports'), {
        reelId: reel.id,
        reelTitle: reel.title,
        reason: details.trim() ? `${reason}: ${details.trim()}` : reason,
        reporterId: userProfile.uid,
        reporterEmail: userProfile.email,
        createdAt: serverTimestamp(),
        status: 'open',
      });
      onSuccess(t.reportSent);
      setDetails('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="animate-sheet-up w-full sm:max-w-md bg-[#131317] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-white font-bold text-base">
            <AlertTriangle className="w-5 h-5 text-[#FF3B5C]" />
            <span>{t.reportTitle}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2 mb-4">
          {t.reportReasons.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReason(r)}
              className={`w-full text-start px-3.5 py-2.5 rounded-xl text-sm border transition-colors ${
                reason === r
                  ? 'border-[#FF3B5C] bg-[#FF3B5C]/12 text-white font-medium'
                  : 'border-white/8 bg-[#0A0A0C] text-zinc-300 hover:border-white/20'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <textarea
          rows={3}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder={t.reportPlaceholder}
          className="w-full p-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-[#FF3B5C] mb-4 resize-none"
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl border border-white/10 text-zinc-300 text-sm font-medium hover:bg-white/5"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 h-11 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold hover:bg-[#e73050] disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t.submitReport}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export function LegalModal({
  docKey,
  lang,
  onClose,
}: {
  docKey: LegalDocKey | null;
  lang: Language;
  onClose: () => void;
}) {
  if (!docKey) return null;
  const docData = LEGAL_DOCS[docKey];
  const title = lang === 'ar' ? docData.titleAr : docData.titleEn;
  const body = lang === 'ar' ? docData.bodyAr : docData.bodyEn;

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
      <div className="animate-sheet-up w-full sm:max-w-lg max-h-[82dvh] flex flex-col bg-[#131317] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <button
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
          {body}
        </div>
      </div>
    </div>
  );
}
