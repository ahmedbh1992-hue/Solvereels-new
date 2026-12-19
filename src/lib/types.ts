import type { Timestamp } from 'firebase/firestore';

export type Language = 'ar' | 'en';
export type AppTab = 'reels' | 'guides' | 'publish' | 'profile';
export type LegalDocKey = 'privacy' | 'terms' | 'disclaimer';
export type DateValue = number | Timestamp;

export interface ReelPost {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorEmail?: string;
  authorAvatar: string;
  mediaUrl: string;
  mediaType: 'video' | 'image';
  posterUrl?: string;
  title: string;
  caption: string;
  category: string;
  country: string;
  likes: number;
  commentsCount: number;
  saves: number;
  views: number;
  createdAt: DateValue;
  updatedAt?: DateValue;
  // Promotional card fields
  promoEnabled: boolean;
  promoTitle?: string;
  promoImage?: string;
  promoCode?: string;
  promoLink?: string;
  promoVerified?: boolean;
  promoAdminVerified?: boolean;
  promoPlatformName?: string;
  promoType?: 'store' | 'cpagrip' | 'app' | 'other';
  promoClicks: number;
  freeClickLimit: number; // default 25
  creditClicks: number; // added via admin recharge
  isSeed?: boolean;
}

export interface ReelComment {
  id: string;
  reelId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  text: string;
  createdAt: DateValue;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  username: string;
  photoURL: string;
  bio: string;
  followingIds: string[];
  savedReelIds: string[];
  likedReelIds: string[];
  bonusBalanceUsd: number;
  createdAt: DateValue;
  updatedAt: DateValue;
}

export interface GuideArticle {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  excerptAr: string;
  excerptEn: string;
  contentAr: string;
  contentEn: string;
  category: string;
  coverImage: string;
  views: number;
  readMinutes: number;
  authorName: string;
  createdAt: DateValue;
  updatedAt?: DateValue;
  isSeed?: boolean;
}

export interface WithdrawRequest {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  amountUsd: number;
  method: 'MAD' | 'USDT';
  destination: string;
  userProofUrl?: string;
  adminProofUrl?: string;
  adminNote?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: DateValue;
  updatedAt: DateValue;
}

export interface ChatMessage {
  id: string;
  threadUserId: string;
  threadUserName: string;
  threadUserEmail: string;
  senderId: string;
  senderName: string;
  senderRole: 'admin' | 'member';
  text: string;
  imageUrl?: string;
  createdAt: DateValue;
}

export interface ModeratorEntry {
  id: string;
  email: string;
  name: string;
  role: 'moderator';
  active: boolean;
  addedBy: string;
  createdAt: DateValue;
}

export interface ReportItem {
  id: string;
  reelId: string;
  reelTitle: string;
  reason: string;
  reporterId: string;
  reporterEmail: string;
  createdAt: DateValue;
  status: 'open' | 'resolved';
}
