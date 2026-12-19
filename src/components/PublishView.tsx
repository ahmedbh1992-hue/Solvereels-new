import { useState } from 'react';
import {
  Upload,
  Loader2,
  ShieldCheck,
  AlertCircle,
  Check,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { uploadMediaFile } from '../lib/storage';
import {
  CATEGORIES,
  COUNTRIES,
  FREE_CLICKS_LIMIT,
  detectVerifiedLink,
  normalizeExternalUrl,
} from '../lib/constants';
import { getT } from '../lib/i18n';
import type { Language, ReelPost, UserProfile } from '../lib/types';
import { MediaImage } from './MediaImage';

interface PublishViewProps {
  lang: Language;
  userProfile: UserProfile | null;
  editingReel: ReelPost | null;
  onCancelEdit: () => void;
  onRequireAuth: () => void;
  onPublished: () => void;
  onToast: (msg: string) => void;
}

export function PublishView({
  lang,
  userProfile,
  editingReel,
  onCancelEdit,
  onRequireAuth,
  onPublished,
  onToast,
}: PublishViewProps) {
  const t = getT(lang);

  const [mediaUrl, setMediaUrl] = useState(editingReel?.mediaUrl || '');
  const [mediaType, setMediaType] = useState<'video' | 'image'>(editingReel?.mediaType || 'video');
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const [title, setTitle] = useState(editingReel?.title || '');
  const [caption, setCaption] = useState(editingReel?.caption || '');
  const [category, setCategory] = useState(editingReel?.category || 'tech');
  const [country, setCountry] = useState(editingReel?.country || 'GLOBAL');

  const [promoEnabled, setPromoEnabled] = useState(editingReel ? editingReel.promoEnabled : true);
  const [promoTitle, setPromoTitle] = useState(editingReel?.promoTitle || '');
  const [promoCode, setPromoCode] = useState(editingReel?.promoCode || '');
  const [promoLink, setPromoLink] = useState(editingReel?.promoLink || '');
  const [promoImage, setPromoImage] = useState(editingReel?.promoImage || '');
  const [uploadingPromoImg, setUploadingPromoImg] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const linkInfo = detectVerifiedLink(promoLink);

  if (!userProfile) {
    return (
      <div className="min-h-[100dvh] bg-[#0A0A0C] flex flex-col items-center justify-center px-6 pb-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#FF3B5C]/15 border border-[#FF3B5C]/30 flex items-center justify-center mb-4">
          <Upload className="w-7 h-7 text-[#FF3B5C]" />
        </div>
        <h1 className="text-xl font-bold text-white">{t.publishTitle}</h1>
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

  const handleMediaFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadingMedia(true);
    try {
      const url = await uploadMediaFile(file, 'reels');
      setMediaUrl(url);
      setMediaType(file.type.startsWith('video') ? 'video' : 'image');
      onToast(t.uploadSuccess);
    } catch (err) {
      setError((err as Error).message || 'Upload failed');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handlePromoImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPromoImg(true);
    try {
      const url = await uploadMediaFile(file, 'promos');
      setPromoImage(url);
      onToast(t.uploadSuccess);
    } catch (err) {
      setError((err as Error).message || 'Upload failed');
    } finally {
      setUploadingPromoImg(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!mediaUrl) {
      setError(lang === 'ar' ? 'يرجى رفع فيديو أو صورة أولاً' : 'Please upload a video or image first');
      return;
    }
    if (!title.trim()) {
      setError(lang === 'ar' ? 'يرجى إدخال عنوان للمنشور' : 'Please enter a short title');
      return;
    }

    setSaving(true);
    try {
      const normalizedLink = promoLink.trim() ? normalizeExternalUrl(promoLink) : '';
      const verifiedMeta = detectVerifiedLink(normalizedLink);

      if (editingReel && !editingReel.isSeed) {
        await updateDoc(doc(db, 'reels', editingReel.id), {
          mediaUrl,
          mediaType,
          posterUrl: mediaType === 'image' ? mediaUrl : editingReel.posterUrl || '',
          title: title.trim(),
          caption: caption.trim(),
          category,
          country,
          promoEnabled: promoEnabled && Boolean(normalizedLink),
          promoTitle: promoTitle.trim(),
          promoCode: promoCode.trim(),
          promoLink: normalizedLink,
          promoImage: promoImage || '',
          promoVerified: verifiedMeta.verified || Boolean(editingReel.promoAdminVerified),
          promoPlatformName: verifiedMeta.platformName,
          promoType: verifiedMeta.type,
          updatedAt: serverTimestamp(),
        });
        onToast(lang === 'ar' ? 'تم تحديث المنشور بنجاح' : 'Post updated successfully');
        onCancelEdit();
        onPublished();
      } else {
        await addDoc(collection(db, 'reels'), {
          authorId: userProfile.uid,
          authorName: userProfile.displayName,
          authorUsername: userProfile.username,
          authorEmail: userProfile.email,
          authorAvatar: userProfile.photoURL,
          mediaUrl,
          mediaType,
          posterUrl: mediaType === 'image' ? mediaUrl : '',
          title: title.trim(),
          caption: caption.trim(),
          category,
          country,
          likes: 0,
          commentsCount: 0,
          saves: 0,
          views: 1,
          createdAt: serverTimestamp(),
          promoEnabled: promoEnabled && Boolean(normalizedLink),
          promoTitle: promoTitle.trim(),
          promoCode: promoCode.trim(),
          promoLink: normalizedLink,
          promoImage: promoImage || '',
          promoVerified: verifiedMeta.verified,
          promoAdminVerified: false,
          promoPlatformName: verifiedMeta.platformName,
          promoType: verifiedMeta.type,
          promoClicks: 0,
          freeClickLimit: FREE_CLICKS_LIMIT,
          creditClicks: 0,
        });
        onToast(lang === 'ar' ? 'تم نشر الريل مع 25 نقرة مجانية!' : 'Reel published with 25 free clicks!');
        onPublished();
      }
    } catch (err) {
      setError((err as Error).message || 'Error saving reel');
    } finally {
      setSaving(false);
    }
  };

  const publishableCategories = CATEGORIES.filter(
    (c) => !['trending', 'following', 'all'].includes(c.id)
  );

  return (
    <div className="min-h-[100dvh] bg-[#0A0A0C] pb-24 pt-safe">
      <div className="max-w-2xl mx-auto px-4 pt-5">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-extrabold text-white">
              {editingReel ? t.editReelTitle : t.publishTitle}
            </h1>
            <p className="text-xs text-[#10B981] mt-1 font-medium flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t.freeClicksNote}</span>
            </p>
          </div>
          {editingReel && (
            <button
              onClick={onCancelEdit}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-[#131317] border border-white/10 text-zinc-300 flex items-center justify-center hover:text-white"
              aria-label={t.cancel}
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#FF3B5C]/10 border border-[#FF3B5C]/30 text-[#FF3B5C] text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Main Media Upload */}
          <div className="rounded-2xl bg-[#131317] border border-white/8 p-4">
            <label className="block cursor-pointer">
              {mediaUrl ? (
                <div className="relative rounded-xl overflow-hidden bg-black aspect-[9/12] max-h-72 mx-auto border border-white/10">
                  {mediaType === 'video' ? (
                    <video src={mediaUrl} controls muted className="w-full h-full object-cover" />
                  ) : (
                    <MediaImage src={mediaUrl} alt="Preview" className="w-full h-full object-cover" />
                  )}
                  <span className="absolute bottom-2 left-2 right-2 bg-black/70 backdrop-blur-md text-white text-xs py-1.5 rounded-lg text-center font-medium">
                    {uploadingMedia ? t.uploading : t.uploadMedia}
                  </span>
                </div>
              ) : (
                <div className="h-44 rounded-xl border-2 border-dashed border-white/15 hover:border-[#FF3B5C] transition-colors flex flex-col items-center justify-center gap-2 text-center px-4">
                  {uploadingMedia ? (
                    <Loader2 className="w-8 h-8 text-[#FF3B5C] animate-spin" />
                  ) : (
                    <Upload className="w-8 h-8 text-zinc-400" />
                  )}
                  <span className="text-sm font-semibold text-white">
                    {uploadingMedia ? t.uploading : t.uploadMedia}
                  </span>
                  <span className="text-xs text-zinc-500">{t.uploadMediaHint}</span>
                </div>
              )}
              <input
                type="file"
                accept="video/*,image/*"
                onChange={handleMediaFile}
                disabled={uploadingMedia}
                className="hidden"
              />
            </label>
          </div>

          {/* Post Info */}
          <div className="rounded-2xl bg-[#131317] border border-white/8 p-4 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">{t.postTitle}</label>
              <input
                type="text"
                required
                maxLength={110}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: حيلة ذكية لتنظيم أسلاك المكتب' : 'e.g. Clever cable organizer hack'}
                className="w-full h-11 px-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-[#FF3B5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">{t.postCaption}</label>
              <textarea
                rows={3}
                maxLength={400}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={lang === 'ar' ? 'اشرح الحل بإيجاز...' : 'Describe the solution briefly...'}
                className="w-full p-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-[#FF3B5C] resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">{t.category}</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white outline-none focus:border-[#FF3B5C]"
                >
                  {publishableCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ar' ? c.labelAr : c.labelEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">{t.country}</label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white outline-none focus:border-[#FF3B5C]"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {lang === 'ar' ? c.nameAr : c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Promotional Product Banner Section */}
          <div className="rounded-2xl bg-[#131317] border border-white/8 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-bold text-white">{t.promoSection}</span>
              <button
                type="button"
                onClick={() => setPromoEnabled((v) => !v)}
                className={`w-12 h-7 rounded-full transition-colors p-0.5 flex items-center ${
                  promoEnabled ? 'bg-[#10B981] justify-end' : 'bg-white/15 justify-start'
                }`}
                aria-label={t.promoEnable}
              >
                <span className="w-6 h-6 rounded-full bg-white shadow" />
              </button>
            </div>

            {promoEnabled && (
              <div className="space-y-3 pt-2 border-t border-white/8">
                <input
                  type="text"
                  value={promoTitle}
                  onChange={(e) => setPromoTitle(e.target.value)}
                  placeholder={t.productTitle}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-[#FF3B5C]"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder={t.promoCode}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white font-mono-num placeholder:text-zinc-500 outline-none focus:border-[#FF3B5C]"
                  />

                  <label className="h-11 px-3 rounded-xl bg-[#0A0A0C] border border-white/10 flex items-center justify-center gap-2 text-xs text-zinc-300 cursor-pointer hover:border-[#FF3B5C]">
                    {uploadingPromoImg ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#FF3B5C]" />
                    ) : promoImage ? (
                      <Check className="w-4 h-4 text-[#10B981]" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-zinc-400" />
                    )}
                    <span className="truncate">{promoImage ? t.uploadSuccess : t.productImage}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePromoImageFile}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <input
                    type="text"
                    value={promoLink}
                    onChange={(e) => setPromoLink(e.target.value)}
                    placeholder="https://amazon.com/... or CPAGrip / Play Store"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#0A0A0C] border border-white/10 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-[#FF3B5C]"
                  />
                  {promoLink.trim() && (
                    <div
                      className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${
                        linkInfo.verified ? 'text-[#10B981]' : 'text-zinc-400'
                      }`}
                    >
                      {linkInfo.verified ? (
                        <ShieldCheck className="w-4 h-4 shrink-0 text-[#10B981]" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 text-zinc-500" />
                      )}
                      <span>{lang === 'ar' ? linkInfo.labelAr : linkInfo.labelEn}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || uploadingMedia || uploadingPromoImg}
            className="w-full h-12 rounded-xl bg-[#FF3B5C] hover:bg-[#e73050] text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{editingReel ? t.saveChanges : t.publishBtn}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
