# ReWear Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Product Ownership & Integrity**: A `Product` cannot be created with another user's `sellerUid` (must equal `request.auth.uid`), nor can `sellerUid` or `createdAt` be altered on update. Published queries only list `status == 'published'` or items owned by `request.auth.uid`.
2. **PII Isolation**: User email, phone number, and street address live under `/users/{userId}/private/{docId}` and `/orders/{orderId}`. Non-owners can never read `/users/{userId}/private/...`, and non-participants (`buyerUid != auth.uid && sellerUid != auth.uid`) can never read `/orders/{orderId}`.
3. **Cart & Favorites Scoped Ownership**: Users can only read, create, update, or delete items under `/users/{userId}/cart/{productId}` and `/users/{userId}/favorites/{productId}` when `request.auth.uid == userId` and `email_verified == true`.
4. **Order State Machine & Terminal Locking**: Orders always start with `status == 'menunggu_konfirmasi'` and `buyerUid == request.auth.uid`. Once an order reaches a terminal state (`selesai` or `dibatalkan`), no further updates are permitted. Sellers may only update fulfillment fields (`status`, `courier`, `trackingNumber`, `updatedAt`); buyers may only confirm receipt (`selesai`) or cancel while `menunggu_konfirmasi`.
5. **Review & Message Integrity**: Reviews require `authorUid == request.auth.uid` and `rating` between 1 and 5. Product messages are only readable by `buyerUid` or `sellerUid`, and only `sellerUid` may attach a `reply`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Identity Spoofing on Product Create**: Authenticated user `alice` creates `/products/p1` with `sellerUid: "bob"`.
2. **Shadow Field Injection on Product Create**: Authenticated user `alice` creates `/products/p1` including an undeclared ghost field `isVerified: true`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to publish a product.
4. **Oversized ID Poisoning**: User attempts to read/write `/products/` with a 200-character ID or invalid characters (`../hack`).
5. **Client-Spoofed Timestamp**: User creates a product with `createdAt` backdated to `2020-01-01T00:00:00Z` instead of `request.time`.
6. **PII Scraping on Private Profile**: Authenticated user `bob` attempts `get` on `/users/alice/private/info`.
7. **Unauthorized Cart Manipulation**: Authenticated user `bob` attempts to write to `/users/alice/cart/p1`.
8. **Blanket List Scraping on Orders**: Authenticated user `bob` queries `/orders` without filtering to `buyerUid == bob` or `sellerUid == bob`.
9. **Order Terminal State Tampering**: Seller or buyer attempts to change `status` of an order whose `status` is already `'selesai'`.
10. **Buyer Spoofing Seller Fulfillment**: Buyer attempts to update `trackingNumber` on an order where `buyerUid == request.auth.uid` and `sellerUid != request.auth.uid`.
11. **Review Score Out-of-Bounds**: User creates a `/productReviews/r1` document with `rating: 99` or `authorUid: "someone_else"`.
12. **Message Eavesdropping / Hijack**: Third-party user `charlie` attempts to read or reply to a `/productMessages/m1` thread between `alice` and `bob`.
