import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, storage } from './firebase';

export type MediaFolder = 'reels' | 'promos' | 'avatars' | 'guides' | 'proofs' | 'chats';

export async function uploadMediaFile(file: File, folder: MediaFolder = 'reels'): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('يجب تسجيل الدخول بحساب Google قبل رفع الملفات / Please sign in first');
  }

  const maxBytes = file.type.startsWith('video/') ? 100 * 1024 * 1024 : 15 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      file.type.startsWith('video/')
        ? 'حجم الفيديو يجب أن يكون أقل من 100MB'
        : 'حجم الصورة يجب أن يكون أقل من 15MB'
    );
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-60) || 'upload';
  const path = `solvereels/${user.uid}/${folder}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, path);

  try {
    const snap = await uploadBytes(storageRef, file, {
      contentType: file.type || (file.name.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg'),
    });
    return await getDownloadURL(snap.ref);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      msg.includes('storage/')
        ? `تعذر الرفع إلى التخزين السحابي (${msg}). تأكد من تفعيل Firebase Storage وتطبيق storage.rules.`
        : msg
    );
  }
}
