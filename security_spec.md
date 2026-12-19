# SolveReels Firestore Security Specification

## 1. Data Invariants
1. **Guest Read, Verified Write**: Guests may read public `reels`, `reels/{reelId}/comments`, and `guides`. All write mutations creating content require `request.auth != null` and `request.auth.token.email_verified == true`.
2. **Super Admin Identity**: Only a verified account with `request.auth.token.email.lower() == 'ham.loumani@gmail.com'` holds Super Admin powers (`isAdmin()`). Unverified email tokens are strictly rejected.
3. **PII Isolation**: `/users/{userId}` (containing `email` and `bonusBalanceUsd`), `/withdrawals/{withdrawalId}`, and `/chats/{chatId}` are readable/listable exclusively by the owning user or Super Admin.
4. **Quota & Earnings Integrity**: Non-admin users creating a reel MUST initialize `freeClickLimit == 25`, `creditClicks == 0`, `promoClicks == 0`, `promoAdminVerified == false`, `likes == 0`, `saves == 0`, `commentsCount == 0`, and `views == 1`. Only Super Admin may increase `creditClicks`, toggle `promoAdminVerified`, or modify `bonusBalanceUsd`.
5. **Counter Bounds**: Public/signed-in counter increments (`views`, `promoClicks`, `likes`, `saves`, `commentsCount`) only permit changing by `+1` (or `-1` for `likes`/`saves`) without touching any content or quota fields.
6. **Terminal State Locking**: Once a withdrawal reaches `approved` or `rejected`, non-admin owners cannot mutate it.
7. **Temporal Integrity**: `createdAt` must equal `request.time` on creation and remain immutable on update. `updatedAt` must equal `request.time` on updates where present.

## 2. The "Dirty Dozen" Rejected Payloads
1. **Identity Spoofing on Reel Create**: `{ "authorId": "victim_uid", ... }` by `attacker_uid` → `PERMISSION_DENIED`.
2. **Free Quota Inflation**: `{ "freeClickLimit": 99999, "creditClicks": 5000, ... }` by non-admin → `PERMISSION_DENIED`.
3. **Self-Assigned Admin Verification**: `{ "promoAdminVerified": true, ... }` by non-admin → `PERMISSION_DENIED`.
4. **Shadow Field Injection on User Create**: `{ "uid": "u1", "role": "admin", ... }` → `PERMISSION_DENIED`.
5. **Bonus Balance Tampering**: Updating `/users/u1` with `{ "bonusBalanceUsd": 500 }` by owner → `PERMISSION_DENIED`.
6. **Email Spoofing Admin**: Token with `email: "ham.loumani@gmail.com"` and `email_verified: false` → `PERMISSION_DENIED`.
7. **PII Scraping on Users List**: Listing `/users` as a regular member → `PERMISSION_DENIED`.
8. **Withdrawal Auto-Approval**: Creating `/withdrawals/w1` with `{ "status": "approved" }` by non-admin → `PERMISSION_DENIED`.
9. **Cross-User Chat Injection**: Creating `/chats/c1` with `senderRole: "admin"` by non-admin → `PERMISSION_DENIED`.
10. **Orphan Comment Create**: Creating `/reels/nonexistent/comments/c1` → `PERMISSION_DENIED`.
11. **Oversized Caption / ID Poisoning**: Document ID > 128 chars or containing invalid symbols, or string > maxLength → `PERMISSION_DENIED`.
12. **Client-Forged Timestamp**: Creating document with `createdAt: 1000` instead of server `request.time` → `PERMISSION_DENIED`.
