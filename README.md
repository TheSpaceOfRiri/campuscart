# CampusCart — Your Campus. Your Marketplace.

A university-based online marketplace where students buy, sell, rent, exchange and
give away products within their campus community (prices in ৳).
Java 17 · Spring Boot 3 · Thymeleaf page shells · **Firebase Authentication +
Cloud Firestore (real data, real-time messaging)** · Gemini + Groq-powered **CartBuddy**
assistant. No MySQL. No demo accounts. A starter catalogue of 40 products is shown as
normal listings and is published into Firestore automatically under the
first verified account that signs in (duplicate-safe); a plain
"Publish all products" button also lives on the dashboard.

Design: deep green + slate-navy on cream, serif display headings, announcement
bar, pill search, category circles/chips, rich product cards, promo tiles,
dark-green footer, mobile bottom navigation — fully responsive for desktop,
tablet and phone. **Dark/light mode** toggle in the header (persisted,
respects system preference on first visit).

## 2026-12-25 changes

- **Dark/light mode** across every page, persisted in `localStorage`.
- **Profile settings**: edit name, bio, university, department, student ID,
  phone, contact preference and profile picture (upload is auto-resized to a
  small image stored on the Firestore profile doc, or paste an image URL;
  Firebase Storage still needs Blaze). Email is read-only (it is the login).
  Avatars show in the header, listings, seller profiles and chats.
- **Real-time chat** with seller/buyer from product pages, seller profiles,
  transactions and the AI seller popup (Firestore `onSnapshot`, unread badges).
- **Landing hero** uses Rubida's exact students-at-campus-table visual
  (`static/images/hero-campus.jpg`, cropped from her screenshot).
- **Starter catalogue**: 40 products across all categories (see above).
- **Buyer/borrower posts + AI seller recommendation**: Create Post now has
  Sell / Rent out / Exchange / Give away / **Buy (wanted)** / **Borrow
  (wanted)**. While a buyer/borrower writes, CartBuddy AI matches the post
  against real listings (exact-title first, then keyword scoring) and shows
  a popup of **all** matching sellers, each with a **Chat** button, plus a
  **"Continue posting instead"** button at the bottom. Posting is never
  blocked. Wanted posts appear in the marketplace with a Wanted badge/filter.

## Run it

Requirements: JDK 17+ and Maven 3.9+.

```bash
mvn spring-boot:run
# open http://localhost:8080
```

Tests: `mvn test` · Package: `mvn package` → `java -jar target/campuscart-1.0.0.jar`

## Firebase status (real, connected)

- Project **CampusCart** (`campuscart-8bca8`) in Rubida's Google account.
- **Authentication → Email/Password enabled.** Sign-up creates a real Firebase
  account, sends a real verification email, and writes the profile to
  `users/{uid}`. Unverified users cannot post listings, message sellers or send
  transaction requests (enforced in the UI *and* by Firestore rules).
  Forgot-password sends a real Firebase reset email.
- **Google + Facebook sign-in** buttons are on the login/signup pages
  (Firebase `signInWithPopup`); first social login creates/merges the
  `users/{uid}` profile. To enable: Firebase Console → Authentication →
  Sign-in method → enable **Google** (one click). For **Facebook**, first
  create a Meta app at developers.facebook.com, then enable Facebook in
  Firebase Console with that app's ID + secret, and add Firebase's OAuth
  redirect URI (`https://campuscart-8bca8.firebaseapp.com/__/auth/handler`)
  to the Meta app's Facebook Login settings. Until a provider is enabled,
  its button shows a friendly "isn't enabled yet" message.
- **Cloud Firestore** (production mode, `asia-south1`) with this repo's
  `firestore.rules` published: products/users/reviews public-read; product
  create requires a verified email and ownership; conversations/messages are
  participants-only; wishlists owner-only; transactions buyer/seller-only;
  notifications owner-only; reports reporter/admin; admin via
  `users/{uid}.role == "ADMIN"`.
- **Real-time messaging**: conversation list and chat pane use Firestore
  `onSnapshot` listeners — new messages, last-message previews and unread
  badges update live without refreshing. Notifications are also live.
- Web app `campuscart-web` registered; its public web config is in
  `static/js/firebase-config.js` (identifiers are public by design; security
  comes from Auth + rules).
- **Storage is not provisioned** — it requires the Blaze billing plan, so no
  bucket exists. Product images are therefore added **by URL** with live
  preview and validation. There are no fake uploads.

### How it fits together (honest architecture)

Spring Boot serves the Thymeleaf page shells, static assets and one API
(`POST /api/cartbuddy`, AI phrasing). Authentication, all marketplace data
and real-time messaging run in the browser with the Firebase JS SDK, guarded by
the Firestore rules above. Server-side Firebase ID-token verification is **not**
implemented — that would need a service-account JSON on the host (keep it local,
never commit or send it). CartBuddy searches the real Firestore listings in the
browser and only asks the server to phrase the reply. AI provider chain
(server-side only, keys from environment variables): **Gemini**
(`GEMINI_API_KEY`, optional `GEMINI_MODEL`, default `gemini-3.5-flash-lite`) first,
then **Groq** (`GROQ_API_KEY`, optional `GROQ_MODEL`, default
`openai/gpt-oss-20b`) on error/timeout/rate-limit, then a local
live-search summary that plainly says AI isn't configured. The same chain
phrases the seller-recommendation popup intro
(`POST /api/recommendations/phrase`); matches are always chosen/ranked by
local scoring. It never invents listings, prices or sellers. Keys:
Gemini at https://aistudio.google.com/api-keys, Groq at
https://console.groq.com — set them in the server environment only, never in
code, frontend or git. Real-time messaging is Firestore only and needs no
AI/messaging API key.

## Making an admin

There is no built-in admin account. Sign up normally, verify your email, then in
Firebase Console → Firestore → `users` → your document, set `role` to `ADMIN`.
Reload the site: the Admin Dashboard (real user/listing/transaction/report
counts, category chart, suspend/reactivate users, remove listings, resolve
reports) becomes available. Students and guests are denied.

## What works

Landing (animated hero carousel, category circles, top picks from real
listings, promo tiles, how-it-works, join band), marketplace search +
category/university/price/condition/type filters + sorting, product details
(gallery with thumbnails, seller card with real rating, related listings, share,
report), create/edit/delete listings with **similar-product detection popup**
before publishing (never blocks posting), my listings with
Available/Sold/Rented/Unavailable status, wishlist, real-time messaging with
product card in chat + unread badges, transaction requests with
Pending → Accepted → In Progress → Completed/Cancelled flow (request/status
tracking only — **no online payment processing**), seller profiles with real
reviews after completed transactions (duplicates prevented), live
notifications, profile settings, role-gated admin. Empty states everywhere
until real data exists; ratings/testimonials are only ever shown from real
reviews.

## Remaining go-live steps

1. **AI keys**: a free-tier key named "CampusCart Gemini API Key" exists in
   Rubida's AI Studio — put it in the server environment as `GEMINI_API_KEY`
   (never in code or git). Optionally add `GROQ_API_KEY` from
   https://console.groq.com as the automatic fallback provider.
2. **Java host**: deploy the jar to Render / Railway / Fly.io / a VPS / Cloud
   Run (`PORT` env is honoured). Vercel alone cannot run Spring Boot. Add the
   deployed domain to Firebase Console → Authentication → Settings →
   Authorized domains, or sign-in will be refused there.
3. **Optional**: enable Firebase Storage (Blaze) + publish `storage.rules` to
   switch product images from URL to direct upload; add a service-account JSON
   on the host if server-side token verification / Admin SDK features are wanted.
4. First admin: set `role: "ADMIN"` on your `users` document (above).

## Data model (Firestore collections)

`users` (fullName, email, university, department, studentId, role,
emailVerified, accountStatus, contactPreference) · `products` (sellerId,
sellerName, title, description, category, price, condition, listingType,
university, contactPreference, imageUrls, availabilityStatus) ·
`conversations` (participantIds, participantNames, productId, productTitle,
productImage, lastMessage, unread map) · `messages` (conversationId, senderId,
senderName, message, timestamp, readBy) · `wishlists` (productIds) ·
`transactions` (productId, productTitle, buyerId/Name, sellerId/Name,
transactionType, status, note) · `reviews` (transactionId, reviewerId/Name,
sellerId, rating, comment) · `notifications` (userId, title, message, type,
isRead) · `reports` (reporterId, reportedUserId, productId, productTitle,
reason, status).

## Photo credits

Login/signup background photographs are real photos from Pexels (free
Pexels License), downloaded into `static/images/`:

- `auth-light.jpg` — "Two cheerful college students walk on a campus path,
  enjoying a sunny day" by **Armin Rimoldi** on Pexels:
  https://www.pexels.com/photo/smiling-diverse-students-having-talk-while-walking-along-campus-5553036/
- `auth-dark.jpg` — "Three students engage in study at a cozy library with
  books lining the walls" by **Tima Miroshnichenko** on Pexels:
  https://www.pexels.com/photo/students-studying-in-the-library-9572464/
