import { useEffect, useRef, useState } from 'react';
import {
  Search,
  Share2,
  Globe,
  Heart,
  MessageCircle,
  Bookmark,
  Flag,
  Volume2,
  VolumeX,
  Plus,
  Check,
  Copy,
  ExternalLink,
  ShieldCheck,
  Play,
  Pause,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  COUNTRIES,
  detectVerifiedLink,
  formatCompactNumber,
  getCategoryLabel,
  getCountryLabel,
  normalizeExternalUrl,
} from '../lib/constants';
import { getT } from '../lib/i18n';
import type { Language, ReelPost, UserProfile } from '../lib/types';
import { MediaImage } from './MediaImage';

interface ReelsFeedProps {
  reels: ReelPost[];
  lang: Language;
  selectedCategory: string;
  selectedCountry: string;
  searchQuery: string;
  userProfile: UserProfile | null;
  onToggleLang: () => void;
  onOpenSearch: () => void;
  onShareApp: () => void;
  onOpenCountry: () => void;
  onSelectCategory: (cat: string) => void;
  onResetFilters: () => void;
  onLike: (reel: ReelPost) => void;
  onSave: (reel: ReelPost) => void;
  onFollow: (authorId: string) => void;
  onOpenComments: (reel: ReelPost) => void;
  onOpenReport: (reel: ReelPost) => void;
  onPromoClick: (reel: ReelPost) => void;
  onViewReel: (reel: ReelPost) => void;
  onOpenCreatorProfile: (username: string) => void;
  onToast: (msg: string) => void;
}

export function ReelsFeed({
  reels,
  lang,
  selectedCategory,
  selectedCountry,
  searchQuery,
  userProfile,
  onToggleLang,
  onOpenSearch,
  onShareApp,
  onOpenCountry,
  onSelectCategory,
  onResetFilters,
  onLike,
  onSave,
  onFollow,
  onOpenComments,
  onOpenReport,
  onPromoClick,
  onViewReel,
  onOpenCreatorProfile,
  onToast,
}: ReelsFeedProps) {
  const t = getT(lang);
  const [muted, setMuted] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pausedIds, setPausedIds] = useState<Record<string, boolean>>({});
  const [heartAnimId, setHeartAnimId] = useState<string | null>(null);
  const [expandedPromoId, setExpandedPromoId] = useState<string | null>(null);
  const viewedIdsRef = useRef<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement | null>(null);

  const countryObj = COUNTRIES.find((c) => c.code === selectedCountry);
  const expandedReel = expandedPromoId
    ? reels.find((r) => r.id === expandedPromoId) || null
    : null;
  const OfferArrow = lang === 'ar' ? ChevronLeft : ChevronRight;

  useEffect(() => {
    if (!expandedPromoId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedPromoId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedPromoId]);

  useEffect(() => {
    const activeReel = reels[activeIndex];
    if (!activeReel) return;
    if (!viewedIdsRef.current.has(activeReel.id)) {
      viewedIdsRef.current.add(activeReel.id);
      const timer = setTimeout(() => onViewReel(activeReel), 1200);
      return () => clearTimeout(timer);
    }
  }, [activeIndex, reels, onViewReel]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => {
      const idx = Math.round(el.scrollTop / Math.max(el.clientHeight, 1));
      if (idx !== activeIndex && idx >= 0 && idx < reels.length) {
        setActiveIndex(idx);
      }
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [activeIndex, reels.length]);

  const handleCopyCode = async (reel: ReelPost) => {
    if (!reel.promoCode) return;
    try {
      await navigator.clipboard.writeText(reel.promoCode);
    } catch {
      // ignore clipboard errors in restricted iframes
    }
    setCopiedId(reel.id);
    onToast(`${t.copied}: ${reel.promoCode}`);
    setTimeout(() => setCopiedId((prev) => (prev === reel.id ? null : prev)), 2000);
  };

  const toggleVideoPlay = (id: string) => {
    const videoEl = document.getElementById(`reel-video-${id}`) as HTMLVideoElement | null;
    if (!videoEl) return;
    if (videoEl.paused) {
      videoEl.play().catch(() => {});
      setPausedIds((p) => ({ ...p, [id]: false }));
    } else {
      videoEl.pause();
      setPausedIds((p) => ({ ...p, [id]: true }));
    }
  };

  return (
    <div className="relative w-full h-[100dvh] bg-[#0A0A0C] overflow-hidden select-none">
      {/* Compact single-row floating header */}
      <header className="fixed top-0 left-0 right-0 z-40 pt-safe bg-gradient-to-b from-black/85 via-black/45 to-transparent pointer-events-none">
        <div className="max-w-5xl mx-auto px-3 h-12 flex items-center justify-between gap-2 pointer-events-auto">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-7 h-7 rounded-lg bg-[#FF3B5C] flex items-center justify-center shrink-0">
              <Play className="w-3.5 h-3.5 text-white fill-white" />
            </span>
            <span className="text-base font-extrabold tracking-tight text-white whitespace-nowrap">
              {t.brand}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={onOpenSearch}
              className="min-w-[38px] min-h-[38px] rounded-xl bg-black/35 backdrop-blur-md text-white flex items-center justify-center hover:bg-white/15 transition-colors"
              aria-label={t.search}
              title={t.search}
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              onClick={onShareApp}
              className="min-w-[38px] min-h-[38px] rounded-xl bg-black/35 backdrop-blur-md text-white flex items-center justify-center hover:bg-white/15 transition-colors"
              aria-label={t.shareApp}
              title={t.shareApp}
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={onOpenCountry}
              className="h-[38px] px-2.5 rounded-xl bg-black/35 backdrop-blur-md text-white text-xs font-semibold flex items-center gap-1 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
              aria-label={t.filterCountry}
              title={t.filterCountry}
            >
              {countryObj ? (
                <span>{countryObj.flag}</span>
              ) : (
                <Globe className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline max-w-[72px] truncate">
                {countryObj
                  ? lang === 'ar'
                    ? countryObj.nameAr
                    : countryObj.nameEn
                  : t.allCountries}
              </span>
            </button>
            <button
              onClick={onToggleLang}
              className="h-[38px] px-2.5 rounded-xl bg-black/35 backdrop-blur-md border border-white/15 text-white text-xs font-bold hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 font-mono-num"
            >
              {t.langToggle}
            </button>
          </div>
        </div>

        {/* Single-line horizontal scrollable category tabs */}
        <div className="max-w-5xl mx-auto px-3 pb-2 pointer-events-auto">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => onSelectCategory(cat.id)}
                  className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#FF3B5C] text-white'
                      : 'bg-black/35 backdrop-blur-md text-zinc-200 hover:bg-white/15'
                  }`}
                >
                  {lang === 'ar' ? cat.labelAr : cat.labelEn}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main vertical CSS Scroll Snap feed */}
      {reels.length === 0 ? (
        <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center gap-4">
          <p className="text-zinc-300 text-base font-medium">{t.emptyFeed}</p>
          {(searchQuery || selectedCountry !== 'GLOBAL' || selectedCategory !== 'all') && (
            <button
              onClick={onResetFilters}
              className="px-5 py-2.5 rounded-xl bg-[#FF3B5C] text-white text-sm font-semibold hover:bg-[#e73050] transition-colors"
            >
              {t.resetFilters}
            </button>
          )}
        </div>
      ) : (
        <div
          ref={containerRef}
          className="reels-snap w-full h-[100dvh] overflow-y-scroll no-scrollbar"
        >
          {reels.map((reel, idx) => {
            const isActive = idx === activeIndex;
            const liked = Boolean(userProfile?.likedReelIds?.includes(reel.id));
            const saved = Boolean(userProfile?.savedReelIds?.includes(reel.id));
            const isFollowing = Boolean(userProfile?.followingIds?.includes(reel.authorId));
            const totalQuota = (reel.freeClickLimit ?? 25) + (reel.creditClicks ?? 0);
            const remainingClicks = Math.max(0, totalQuota - (reel.promoClicks ?? 0));
            const promoExhausted = remainingClicks <= 0;
            const isOwner = userProfile?.uid === reel.authorId;

            return (
              <section
                key={reel.id}
                className="reel-slide relative w-full h-[100dvh] flex items-center justify-center bg-[#0A0A0C]"
              >
                {/* Responsive Reel Frame: edge-to-edge on mobile, crisp 9:16 theater stage on desktop */}
                <div className="relative w-full h-full lg:w-[460px] lg:h-[calc(100dvh-28px)] lg:rounded-2xl lg:overflow-hidden lg:border lg:border-white/10 bg-[#101014]">
                  {reel.mediaType === 'video' ? (
                    <video
                      id={`reel-video-${reel.id}`}
                      src={reel.mediaUrl}
                      poster={reel.posterUrl}
                      muted={muted}
                      loop
                      playsInline
                      autoPlay={isActive}
                      onClick={() => toggleVideoPlay(reel.id)}
                      className="w-full h-full object-cover cursor-pointer"
                    />
                  ) : (
                    <MediaImage
                      src={reel.mediaUrl}
                      alt={reel.title}
                      className="w-full h-full object-cover"
                    />
                  )}

                  {/* Subtle pause affordance */}
                  {reel.mediaType === 'video' && pausedIds[reel.id] && (
                    <button
                      onClick={() => toggleVideoPlay(reel.id)}
                      className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-black/55 backdrop-blur-md flex items-center justify-center text-white"
                      aria-label="Play"
                    >
                      <Pause className="w-7 h-7 fill-white" />
                    </button>
                  )}

                  {/* Contrast scrims */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-black/90 via-black/50 to-transparent" />

                  {/* Vertical Side Action Rail (respects RTL/LTR end side) */}
                  <aside
                    className={`absolute bottom-[82px] ${
                      lang === 'ar' ? 'left-3' : 'right-3'
                    } z-20 flex flex-col items-center gap-3.5`}
                  >
                    {/* Author avatar + follow button */}
                    <div className="relative mb-1">
                      <button
                        onClick={() => onOpenCreatorProfile(reel.authorUsername)}
                        className="block w-11 h-11 rounded-full overflow-hidden border-2 border-white/80 bg-[#131317]"
                        aria-label={reel.authorName}
                      >
                        <MediaImage
                          src={reel.authorAvatar}
                          alt={reel.authorName}
                          className="w-full h-full object-cover"
                        />
                      </button>
                      {!isOwner && (
                        <button
                          onClick={() => onFollow(reel.authorId)}
                          className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center text-white transition-colors ${
                            isFollowing ? 'bg-[#10B981]' : 'bg-[#FF3B5C]'
                          }`}
                          aria-label={isFollowing ? t.following : t.follow}
                          title={isFollowing ? t.following : t.follow}
                        >
                          {isFollowing ? (
                            <Check className="w-3 h-3 stroke-[3]" />
                          ) : (
                            <Plus className="w-3 h-3 stroke-[3]" />
                          )}
                        </button>
                      )}
                    </div>

                    {/* Like */}
                    <button
                      onClick={() => {
                        setHeartAnimId(reel.id);
                        setTimeout(() => setHeartAnimId(null), 300);
                        onLike(reel);
                      }}
                      className="flex flex-col items-center gap-1 min-w-[44px]"
                      aria-label={t.like}
                    >
                      <span
                        className={`w-11 h-11 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center transition-colors ${
                          liked ? 'text-[#FF3B5C]' : 'text-white hover:bg-white/15'
                        } ${heartAnimId === reel.id ? 'animate-heart-pop' : ''}`}
                      >
                        <Heart className={`w-5 h-5 ${liked ? 'fill-[#FF3B5C]' : ''}`} />
                      </span>
                      <span className="text-[11px] font-semibold text-white font-mono-num drop-shadow">
                        {formatCompactNumber(reel.likes)}
                      </span>
                    </button>

                    {/* Comments */}
                    <button
                      onClick={() => onOpenComments(reel)}
                      className="flex flex-col items-center gap-1 min-w-[44px]"
                      aria-label={t.comments}
                    >
                      <span className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/15 transition-colors">
                        <MessageCircle className="w-5 h-5" />
                      </span>
                      <span className="text-[11px] font-semibold text-white font-mono-num drop-shadow">
                        {formatCompactNumber(reel.commentsCount)}
                      </span>
                    </button>

                    {/* Save */}
                    <button
                      onClick={() => onSave(reel)}
                      className="flex flex-col items-center gap-1 min-w-[44px]"
                      aria-label={t.save}
                    >
                      <span
                        className={`w-11 h-11 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center transition-colors ${
                          saved ? 'text-[#FF3B5C]' : 'text-white hover:bg-white/15'
                        }`}
                      >
                        <Bookmark className={`w-5 h-5 ${saved ? 'fill-[#FF3B5C]' : ''}`} />
                      </span>
                      <span className="text-[11px] font-semibold text-white font-mono-num drop-shadow">
                        {formatCompactNumber(reel.saves)}
                      </span>
                    </button>

                    {/* Report */}
                    <button
                      onClick={() => onOpenReport(reel)}
                      className="flex flex-col items-center min-w-[44px]"
                      aria-label={t.report}
                      title={t.report}
                    >
                      <span className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-zinc-200 hover:text-[#FF3B5C] hover:bg-white/15 transition-colors">
                        <Flag className="w-4 h-4" />
                      </span>
                    </button>

                    {/* Mute / Unmute */}
                    <button
                      onClick={() => setMuted((m) => !m)}
                      className="flex flex-col items-center min-w-[44px]"
                      aria-label={muted ? t.unmute : t.mute}
                      title={muted ? t.unmute : t.mute}
                    >
                      <span className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/15 transition-colors">
                        {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </span>
                    </button>
                  </aside>

                  {/* Bottom Content Overlay: Creator & Caption, with slim Compact Banner directly above Bottom Bar */}
                  <div className="absolute bottom-[68px] inset-x-3 z-20 flex flex-col gap-2">
                    {/* Creator line & quiet unboxed metadata */}
                    <div className={`space-y-1 ${lang === 'ar' ? 'pl-[54px]' : 'pr-[54px]'}`}>
                      <button
                        onClick={() => onOpenCreatorProfile(reel.authorUsername)}
                        className="text-sm font-bold text-white hover:underline inline-flex items-center gap-1.5"
                      >
                        <span>@{reel.authorUsername}</span>
                      </button>
                      <div className="flex items-center gap-1.5 text-[11px] text-zinc-300/90 flex-wrap">
                        <span>{getCategoryLabel(reel.category, lang)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{getCountryLabel(reel.country, lang)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">
                          {formatCompactNumber(reel.views)} {t.viewsLabel}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2">
                        {reel.title}
                      </h3>
                      {reel.caption && (
                        <p className="text-xs text-zinc-200/90 line-clamp-2 leading-relaxed">
                          {reel.caption}
                        </p>
                      )}
                    </div>

                    {/* Stage 1: Slim Compact Promo Banner (max 44px height, max 78% width, bottom-most above nav bar) */}
                    {reel.promoEnabled && reel.promoLink && !promoExhausted && (() => {
                      const linkMeta = detectVerifiedLink(reel.promoLink, reel.promoAdminVerified);
                      return (
                        <button
                          type="button"
                          onClick={() => setExpandedPromoId(reel.id)}
                          className="w-fit max-w-[78%] h-[40px] rounded-xl bg-black/65 hover:bg-black/80 backdrop-blur-md border border-white/12 px-2 flex items-center gap-1.5 text-start active:scale-[0.99] transition"
                          aria-label={`${t.viewOffer}: ${reel.promoTitle || reel.title}`}
                        >
                          <MediaImage
                            src={reel.promoImage || reel.posterUrl || reel.mediaUrl}
                            alt={reel.promoTitle || reel.title}
                            className="w-7 h-7 rounded-md object-cover shrink-0 bg-black/40"
                          />
                          <div className="min-w-0 flex flex-col justify-center leading-tight">
                            <span className="text-[11px] font-bold text-white truncate">
                              {reel.promoTitle || reel.title}
                            </span>
                            <span
                              className={`inline-flex items-center gap-0.5 text-[10px] font-semibold truncate ${
                                linkMeta.verified ? 'text-[#10B981]' : 'text-zinc-400'
                              }`}
                            >
                              {linkMeta.verified && (
                                <ShieldCheck
                                  className="w-3 h-3 text-[#10B981] shrink-0"
                                  aria-label={lang === 'ar' ? 'موثق' : 'Verified'}
                                />
                              )}
                              <span className="truncate">
                                {linkMeta.verified
                                  ? `${linkMeta.platformName} · ${lang === 'ar' ? 'موثق' : 'Verified'}`
                                  : `${linkMeta.cleanHost} · ${lang === 'ar' ? 'رابط خارجي' : 'External'}`}
                              </span>
                            </span>
                          </div>
                          <span className="text-[10px] font-medium text-zinc-300 font-mono-num whitespace-nowrap shrink-0 ps-0.5">
                            {remainingClicks} {lang === 'ar' ? 'نقرة' : 'clicks'}
                          </span>
                          <OfferArrow className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
                        </button>
                      );
                    })()}

                    {/* Quiet paused notice only shown to owner when 25 free clicks + credits are used up */}
                    {reel.promoEnabled && promoExhausted && isOwner && (
                      <div className="w-fit max-w-[78%] rounded-xl bg-amber-500/12 border border-amber-400/25 px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] text-amber-200">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{t.promoPaused}</span>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Stage 2: Expanded Promo Product Bottom Sheet Card */}
      {expandedReel && expandedReel.promoLink && (() => {
        const totalQuota = (expandedReel.freeClickLimit ?? 25) + (expandedReel.creditClicks ?? 0);
        const remainingClicks = Math.max(0, totalQuota - (expandedReel.promoClicks ?? 0));
        const linkMeta = detectVerifiedLink(expandedReel.promoLink, expandedReel.promoAdminVerified);

        return (
          <div
            className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
            onClick={() => setExpandedPromoId(null)}
            role="dialog"
            aria-modal="true"
            aria-label={expandedReel.promoTitle || expandedReel.title}
          >
            <div
              className="animate-sheet-up relative w-full sm:max-w-md max-h-[48dvh] overflow-y-auto bg-[#131317]/98 backdrop-blur-md border-t sm:border border-white/12 rounded-t-3xl sm:rounded-2xl shadow-2xl p-3.5 pb-4 pb-safe flex flex-col gap-2.5"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag handle (mobile) */}
              <div className="w-9 h-1 bg-white/20 rounded-full mx-auto -mt-1 sm:hidden shrink-0" />

              {/* Horizontal Header: 64x64px product image + title & verification + close button */}
              <div className="flex items-start gap-2.5">
                <MediaImage
                  src={expandedReel.promoImage || expandedReel.posterUrl || expandedReel.mediaUrl}
                  alt={expandedReel.promoTitle || expandedReel.title}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#0A0A0C] border border-white/10"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] flex-wrap">
                    {linkMeta.verified ? (
                      <span className="inline-flex items-center gap-1 text-[#10B981] font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {linkMeta.platformName} · {lang === 'ar' ? 'موثق' : 'Verified'}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-zinc-400 font-medium">
                        <span>
                          {linkMeta.cleanHost} · {lang === 'ar' ? 'رابط خارجي' : 'External Link'}
                        </span>
                      </span>
                    )}
                    <span className="text-zinc-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-zinc-400 font-mono-num">
                      {remainingClicks} {t.clicksRemaining}
                    </span>
                  </div>
                  <h2 className="text-sm font-extrabold text-white leading-snug line-clamp-2 mt-0.5">
                    {expandedReel.promoTitle || expandedReel.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setExpandedPromoId(null)}
                  className="min-w-[34px] min-h-[34px] rounded-full bg-white/8 hover:bg-white/15 text-zinc-200 flex items-center justify-center shrink-0 transition-colors"
                  aria-label={t.close}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Short Description (max 2 lines, small text) */}
              <p className="text-xs text-zinc-300 leading-relaxed line-clamp-2">
                {expandedReel.caption || expandedReel.title}
              </p>

              {/* Compact Action Row: Promo Code (h-10) + Visit Link CTA (h-10) */}
              <div className="flex items-center gap-2.5">
                {expandedReel.promoCode && (
                  <button
                    type="button"
                    onClick={() => handleCopyCode(expandedReel)}
                    className="h-10 px-3 rounded-xl bg-[#0A0A0C] hover:bg-white/8 border border-dashed border-white/25 text-xs font-bold text-white font-mono-num flex items-center gap-2 shrink-0 transition-colors"
                    title={t.copyCode}
                  >
                    <span className="truncate max-w-[110px]">{expandedReel.promoCode}</span>
                    {copiedId === expandedReel.id ? (
                      <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
                    )}
                  </button>
                )}

                {remainingClicks > 0 ? (
                  <a
                    href={normalizeExternalUrl(expandedReel.promoLink)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      onPromoClick(expandedReel);
                      if (remainingClicks <= 1) {
                        setExpandedPromoId(null);
                      }
                    }}
                    className="flex-1 h-10 px-3 rounded-xl bg-[#FF3B5C] hover:bg-[#e73050] active:scale-[0.99] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                  >
                    <span>{t.visitLink}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                ) : (
                  <div className="flex-1 h-10 px-3 rounded-xl bg-amber-500/12 border border-amber-400/25 text-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 truncate">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.promoPaused}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
