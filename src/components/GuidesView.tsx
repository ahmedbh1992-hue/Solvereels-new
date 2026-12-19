import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Eye,
  Clock,
  FileText,
  Plus,
  Loader2,
  X,
  Upload,
} from 'lucide-react';
import { addDoc, collection, doc, increment, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { uploadMediaFile } from '../lib/storage';
import { formatCompactNumber, getCategoryLabel, toMillis } from '../lib/constants';
import { getT } from '../lib/i18n';
import type { GuideArticle, Language, LegalDocKey } from '../lib/types';
import { MediaImage } from './MediaImage';

interface GuidesViewProps {
  guides: GuideArticle[];
  lang: Language;
  isAdmin: boolean;
  onOpenLegal: (key: LegalDocKey) => void;
  onGuideViewed: (guide: GuideArticle) => void;
  onToast: (msg: string) => void;
}

export function GuidesView({
  guides,
  lang,
  isAdmin,
  onOpenLegal,
  onGuideViewed,
  onToast,
}: GuidesViewProps) {
  const t = getT(lang);
  const [selected, setSelected] = useState<GuideArticle | null>(null);
  const [showNew, setShowNew] = useState(false);

  // Admin new guide state
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [excerptAr, setExcerptAr] = useState('');
  const [contentAr, setContentAr] = useState('');
  const [category, setCategory] = useState('tech');
  const [coverImage, setCoverImage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Dynamic SEO title, meta description & JSON-LD when reading an article
  useEffect(() => {
    const prevTitle = document.title;
    const descMeta = document.querySelector('meta[name="description"]');
    const prevDesc = descMeta?.getAttribute('content') || '';
    const scriptId = 'solvereels-article-jsonld';
    let ldScript = document.getElementById(scriptId) as HTMLScriptElement | null;

    if (selected) {
      const title = lang === 'ar' ? selected.titleAr : selected.titleEn;
      const excerpt = lang === 'ar' ? selected.excerptAr : selected.excerptEn;
      document.title = `${title} | SolveReels`;
      if (descMeta) descMeta.setAttribute('content', excerpt);

      if (!ldScript) {
        ldScript = document.createElement('script');
        ldScript.id = scriptId;
        ldScript.type = 'application/ld+json';
        document.head.appendChild(ldScript);
      }
      ldScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: title,
        description: excerpt,
        author: { '@type': 'Person', name: selected.authorName },
        datePublished: new Date(toMillis(selected.createdAt) || Date.now()).toISOString(),
        image: selected.coverImage,
      });
    } else {
      document.title =
        lang === 'ar'
          ? 'الشروحات والمقالات | SolveReels'
          : 'Guides & SEO Tutorials | SolveReels';
      if (ldScript) ldScript.remove();
    }

    return () => {
      document.title = prevTitle;
      if (descMeta && prevDesc) descMeta.setAttribute('content', prevDesc);
      document.getElementById(scriptId)?.remove();
    };
  }, [selected, lang]);

  const handleOpenGuide = async (guide: GuideArticle) => {
    setSelected(guide);
    onGuideViewed(guide);
    if (!guide.isSeed) {
      await updateDoc(doc(db, 'guides', guide.id), {
        views: increment(1),
      }).catch(() => {});
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadMediaFile(file, 'guides');
      setCoverImage(url);
      onToast(t.uploadSuccess);
    } catch (err) {
      onToast((err as Error).message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateGuide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleAr.trim() || !contentAr.trim()) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'guides'), {
        slug: titleAr.trim().toLowerCase().replace(/\s+/g, '-').slice(0, 40) + '-' + Date.now(),
        titleAr: titleAr.trim(),
        titleEn: titleEn.trim() || titleAr.trim(),
        excerptAr: excerptAr.trim() || contentAr.trim().slice(0, 120),
        excerptEn: excerptAr.trim() || contentAr.trim().slice(0, 120),
        contentAr: contentAr.trim(),
        contentEn: contentAr.trim(),
        category,
        coverImage: coverImage || '/src/assets/images/guide_seo_cover_1797700874720.jpg',
        views: 1,
        readMinutes: Math.max(2, Math.round(contentAr.trim().split(/\s+/).length / 180)),
        authorName: 'SolveReels Admin',
        createdAt: serverTimestamp(),
      });
      setTitleAr('');
      setTitleEn('');
      setExcerptAr('');
      setContentAr('');
      setCoverImage('');
      setShowNew(false);
      onToast(lang === 'ar' ? 'تم نشر المقال' : 'Guide published');
    } finally {
      setSaving(false);
    }
  };

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  if (selected) {
    const title = lang === 'ar' ? selected.titleAr : selected.titleEn;
    const content = lang === 'ar' ? selected.contentAr : selected.contentEn;

    return (
      <div className="min-h-[100dvh] bg-[#0A0A0C] pb-24 pt-safe">
        <div className="sticky top-0 z-30 bg-[#0A0A0C]/90 backdrop-blur-md border-b border-white/8">
          <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
            <button
              onClick={() => setSelected(null)}
              className="flex items-center gap-2 text-sm font-semibold text-zinc-200 hover:text-white min-h-[40px]"
            >
              <BackIcon className="w-4 h-4" />
              <span>{t.backToGuides}</span>
            </button>
            <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono-num">
              <Eye className="w-3.5 h-3.5" />
              <span>
                {formatCompactNumber(selected.views)} {t.viewsLabel}
              </span>
            </div>
          </div>
        </div>

        <article className="max-w-3xl mx-auto px-4 py-6">
          <div className="flex items-center gap-2 text-xs text-zinc-400 mb-3">
            <span>{getCategoryLabel(selected.category, lang)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              {selected.readMinutes} {t.minRead}
            </span>
            <span aria-hidden="true">·</span>
            <span>{selected.authorName}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight [text-wrap:balance]">
            {title}
          </h1>

          <div className="mt-5 rounded-2xl overflow-hidden border border-white/8 aspect-[16/9] bg-[#131317]">
            <MediaImage
              src={selected.coverImage}
              alt={title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="mt-6 text-[15px] sm:text-base text-zinc-200 leading-8 whitespace-pre-line max-w-[70ch]">
            {content}
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#0A0A0C] pb-24 pt-safe">
      <div className="max-w-5xl mx-auto px-4 pt-5">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {t.guidesHeading}
            </h1>
            <p className="text-sm text-zinc-400 mt-1">{t.guidesSubtitle}</p>
          </div>
          {isAdmin && (
            <button
              onClick={() => setShowNew(true)}
              className="h-10 px-3.5 rounded-xl bg-[#FF3B5C] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:bg-[#e73050] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t.addGuide}</span>
            </button>
          )}
        </div>

        {/* Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {guides.map((guide) => {
            const title = lang === 'ar' ? guide.titleAr : guide.titleEn;
            const excerpt = lang === 'ar' ? guide.excerptAr : guide.excerptEn;

            return (
              <button
                key={guide.id}
                onClick={() => handleOpenGuide(guide)}
                className="group text-start flex flex-col bg-[#131317] border border-white/8 rounded-2xl overflow-hidden hover:border-white/20 transition-colors"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#1B1B21]">
                  <MediaImage
                    src={guide.coverImage}
                    alt={title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-400 mb-2">
                    <span>{getCategoryLabel(guide.category, lang)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono-num">
                      <Clock className="w-3 h-3" />
                      {guide.readMinutes} {t.minRead}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono-num">
                      <Eye className="w-3 h-3" />
                      {formatCompactNumber(guide.views)}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-white leading-snug line-clamp-2 group-hover:text-[#FF3B5C] transition-colors">
                    {title}
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2 line-clamp-2 leading-relaxed">
                    {excerpt}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Legal Pages Footer */}
        <footer className="mt-10 pt-6 border-t border-white/8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-300">
              <FileText className="w-4 h-4 text-[#FF3B5C]" />
              <span>{t.legalTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-400">
              <button
                onClick={() => onOpenLegal('privacy')}
                className="hover:text-white transition-colors underline-offset-4 hover:underline"
              >
                {t.privacy}
              </button>
              <button
                onClick={() => onOpenLegal('terms')}
                className="hover:text-white transition-colors underline-offset-4 hover:underline"
              >
                {t.terms}
              </button>
              <button
                onClick={() => onOpenLegal('disclaimer')}
                className="hover:text-white transition-colors underline-offset-4 hover:underline"
              >
                {t.disclaimer}
              </button>
            </div>
          </div>
          <p className="text-xs text-zinc-600 mt-4">© {new Date().getFullYear()} SolveReels</p>
        </footer>
      </div>

      {/* Admin add guide modal */}
      {showNew && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
          <form
            onSubmit={handleCreateGuide}
            className="animate-sheet-up w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto bg-[#131317] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-bold text-white">{t.addGuide}</h2>
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              type="text"
              required
              value={titleAr}
              onChange={(e) => setTitleAr(e.target.value)}
              placeholder={lang === 'ar' ? 'العنوان بالعربية' : 'Arabic Title'}
              className="w-full h-11 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white outline-none focus:border-[#FF3B5C]"
            />
            <input
              type="text"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder="English Title (optional)"
              className="w-full h-11 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white outline-none focus:border-[#FF3B5C]"
            />
            <input
              type="text"
              value={excerptAr}
              onChange={(e) => setExcerptAr(e.target.value)}
              placeholder={lang === 'ar' ? 'وصف قصير لـ SEO' : 'Short SEO Excerpt'}
              className="w-full h-11 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white outline-none focus:border-[#FF3B5C]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white outline-none focus:border-[#FF3B5C]"
            >
              <option value="tech">{getCategoryLabel('tech', lang)}</option>
              <option value="hacks">{getCategoryLabel('hacks', lang)}</option>
              <option value="business">{getCategoryLabel('business', lang)}</option>
              <option value="apps">{getCategoryLabel('apps', lang)}</option>
            </select>
            <label className="flex items-center justify-center gap-2 h-11 rounded-xl border border-dashed border-white/20 text-sm text-zinc-300 cursor-pointer hover:border-[#FF3B5C]">
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>{coverImage ? t.uploadSuccess : lang === 'ar' ? 'رفع صورة الغلاف' : 'Upload Cover'}</span>
              <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
            </label>
            <textarea
              required
              rows={6}
              value={contentAr}
              onChange={(e) => setContentAr(e.target.value)}
              placeholder={lang === 'ar' ? 'محتوى المقال الكامل...' : 'Full article body...'}
              className="w-full p-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white outline-none focus:border-[#FF3B5C] resize-none"
            />
            <button
              type="submit"
              disabled={saving || uploading}
              className="w-full h-11 rounded-xl bg-[#FF3B5C] text-white font-bold text-sm hover:bg-[#e73050] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{t.publishBtn}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
