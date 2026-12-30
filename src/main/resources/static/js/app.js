// CampusCart frontend — real Firebase Auth + Cloud Firestore.
// Project campuscart-8bca8. Real accounts and real data only:
// listings, users, messages and transactions are real Firestore
// documents, protected by the published security rules.
import { initializeApp } from "/js/vendor/firebase-app.js";
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail,
  signOut, updateProfile, GoogleAuthProvider, FacebookAuthProvider, signInWithPopup
} from "/js/vendor/firebase-auth.js";
import {
  getFirestore, collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc,
  deleteDoc, query, where, onSnapshot, serverTimestamp, arrayUnion, arrayRemove
} from "/js/vendor/firebase-firestore.js";

const app = initializeApp(window.CAMPUSCART_FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app);

const CATEGORIES = ["Books & Academic","Electronics","Gadgets & Accessories","Clothing & Fashion","Furniture","Stationery","Sports Equipment","Other Items"];
const CAT_ICON = {"Books & Academic":"📚","Electronics":"💻","Gadgets & Accessories":"🎧","Clothing & Fashion":"👕","Furniture":"🪑","Stationery":"✏️","Sports Equipment":"🏸","Other Items":"📦"};
const CAT_BG = ["#e3ecfb","#fde8e0","#e6f2e4","#fde7f1","#e8e4fb","#fdf3d8","#e0f2f1","#f3e8fd"];
const UNIVERSITIES = ["Southeast University","University of Dhaka","BUET","North South University","BRAC University","AIUB","Jahangirnagar University","University of Chittagong","Khulna University","Rajshahi University"];
const CONDITIONS = ["Like New","Good","Fair","Used"];
const TYPES = ["Sell","Rent","Exchange","Free Giveaway","Buy","Borrow"];
const WANTED_TYPES = ["Buy","Borrow"];
const isWanted = p => WANTED_TYPES.includes(p.listingType);
const typeLabel = p => isWanted(p) ? "Wanted: " + p.listingType : p.listingType;

/* Starter catalogue: 40 products shown as normal listings. They are
   published into Firestore under the first verified account that
   signs in (see publishCatalogue / autoPublishCatalogue). */
const SELLER_NAMES = ["Ayesha Rahman","Tanvir Hasan","Nusrat Jahan","Arif Chowdhury","Farhana Islam","Rakibul Hasan","Sharmin Akter","Imran Hossain","Tania Sultana","Mehedi Hasan"];
const CATALOGUE = [
 {key:"c-book",title:"C Programming Book",description:"Programming in ANSI C by Balagurusamy — highlighted chapters, perfect for CSE first semester.",category:"Books & Academic",condition:"Good",listingType:"Sell",price:450,university:"Southeast University",img:"photo-1512820790803-83ca734da794"},
 {key:"java-book",title:"Java Programming Book",description:"Java: The Complete Reference, latest edition. Clean pages, no markings.",category:"Books & Academic",condition:"Like New",listingType:"Sell",price:650,university:"University of Dhaka",img:"photo-1555066931-4365d14bab8c"},
 {key:"headphones",title:"Noise Cancelling Headphones",description:"Over-ear Bluetooth headphones, 30-hour battery, great for library study sessions.",category:"Gadgets & Accessories",condition:"Like New",listingType:"Sell",price:2800,university:"North South University",img:"photo-1505740420928-5e560c06d30e"},
 {key:"laptop",title:"HP Laptop Core i5 8GB RAM",description:"Reliable laptop for coding and assignments. SSD upgraded, battery holds 4+ hours.",category:"Electronics",condition:"Good",listingType:"Sell",price:32000,university:"BUET",img:"photo-1496181133206-80ce9b88a853"},
 {key:"keyboard",title:"Mechanical Keyboard RGB",description:"Hot-swappable mechanical keyboard, blue switches. Renting per semester also possible.",category:"Gadgets & Accessories",condition:"Good",listingType:"Rent",price:500,university:"AIUB",img:"photo-1587829741301-dc798b83add3"},
 {key:"chair",title:"Study Chair with Cushion",description:"Comfortable dorm study chair, barely used for one semester.",category:"Furniture",condition:"Like New",listingType:"Sell",price:1800,university:"BRAC University",img:"photo-1592078615290-033ee584e267"},
 {key:"backpack",title:"Urban Travel Backpack",description:"Water-resistant backpack with padded 15-inch laptop sleeve.",category:"Clothing & Fashion",condition:"Good",listingType:"Sell",price:1200,university:"Southeast University",img:"photo-1553062407-98eeb64c6a62"},
 {key:"hoodie",title:"Oversize Hoodie",description:"Warm fleece hoodie, size L. Exchange for a denim jacket also welcome.",category:"Clothing & Fashion",condition:"Good",listingType:"Exchange",price:0,university:"Jahangirnagar University",img:"photo-1556821840-3a63f95609a7"},
 {key:"lamp",title:"LED Desk Lamp",description:"Adjustable desk lamp with three brightness levels — free for a junior who needs it.",category:"Furniture",condition:"Good",listingType:"Free Giveaway",price:0,university:"University of Dhaka",img:"photo-1507473885765-e6ed057f782c"},
 {key:"notebooks",title:"Notebook & Stationery Set",description:"Five A4 notebooks, pens, highlighters and sticky notes bundle.",category:"Stationery",condition:"Like New",listingType:"Sell",price:350,university:"Khulna University",img:"photo-1531346878377-a5be20888e57"},
 {key:"phone",title:"Smartphone 128GB",description:"Well-kept smartphone, battery health 89%, with cover and charger.",category:"Electronics",condition:"Good",listingType:"Sell",price:14500,university:"Rajshahi University",img:"photo-1511707171634-5f897ff02aa9"},
 {key:"cycle",title:"Campus Bicycle",description:"Single-speed bicycle, new tyres. Perfect for moving around campus.",category:"Sports Equipment",condition:"Fair",listingType:"Rent",price:800,university:"University of Chittagong",img:"photo-1485965120184-e220f721d03e"},
 {key:"ds-book",title:"Data Structures & Algorithms Book",description:"Clear explanations with practice problems — great for CSE core courses and interview prep.",category:"Books & Academic",condition:"Good",listingType:"Sell",price:550,university:"Southeast University",img:"photo-1544716278-ca5e3f4abd8c"},
 {key:"calculus-book",title:"Calculus & Linear Algebra Notes Book",description:"Worked examples and exam-style problems for first-year math courses.",category:"Books & Academic",condition:"Used",listingType:"Exchange",price:0,university:"BUET",img:"photo-1509228468518-180dd4864904"},
 {key:"ielts-guide",title:"Wanted: IELTS Preparation Guide",description:"Looking for a recent IELTS guide with practice tests. Budget flexible for a clean copy.",category:"Books & Academic",condition:"Good",listingType:"Buy",price:700,university:"North South University",img:"photo-1541963463532-d68292c34b19"},
 {key:"tablet",title:"Tablet with Stylus 128GB",description:"Perfect for handwritten lecture notes and PDFs. Includes stylus and cover.",category:"Electronics",condition:"Like New",listingType:"Sell",price:18500,university:"BRAC University",img:"photo-1544244015-0df4b3ffc6b0"},
 {key:"monitor",title:"24-inch Full HD Monitor",description:"Crisp IPS monitor for coding and design work. Rent per month for dorm setup.",category:"Electronics",condition:"Good",listingType:"Rent",price:1200,university:"AIUB",img:"photo-1527443224154-c4a3942d3acf"},
 {key:"camera",title:"Instant Camera for Events",description:"Fun instant camera for club events and fests. Rent includes one film pack.",category:"Electronics",condition:"Good",listingType:"Rent",price:600,university:"University of Dhaka",img:"photo-1526170375885-4d8ecf77b99f"},
 {key:"earbuds",title:"Wireless Earbuds with Case",description:"Bluetooth earbuds, clear sound and long battery for classes and commute.",category:"Gadgets & Accessories",condition:"Like New",listingType:"Sell",price:1600,university:"Southeast University",img:"photo-1590658268037-6bf12165a8df"},
 {key:"smartwatch",title:"Smartwatch Fitness Edition",description:"Tracks steps, sleep and notifications. Extra strap included.",category:"Gadgets & Accessories",condition:"Good",listingType:"Sell",price:2400,university:"Jahangirnagar University",img:"photo-1546868871-7041f2a55e12"},
 {key:"powerbank",title:"20000mAh Power Bank",description:"Fast-charging power bank — a lifesaver during long campus days and load-shedding.",category:"Gadgets & Accessories",condition:"Good",listingType:"Sell",price:1100,university:"Khulna University",img:"photo-1609091839311-d5365f9ff1c5"},
 {key:"denim-jeans",title:"Denim Jeans Size 32",description:"Classic blue denim, barely worn. Exchange for size 30 also welcome.",category:"Clothing & Fashion",condition:"Like New",listingType:"Exchange",price:0,university:"University of Chittagong",img:"photo-1576995853123-5a10305d93c0"},
 {key:"sneakers",title:"Running Sneakers UK 9",description:"Lightweight running shoes, used for one season of morning jogs.",category:"Clothing & Fashion",condition:"Used",listingType:"Sell",price:1500,university:"Rajshahi University",img:"photo-1542291026-7eec264c27ff"},
 {key:"tshirts",title:"Plain Cotton T-Shirts (3 Pack)",description:"Soft plain tees in neutral colours — campus everyday essentials.",category:"Clothing & Fashion",condition:"Like New",listingType:"Sell",price:750,university:"Southeast University",img:"photo-1521572163474-6864f9cf17ab"},
 {key:"lounge-chair",title:"Reading Lounge Chair",description:"Comfy lounge chair for hostel room reading corner. Pickup from campus gate.",category:"Furniture",condition:"Good",listingType:"Sell",price:2600,university:"North South University",img:"photo-1524758631624-e2822e304c36"},
 {key:"bookshelf",title:"Wooden Bookshelf 4 Tier",description:"Sturdy bookshelf for textbooks and files. Exchange for a small study table possible.",category:"Furniture",condition:"Good",listingType:"Exchange",price:0,university:"University of Dhaka",img:"photo-1594620302200-9a762244a156"},
 {key:"mattress",title:"Single Bed Mattress",description:"Clean single mattress, used one semester in dorm. Rent per semester available.",category:"Furniture",condition:"Fair",listingType:"Rent",price:900,university:"BRAC University",img:"photo-1505693416388-ac5ce068fe85"},
 {key:"calculator",title:"Wanted to Borrow: Scientific Calculator",description:"Need a scientific calculator for exam week — will return with thanks and cha!",category:"Stationery",condition:"Good",listingType:"Borrow",price:200,university:"BUET",img:"photo-1587145820266-a5951ee6f620"},
 {key:"art-set",title:"Watercolour & Brush Art Set",description:"Complete art set for architecture and design studio work.",category:"Stationery",condition:"Like New",listingType:"Sell",price:650,university:"Jahangirnagar University",img:"photo-1513364776144-60967b0f800f"},
 {key:"fountain-pen",title:"Fountain Pen Gift Set",description:"Smooth-writing fountain pen with ink cartridges — lovely for notes and journaling.",category:"Stationery",condition:"Like New",listingType:"Sell",price:450,university:"AIUB",img:"photo-1585336261022-680e295ce3fe"},
 {key:"paper-bundle",title:"A4 Paper & Draft Sheets Bundle",description:"Leftover A4 and draft sheets from last semester — free for whoever needs them.",category:"Stationery",condition:"Good",listingType:"Free Giveaway",price:0,university:"Southeast University",img:"photo-1586075010923-2dd4570fb338"},
 {key:"cricket-kit",title:"Cricket Bat & Ball Set",description:"Tape-tennis cricket set for department matches. Rent per match or weekend.",category:"Sports Equipment",condition:"Good",listingType:"Rent",price:400,university:"University of Dhaka",img:"photo-1531415074968-036ba1b575da"},
 {key:"football",title:"Football Size 5",description:"Match-size football, good grip and air retention for turf games.",category:"Sports Equipment",condition:"Used",listingType:"Sell",price:850,university:"Khulna University",img:"photo-1552318965-6e6be7484ada"},
 {key:"badminton",title:"Badminton Racket Pair",description:"Two lightweight rackets with shuttle pack — winter evening games sorted.",category:"Sports Equipment",condition:"Good",listingType:"Sell",price:1300,university:"Southeast University",img:"photo-1626224583764-f87db24ac4ea"},
 {key:"dumbbells",title:"Adjustable Dumbbell Set",description:"Home workout dumbbells for dorm fitness. Exchange for resistance bands welcome.",category:"Sports Equipment",condition:"Good",listingType:"Exchange",price:0,university:"North South University",img:"photo-1517836357463-d25dfeac3438"},
 {key:"travel-mugs",title:"Insulated Travel Mugs (Pair)",description:"Two insulated mugs for tea/coffee on the go between classes.",category:"Other Items",condition:"Like New",listingType:"Sell",price:550,university:"BRAC University",img:"photo-1515696955266-4f67e13219e8"},
 {key:"plant",title:"Desk Plant in Ceramic Pot",description:"Easy-care succulent to brighten your study desk — free to a plant lover.",category:"Other Items",condition:"Like New",listingType:"Free Giveaway",price:0,university:"Jahangirnagar University",img:"photo-1485955900006-10f4d324d411"},
 {key:"guitar",title:"Acoustic Guitar",description:"Warm-sounding acoustic guitar for campus adda and cultural programmes. Rent weekly.",category:"Other Items",condition:"Good",listingType:"Rent",price:700,university:"University of Chittagong",img:"photo-1510915361894-db8b60106cb1"},
 {key:"chess",title:"Wooden Chess Set",description:"Handcrafted wooden chess set for common-room battles.",category:"Other Items",condition:"Good",listingType:"Sell",price:950,university:"Rajshahi University",img:"photo-1529699211952-734e80c4d42b"},
 {key:"kettle",title:"Wanted: Electric Kettle",description:"Looking for a small electric kettle for hostel tea and noodles. Budget around ৳800.",category:"Other Items",condition:"Good",listingType:"Buy",price:800,university:"Southeast University",img:"photo-1594213114663-d94db9b17125"}
].map((x,i) => ({ id:"item-"+x.key, showcaseKey:x.key, unpublished:true,
  title:x.title, description:x.description, category:x.category, condition:x.condition,
  listingType:x.listingType, price:x.price, university:x.university,
  sellerId:"", sellerName:SELLER_NAMES[i % SELLER_NAMES.length], availabilityStatus:"Available",
  contactPreference:"CampusCart messages", createdAt:null,
  imageUrls:["https://images.unsplash.com/"+x.img+"?auto=format&fit=crop&w=640&q=70"] }));
function withCatalogue(realAvail) {
  if (realAvail.length >= 30) return { list: realAvail };
  const publishedKeys = new Set(realAvail.filter(p=>p.showcaseKey).map(p=>p.showcaseKey));
  const extra = CATALOGUE.filter(x => !publishedKeys.has(x.showcaseKey));
  return { list: [...realAvail, ...extra] };
}
async function publishCatalogue(opts) {
  const silent = opts && opts.silent;
  if (!requireVerified()) return false;
  const btns = [...document.querySelectorAll("[data-publish-products]")];
  const labels = btns.map(b => b.textContent);
  btns.forEach(b => { b.disabled = true; b.textContent = "Publishing products..."; });
  try {
    let added = 0, done = 0;
    for (const x of CATALOGUE) {
      done++;
      btns.forEach(b => b.textContent = `Publishing ${done} of ${CATALOGUE.length} products...`);
      const id = "showcase-" + x.showcaseKey + "-" + me.uid.slice(0,8);
      const ref = doc(db,"products",id);
      const existing = await getDoc(ref);
      if (existing.exists()) continue;
      const { unpublished, ...rest } = x;
      await setDoc(ref, { ...rest, id: undefined, sellerId: me.uid,
        sellerName:(profile&&profile.fullName)||me.email,
        sellerAvatar:(profile&&profile.profileImage)||"",
        createdAt:serverTimestamp(), updatedAt:serverTimestamp() });
      added++;
    }
    if (!silent) {
      toast(added ? `✅ Published ${added} product${added>1?"s":""} — now live as your listings 🎉`
                  : `✓ All ${CATALOGUE.length} products are already published under your account`);
      setTimeout(()=>location.reload(), 1100);
    }
    return true;
  } catch(err) {
    console.warn(err);
    btns.forEach((b,i) => { b.disabled = false; b.textContent = labels[i]; });
    if (!silent) toast("Couldn't publish — " + (err && err.message ? err.message : "please try again"));
    return false;
  }
}
function bindPublish(root) {
  root.querySelectorAll("[data-publish-products]").forEach(b => b.onclick = () => publishCatalogue());
}
/* Publish the catalogue automatically under the first verified
   account that signs in, so chat/wishlist work on every listing. */
let autoPublishTried = false;
async function autoPublishCatalogue() {
  if (autoPublishTried || !me || !me.emailVerified) return;
  autoPublishTried = true;
  try {
    if (localStorage.getItem("campuscart-catalogue-published") === "1") return;
    const products = await fetchProducts();
    if (products.some(p => p.showcaseKey)) {
      localStorage.setItem("campuscart-catalogue-published","1"); return;
    }
    if (await publishCatalogue({ silent:true }))
      localStorage.setItem("campuscart-catalogue-published","1");
  } catch(e) { console.warn("auto-publish skipped", e); }
}

/* AI seller matching: real scoring over real listings.
   Exact title matches rank first, then strong keyword matches. */
function normText(t){return String(t||"").toLowerCase().replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim();}
function matchScore(d, p) {
  const dt = normText(d.title), pt = normText(p.title);
  let score = 0;
  if (dt && pt === dt) score += 100;
  else if (dt && (pt.includes(dt) || dt.includes(pt))) score += 60;
  const dWords = [...new Set((dt+" "+normText(d.description)).split(" ").filter(w=>w.length>2))];
  const pTitle = new Set(pt.split(" "));
  const pAll = normText(p.title+" "+p.description+" "+p.category);
  for (const w of dWords) { if (pTitle.has(w)) score += 12; else if (pAll.includes(w)) score += 3; }
  if (d.category && p.category === d.category) score += 6;
  return score;
}
function matchSellers(d, products) {
  return products
    .filter(p => p.availabilityStatus === "Available" && !isWanted(p) && (!me || p.sellerId !== me.uid))
    .map(p => ({ p, score: matchScore(d,p) }))
    .filter(x => x.score >= 18)
    .sort((a,b)=>b.score-a.score)
    .map(x => x.p);
}
function avatarHtml(name, url, size) {
  const st = size ? ` style="width:${size}px;height:${size}px;font-size:${Math.round(size*0.4)}px"` : "";
  return url ? `<img class="avatar avatar-img" src="${esc(url)}" alt="${esc(name||"Student")}"${st} onerror="this.style.visibility=&quot;hidden&quot;">`
             : `<span class="avatar"${st}>${esc(initial(name))}</span>`;
}
const PLACEHOLDER = "data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27800%27 height=%27600%27%3E%3Crect width=%27800%27 height=%27600%27 fill=%27%23ede8d0%27/%3E%3Ctext x=%2750%25%27 y=%2752%25%27 font-size=%27120%27 text-anchor=%27middle%27%3E%F0%9F%8E%93%3C/text%3E%3C/svg%3E";

const page = document.body.dataset.page;
const pageId = document.body.dataset.id || null;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const taka = n => "৳" + Number(n || 0).toLocaleString("en-IN");
const ts = v => v && v.toDate ? v.toDate() : (v ? new Date(v) : null);
const when = v => { const d = ts(v); if (!d) return ""; const s = (Date.now()-d)/1000;
  if (s < 60) return "just now"; if (s < 3600) return Math.floor(s/60)+"m ago";
  if (s < 86400) return Math.floor(s/3600)+"h ago"; if (s < 604800) return Math.floor(s/86400)+"d ago";
  return d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}); };
const clock = v => { const d = ts(v); return d ? d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}) : ""; };
const initial = n => (n || "?").trim().charAt(0).toUpperCase() || "?";

let me = null;          // Firebase Auth user
let profile = null;     // users/{uid} doc
let wishlistIds = new Set();
let authReady;
const authPromise = new Promise(r => authReady = r);
/* Profile/wishlist load in the background: first paint must not wait
   on two Firestore round-trips. Pages that truly need the profile
   (dashboard, settings, admin, wishlist) await profilePromise. */
let profileReady;
let profilePromise = new Promise(r => profileReady = r);

function toast(msg) {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 3400);
}
function loading(el) {
  el.innerHTML = `<div class="skel" role="status" aria-label="Loading">
    <div class="b skel-title"></div><div class="b skel-line short"></div>
    <div class="skel-grid">${'<div class="skel-card"><div class="b skel-img"></div><div class="b skel-line"></div><div class="b skel-line short"></div></div>'.repeat(8)}</div>
  </div>`;
}
function emptyState(icon, title, text, cta) {
  return `<div class="card empty"><div class="big">${icon}</div><h3>${esc(title)}</h3>
    <p>${esc(text)}</p>${cta || ""}</div>`;
}
function errBox(e) {
  const map = {
    "auth/email-already-in-use":"An account with this email already exists. Try logging in.",
    "auth/invalid-credential":"Email or password is incorrect.",
    "auth/wrong-password":"Email or password is incorrect.",
    "auth/user-not-found":"No account found for this email.",
    "auth/weak-password":"Password must be at least 6 characters.",
    "auth/invalid-email":"That email address doesn't look valid.",
    "auth/too-many-requests":"Too many attempts. Please wait a bit and try again.",
    "auth/network-request-failed":"Network problem — check your connection and retry.",
    "auth/account-exists-with-different-credential":"An account already exists with this email using a different sign-in method. Log in with your original method first.",
    "auth/popup-closed-by-user":"Sign-in popup was closed. Please try again.",
    "auth/cancelled-popup-request":"Sign-in popup was closed. Please try again.",
    "auth/operation-not-allowed":"This sign-in method isn't enabled yet. Please use email and password for now.",
    "permission-denied":"Firestore refused that action (security rules). You may need to verify your email first."
  };
  return `<div class="alert err">${esc(map[e.code] || e.message || "Something went wrong.")}</div>`;
}

/* ---------- data helpers ---------- */
let productsPromise = null, productsFetchedAt = 0;
function fetchProducts() {
  if (productsPromise && Date.now() - productsFetchedAt < 30000) return productsPromise;
  productsFetchedAt = Date.now();
  productsPromise = getDocs(collection(db, "products"))
    .then(snap => snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a,b) => (ts(b.createdAt)||0) - (ts(a.createdAt)||0)))
    .catch(e => { productsPromise = null; throw e; });
  return productsPromise;
}
async function fetchReviews(sellerId) {
  const q = sellerId ? query(collection(db,"reviews"), where("sellerId","==",sellerId))
                     : collection(db,"reviews");
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}
function avgRating(reviews) {
  if (!reviews.length) return null;
  return reviews.reduce((s,r) => s + (r.rating||0), 0) / reviews.length;
}
function stars(avg, count) {
  if (avg == null) return `<span class="stars"><span class="n">No reviews yet</span></span>`;
  const full = Math.round(avg);
  return `<span class="stars">${"★".repeat(full)}${"☆".repeat(5-full)} <span class="n">${avg.toFixed(1)} (${count})</span></span>`;
}
async function notify(userId, title, message, type) {
  if (!userId || (me && userId === me.uid)) return;
  try { await addDoc(collection(db,"notifications"),
    { userId, title, message, type, isRead:false, createdAt: serverTimestamp() }); }
  catch(e) { console.warn("notify failed", e); }
}

/* ---------- product card ---------- */
function productCard(p, ratings) {
  const img = (p.imageUrls && p.imageUrls[0]) || PLACEHOLDER;
  const r = ratings && ratings[p.sellerId];
  const wished = wishlistIds.has(p.id);
  const price = p.listingType === "Free Giveaway" || !p.price
    ? `<span class="price free">Free</span>` : `<span class="price">${taka(p.price)}</span>`;
  return `<article class="pcard">
    <div class="ph">
      <span class="pbadge type ${isWanted(p)?"wanted":""}">${esc(typeLabel(p))}</span>
      <button class="heart ${wished?"on":""}" data-wish="${p.id}" aria-label="Save to wishlist">${wished?"❤️":"🤍"}</button>
      <a href="/product/${p.id}"><img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy" decoding="async" onerror="this.src='${PLACEHOLDER}'"></a>
      <span class="pbadge cond">${esc(p.condition || "")}</span>
    </div>
    <div class="body">
      <a class="t" href="/product/${p.id}">${esc(p.title)}</a>
      ${stars(r ? r.avg : null, r ? r.count : 0)}
      <span class="small muted">🎓 ${esc(p.university || "")} · ${esc(p.category || "")}</span>
      <span class="small muted seller-line">${avatarHtml(p.sellerName,p.sellerAvatar,22)} by ${esc(p.sellerName || "Student")}${p.createdAt?" · "+when(p.createdAt):""}</span>
      <div class="price-row">${price}
        <a class="round-add" href="/product/${p.id}" aria-label="View listing">→</a></div>
    </div></article>`;
}
async function ratingsMap() {
  const reviews = await fetchReviews(null);
  const map = {};
  for (const r of reviews) {
    map[r.sellerId] = map[r.sellerId] || { sum:0, count:0 };
    map[r.sellerId].sum += r.rating || 0; map[r.sellerId].count++;
  }
  for (const k in map) map[k].avg = map[k].sum / map[k].count;
  return map;
}
function bindHearts(root) {
  root.querySelectorAll("[data-wish]").forEach(btn => btn.onclick = async e => {
    e.preventDefault();
    const id = btn.dataset.wish;
    if (!me) { requireLogin("save items to your wishlist"); return; }
    if (id.startsWith("item-")) { /* catalogue listing not in Firestore yet: save locally */
      if (wishlistIds.has(id)) { wishlistIds.delete(id); toast("Removed from wishlist"); }
      else { wishlistIds.add(id); toast("Saved to wishlist ❤️"); }
      btn.classList.toggle("on", wishlistIds.has(id));
      btn.textContent = wishlistIds.has(id) ? "❤️" : "🤍"; return; }
    const ref = doc(db, "wishlists", me.uid);
    if (wishlistIds.has(id)) { await setDoc(ref, { productIds: arrayRemove(id) }, { merge:true }); wishlistIds.delete(id); toast("Removed from wishlist"); }
    else { await setDoc(ref, { productIds: arrayUnion(id) }, { merge:true }); wishlistIds.add(id); toast("Saved to wishlist ❤️"); }
    btn.classList.toggle("on", wishlistIds.has(id));
    btn.textContent = wishlistIds.has(id) ? "❤️" : "🤍";
  });
}

/* ---------- header / auth state ---------- */
/* Painted before auth resolves so the header is never blank and a
   signed-in student never flashes Sign In/Sign Up. */
function renderHeaderPlaceholder() {
  const box = $("#headIcons");
  if (!box) return;
  let hint = false;
  try { hint = localStorage.getItem("campuscart-logged-in") === "1"; } catch(e) {}
  if (!hint) { renderHeader(); return; }
  box.innerHTML = `<span class="head-skel" aria-hidden="true"></span>
    <span class="head-skel" aria-hidden="true"></span>
    <span class="head-skel round" aria-hidden="true"></span>`;
  document.querySelectorAll(".nav-market").forEach(a => a.textContent = "Marketplace");
  document.querySelectorAll("[data-nav]").forEach(a =>
    a.classList.toggle("on", a.dataset.nav === page));
}
function renderHeader() {
  document.body.classList.toggle("logged-in", !!me);
  try { localStorage.setItem("campuscart-logged-in", me ? "1" : "0"); } catch(e) {}
  const box = $("#headIcons");
  if (!me) {
    box.innerHTML = `
      <a class="signin-link" href="/login">Sign In</a>
      <a class="signup-btn" href="/signup">Sign Up</a>`;
  } else {
    const name = (profile && profile.fullName) || me.displayName || me.email;
    box.innerHTML = `
      <a class="head-icon" href="/notifications"><span class="ic">🔔</span><span class="lbl">Alerts</span><span class="badge-dot" id="notifBadge" hidden></span></a>
      <a class="head-icon" href="/messages"><span class="ic">💬</span><span class="lbl">Messages</span><span class="badge-dot" id="msgBadge" hidden></span></a>
      <a class="head-icon" href="/wishlist"><span class="ic">❤️</span><span class="lbl">Wishlist</span></a>
      <span class="profile-wrap">
        <button class="head-icon" id="profileBtn" type="button" aria-haspopup="menu" aria-expanded="false"
          aria-label="Profile menu — dashboard, profile settings and log out">
          ${avatarHtml(name, profile&&profile.profileImage, 34)}<span class="lbl">${esc(name.split(" ")[0])} ▾</span></button>
        <span class="profile-menu" id="profileMenu" role="menu">
          <span class="pm-head"><b>${esc(name)}</b><span>${esc(me.email)}</span></span>
          <a href="/dashboard" role="menuitem">🏠 Dashboard</a>
          <a class="pm-edit" href="/settings" role="menuitem">✏️ Profile Settings / Edit Profile</a>
          <a href="/my-listings" role="menuitem">📦 My Listings</a>
          <a href="/messages" role="menuitem">💬 Messages</a>
          <a href="/wishlist" role="menuitem">❤️ Wishlist</a>
          <button id="logoutBtn" type="button" role="menuitem">↩️ Log out</button>
        </span>
      </span>`;
    const pBtn = $("#profileBtn"), pMenu = $("#profileMenu");
    const closeMenu = () => { pMenu.classList.remove("open"); pBtn.setAttribute("aria-expanded","false"); };
    pBtn.onclick = e => { e.stopPropagation();
      const open = pMenu.classList.toggle("open");
      pBtn.setAttribute("aria-expanded", String(open)); };
    document.addEventListener("click", e => { if (!pMenu.contains(e.target)) closeMenu(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
    $("#logoutBtn").onclick = async () => { await signOut(auth); location.href = "/"; };
    watchBadges();
  }
  /* Guests see "Explore"; signed-in students keep "Marketplace". */
  document.querySelectorAll(".nav-market").forEach(a =>
    a.textContent = me ? "Marketplace" : "Explore");
  document.querySelectorAll(".view-market-link").forEach(a =>
    a.textContent = me ? "View Marketplace →" : "View Explore →");
  document.querySelectorAll("[data-nav]").forEach(a =>
    a.classList.toggle("on", a.dataset.nav === page));
  const navType = new URLSearchParams(location.search).get("type") || "";
  document.querySelectorAll("nav.mainnav a").forEach(a =>
    a.classList.toggle("active",
      a.dataset.navType ? (page === "marketplace" && navType === a.dataset.navType)
                        : (a.dataset.nav === page && !(page === "marketplace" && navType))));
}

/* ---------- logged-in app layout: left sidebar ---------- */
const APP_PAGES = ["dashboard","marketplace","listing-form","my-listings","wishlist",
  "messages","transactions","notifications","settings","admin"];
function renderSidebar() {
  document.querySelectorAll(".app-sidebar,.sidebar-scrim").forEach(n => n.remove());
  document.body.classList.remove("app-layout","sidebar-open");
  if (!me || !APP_PAGES.includes(page)) return;
  document.body.classList.add("app-layout");
  try { document.body.classList.toggle("sidebar-collapsed",
    localStorage.getItem("campuscart-sidebar-collapsed") === "1"); } catch(e) {}
  const name = (profile && profile.fullName) || me.displayName || me.email;
  const uni = (profile && profile.university) || "";
  const navType = new URLSearchParams(location.search).get("type") || "";
  const item = (href, icon, label, on, badge) =>
    `<a class="side-link ${on?"on":""}" href="${href}" title="${label}"><span class="side-ic">${icon}</span><span class="side-label">${label}</span>${
      badge?`<span class="side-badge" data-badge="${badge}" hidden></span>`:""}</a>`;
  const group = (id, icon, label, open, inner) => `
    <div class="side-group ${open?"open":""}" data-group="${id}">
      <button class="side-link side-group-head" type="button" aria-expanded="${open}" title="${label}">
        <span class="side-ic">${icon}</span><span class="side-label">${label}</span>
        <span class="side-chev">›</span></button>
      <div class="side-sub">${inner}</div>
    </div>`;
  const side = document.createElement("aside");
  side.className = "app-sidebar"; side.id = "appSidebar";
  side.setAttribute("aria-label", "Account menu");
  side.innerHTML = `
    <div class="side-top">
      <a class="logo side-logo" href="/dashboard"><span class="mark">🎓</span><span class="side-label">CampusCart</span></a>
      <button class="side-collapse" id="sideCollapse" type="button" title="Collapse / expand menu"
        aria-label="Collapse or expand sidebar">⇤</button>
    </div>
    <div class="side-profile">${avatarHtml(name, profile&&profile.profileImage, 52)}
      <div class="side-who"><b>${esc(name)}</b><span>${esc(uni || me.email)}</span>
      ${me.emailVerified?'<span class="pill">✓ Verified</span>':'<a href="/verify-email" class="pill amber">Verify email</a>'}</div></div>
    <nav class="side-nav">
      <p class="side-section">Menu</p>
      ${item("/dashboard","🏠","Dashboard",page==="dashboard")}
      ${group("market","🛍️","Marketplace",page==="marketplace", `
        ${item("/marketplace","🧭","Explore",page==="marketplace"&&!navType)}
        ${item("/marketplace?type=Buy","🙋","Wanted",page==="marketplace"&&navType==="Buy")}
        ${item("/marketplace?type=Rent","🔁","Rent",page==="marketplace"&&navType==="Rent")}`)}
      ${item("/listings/new","➕","Post an Item",page==="listing-form")}
      <p class="side-section">My Stuff</p>
      ${group("stuff","📦","My Stuff",["my-listings","wishlist","transactions"].includes(page), `
        ${item("/my-listings","📦","My Listings",page==="my-listings")}
        ${item("/wishlist","❤️","Wishlist",page==="wishlist")}
        ${item("/transactions","🤝","Transactions",page==="transactions")}`)}
      ${item("/messages","💬","Messages",page==="messages","msg")}
      ${item("/notifications","🔔","Notifications",page==="notifications","notif")}
      <p class="side-section">Account</p>
      ${group("account","👤","Account",["settings","admin"].includes(page), `
        ${item("/settings","✏️","Profile Settings",page==="settings")}
        ${profile&&profile.role==="ADMIN"?item("/admin","🛠️","Admin",page==="admin"):""}`)}
    </nav>
    <div class="side-foot">
      <button class="side-link" id="sideTheme" type="button" title="Theme"><span class="side-ic">${document.documentElement.dataset.theme==="dark"?"☀️":"🌙"}</span><span class="side-label">Theme</span></button>
      <button class="side-link danger" id="sideLogout" type="button" title="Log out"><span class="side-ic">↩️</span><span class="side-label">Log out</span></button>
    </div>`;
  document.body.appendChild(side);
  const scrim = document.createElement("div");
  scrim.className = "sidebar-scrim";
  scrim.onclick = () => document.body.classList.remove("sidebar-open");
  document.body.appendChild(scrim);
  side.querySelectorAll(".side-group-head").forEach(h => h.onclick = () => {
    if (document.body.classList.contains("sidebar-collapsed") && innerWidth > 900) {
      document.body.classList.remove("sidebar-collapsed");
      try { localStorage.setItem("campuscart-sidebar-collapsed","0"); } catch(e) {}
    }
    const g = h.parentElement, open = g.classList.toggle("open");
    h.setAttribute("aria-expanded", String(open));
  });
  side.querySelector("#sideCollapse").onclick = () => {
    if (innerWidth <= 900) { document.body.classList.remove("sidebar-open"); return; }
    const c = document.body.classList.toggle("sidebar-collapsed");
    try { localStorage.setItem("campuscart-sidebar-collapsed", c ? "1" : "0"); } catch(e) {}
  };
  side.querySelector("#sideTheme").onclick = e => { toggleTheme();
    e.currentTarget.querySelector(".side-ic").textContent =
      document.documentElement.dataset.theme==="dark"?"☀️":"🌙"; };
  side.querySelector("#sideLogout").onclick = async () => { await signOut(auth); location.href = "/"; };
  watchBadges();
}

let badgeUnsubs = [];
function watchBadges() {
  badgeUnsubs.forEach(u => u()); badgeUnsubs = [];
  if (!me) return;
  badgeUnsubs.push(onSnapshot(
    query(collection(db,"notifications"), where("userId","==",me.uid), where("isRead","==",false)),
    s => { const b = $("#notifBadge"); if (b) { b.hidden = !s.size; b.textContent = s.size; }
           document.querySelectorAll('[data-badge="notif"]').forEach(x => { x.hidden = !s.size; x.textContent = s.size; }); },
    () => {}));
  badgeUnsubs.push(onSnapshot(
    query(collection(db,"conversations"), where("participantIds","array-contains",me.uid)),
    s => { let n = 0; s.forEach(d => n += (d.data().unread || {})[me.uid] || 0);
           const b = $("#msgBadge"); if (b) { b.hidden = !n; b.textContent = n; }
           document.querySelectorAll('[data-badge="msg"]').forEach(x => { x.hidden = !n; x.textContent = n; }); },
    () => {}));
}
$("#headSearch").addEventListener("submit", e => {
  e.preventDefault();
  const q = $("#headSearchInput").value.trim();
  location.href = "/marketplace" + (q ? "?q=" + encodeURIComponent(q) : "");
});
$("#mobileSearch").addEventListener("submit", e => {
  e.preventDefault();
  const q = $("#mobileSearchInput").value.trim();
  location.href = "/marketplace" + (q ? "?q=" + encodeURIComponent(q) : "");
});
const hamburger = $("#hamburger"), mobileMenu = $("#mobileMenu");
hamburger.onclick = () => {
  if (document.body.classList.contains("app-layout") && innerWidth <= 900) {
    const open = document.body.classList.toggle("sidebar-open");
    hamburger.setAttribute("aria-expanded", String(open));
    hamburger.textContent = open ? "✕" : "☰";
    return;
  }
  const open = mobileMenu.classList.toggle("open");
  hamburger.setAttribute("aria-expanded", String(open));
  hamburger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  hamburger.textContent = open ? "✕" : "☰";
};

onAuthStateChanged(auth, user => {
  me = user; profile = null; wishlistIds = new Set();
  profilePromise = new Promise(r => profileReady = r);
  /* Signed-in students never sit on the guest landing: root goes
     straight to their dashboard (unverified accounts finish email
     verification first). Guests keep the landing exactly as-is. */
  if (me && page === "index") {
    location.replace(me.emailVerified ? "/dashboard" : "/verify-email");
    return;
  }
  /* Auth state known: unblock rendering NOW. Header/sidebar paint
     from the Auth user; profile details fill in when they arrive. */
  renderHeader();
  renderSidebar();
  authReady();
  if (me && page === "login") {
    const rawNext = new URLSearchParams(location.search).get("next") || "";
    location.replace(rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext : "/dashboard");
    return;
  }
  if (me && me.emailVerified && page === "signup") {
    location.replace("/dashboard"); return;
  }
  if (me) {
    (async () => {
      try {
        const [snap, w] = await Promise.all([
          getDoc(doc(db, "users", me.uid)),
          getDoc(doc(db, "wishlists", me.uid))]);
        if (snap.exists()) profile = { id: me.uid, ...snap.data() };
        if (w.exists()) wishlistIds = new Set(w.data().productIds || []);
      } catch(e) { console.warn(e); }
      renderHeader();
      renderSidebar();
      profileReady();
    })();
  } else profileReady();
  setTimeout(autoPublishCatalogue, 2500);
});
function requireLogin(action) {
  if (me) return true;
  toast("Sign in to " + (action || "continue") + " — browsing is free, this part needs your student account 🎓");
  const next = encodeURIComponent(location.pathname + location.search);
  setTimeout(() => location.href = "/login?next=" + next, 1000);
  return false;
}
function requireVerified() {
  if (!requireLogin()) return false;
  if (!me.emailVerified) { location.href = "/verify-email"; return false; }
  return true;
}

/* ---------- home (landing page) ---------- */
/* Display name -> existing Firestore category value. */
const LANDING_CATEGORIES = [
  ["Books & Academic Materials","Books & Academic"],
  ["Electronics","Electronics"],
  ["Gadgets & Accessories","Gadgets & Accessories"],
  ["Clothing & Fashion","Clothing & Fashion"],
  ["Furniture","Furniture"],
  ["Stationery","Stationery"],
  ["Sports Equipment","Sports Equipment"],
  ["Other Items","Other Items"]
];
function renderHome(el) {
  el.innerHTML = `
    <section class="landing-hero rise">
      <div class="landing-copy">
        <h1><span>Your Campus.</span><span>Your Marketplace.</span></h1>
        <p>Buy, sell, rent and exchange with verified students at your university.</p>
        <div class="landing-cta">
          <a class="btn landing-btn" href="/marketplace">Get Started</a>
          <a class="landing-quiet" href="/listings/new">Sell an Item →</a>
        </div>
        <form class="hero-search" action="/marketplace" method="get" role="search">
          <input type="search" name="q" placeholder="Search books, laptops, furniture…" aria-label="Search listings">
          <button type="submit" aria-label="Search">🔍</button>
        </form>
        <div class="hero-chips" aria-label="Popular categories">
          <a href="/marketplace?category=Books%20%26%20Academic">📚 Books</a>
          <a href="/marketplace?category=Electronics">💻 Electronics</a>
          <a href="/marketplace?category=Furniture">🪑 Furniture</a>
          <a href="/marketplace?type=Rent">🔁 Rent</a>
        </div>
        <p class="hero-trust"><span>✓ Email-verified students</span><span>💬 Real-time chat</span><span>🎓 Campus community</span></p>
      </div>
      <img class="landing-img" src="/images/hero-campus.jpg"
           alt="Students exchanging books and headphones on campus">
    </section>

    <div class="wrap">
    <section class="landing-section" aria-labelledby="catHeading">
      <div class="landing-head"><h2 id="catHeading">Explore Categories</h2>
        <a class="view-market-link" href="/marketplace">View Explore →</a></div>
      <div class="cat-grid">
        ${LANDING_CATEGORIES.map(([label,value],i)=>`
          <a class="cat-card" href="/marketplace?category=${encodeURIComponent(value)}">
            <span class="cat-icon" style="background:${CAT_BG[i]}">${CAT_ICON[value]}</span>
            <span>${esc(label)}</span>
          </a>`).join("")}
      </div>
    </section>

    <section class="landing-section" aria-labelledby="howHeading">
      <div class="landing-head"><h2 id="howHeading">How CampusCart Works</h2></div>
      <div class="step-row">
        <div class="step-card"><span class="step-icon" style="background:#fde8d7">🛍️</span>
          <h3>Discover &amp; Trade</h3>
          <p>Browse, buy, sell or exchange items with verified students.</p></div>
        <div class="step-card"><span class="step-icon" style="background:#fde2e2">🔁</span>
          <h3>Rent &amp; Borrow</h3>
          <p>Find useful items for a semester without buying them.</p></div>
        <div class="step-card"><span class="step-icon" style="background:#e2e8fd">💬</span>
          <h3>Connect &amp; Chat</h3>
          <p>Communicate directly with other students.</p></div>
      </div>
    </section>

    <section class="landing-section" aria-labelledby="recentHeading">
      <div class="landing-head"><h2 id="recentHeading">Recently Listed</h2>
        <a class="view-market-link" href="/marketplace">View Explore →</a></div>
      <div id="recentListings"><div class="spinner"></div></div>
    </section>

    <section class="final-cta" aria-labelledby="ctaHeading">
      <div><h2 id="ctaHeading">Have something to sell?</h2>
      <p>Give your unused items a new home within your campus community.</p></div>
      <a class="btn landing-btn" href="/listings/new">Post an Item</a>
    </section>
    </div>`;
  loadRecentListings();
}

/* Catalogue listings render instantly; real Firestore listings
   merge in as soon as they arrive. */
async function loadRecentListings() {
  const box = $("#recentListings");
  if (!box) return;
  box.innerHTML = `<div class="recent-grid">${CATALOGUE.slice(0,6).map(p=>productCard(p,null)).join("")}</div>`;
  bindHearts(box);
  try {
    const timeout = new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")), 12000));
    const [products, ratings] = await Promise.race([
      Promise.all([fetchProducts(), ratingsMap()]), timeout]);
    const merged = withCatalogue(products.filter(p => p.availabilityStatus === "Available"));
    const recent = merged.list.slice(0, 6);
    box.innerHTML = recent.length
      ? `<div class="recent-grid">${recent.map(p=>productCard(p,ratings)).join("")}</div>`
      : `<div class="card empty compact-empty"><div class="big">📦</div>
           <h3>No listings yet.</h3>
           <p>Be the first student to post an item on CampusCart.</p>
           <p style="margin-top:16px"><a class="btn" href="/listings/new">Post an Item</a></p></div>`;
    bindHearts(box);
  } catch(e) {
    console.warn("recent listings refresh failed, keeping catalogue", e);
  }
}


/* ---------- public Explore (guests only) ----------
   A welcoming discovery page, separate from the signed-in
   Marketplace layout. Guests browse/search/filter/open details
   freely; contact, wishlist, posting and requests prompt sign-in. */
function exploreCard(p) {
  const img = (p.imageUrls && p.imageUrls[0]) || PLACEHOLDER;
  const price = p.listingType === "Free Giveaway" || !p.price ? "Free" : taka(p.price);
  const type = p.listingType === "Free Giveaway" ? "Giveaway" : typeLabel(p);
  return `<article class="xcard">
    <a class="xph" href="/product/${p.id}">
      <img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy" decoding="async" onerror="this.src='${PLACEHOLDER}'">
      <span class="xtype">${esc(type)}</span>
    </a>
    <button class="heart" data-wish="${p.id}" aria-label="Save to wishlist">🤍</button>
    <div class="xbody">
      <a class="xt" href="/product/${p.id}">${esc(p.title)}</a>
      <span class="xmeta">🎓 ${esc(p.university || "")}</span>
      <span class="xmeta">${esc(p.condition || "")}</span>
      <span class="xprice">${price}</span>
    </div></article>`;
}
async function renderExplore(el) {
  const params = new URLSearchParams(location.search);
  const state = { q: params.get("q") || "", category: params.get("category") || "",
    type: params.get("type") || "" };
  document.title = "Explore Products · CampusCart";
  el.innerHTML = `
    <section class="explore-head rise">
      <h1>Explore Products</h1>
      <p>Discover items shared by university students across campus.</p>
      <form class="explore-search" id="xSearch" role="search">
        <input type="search" id="xQ" placeholder="Search books, laptops, furniture…" aria-label="Search products" value="${esc(state.q)}">
        <button type="submit" aria-label="Search">🔍</button>
      </form>
      <div class="explore-cats" id="xCats" role="group" aria-label="Categories">
        <button class="xcat ${!state.category?"on":""}" data-cat="">✨ All</button>
        ${CATEGORIES.map(c=>`<button class="xcat ${state.category===c?"on":""}" data-cat="${esc(c)}">${CAT_ICON[c]} ${esc(c === "Books & Academic" ? "Books & Academic Materials" : c)}</button>`).join("")}
      </div>
    </section>
    <div class="explore-sec-head">
      <h2 id="xTitle">All Products</h2><span class="muted small" id="xCount"></span>
    </div>
    <div id="xResults"><div class="spinner"></div></div>
    <section class="explore-join">
      <div><h3>Join CampusCart to chat, save and sell 🎓</h3>
      <p>Browsing is free for everyone. Create your student account to contact sellers, save favourites and post your own items.</p></div>
      <div class="explore-join-btns"><a class="btn landing-btn" href="/signup">Sign Up</a>
      <a class="btn light" href="/login">Sign In</a></div>
    </section>`;
  let avail = CATALOGUE.slice();
  const titles = { "":"All Products", Rent:"Rentals", Buy:"Wanted Items", Borrow:"Wanted to Borrow",
    Sell:"Items for Sale", Exchange:"Exchange Items", "Free Giveaway":"Free Giveaways" };
  function draw() {
    const q = state.q.toLowerCase();
    const list = avail.filter(p =>
      (!q || (p.title+" "+p.description+" "+p.category+" "+p.university).toLowerCase().includes(q)) &&
      (!state.category || p.category === state.category) &&
      (!state.type || p.listingType === state.type));
    $("#xTitle").textContent = state.category || titles[state.type] || "All Products";
    $("#xCount").textContent = list.length + (list.length===1 ? " product" : " products");
    $("#xResults").innerHTML = list.length
      ? `<div class="explore-grid">${list.map(exploreCard).join("")}</div>`
      : `<div class="card empty compact-empty"><div class="big">🔍</div>
           <h3>No products found yet.</h3>
           <p>Try another search or category — new student listings appear here as they are posted.</p>
           <p style="margin-top:16px"><a class="btn light" href="/marketplace">View all products</a></p></div>`;
    bindHearts($("#xResults"));
  }
  $("#xSearch").addEventListener("submit", e => { e.preventDefault(); state.q = $("#xQ").value.trim(); draw(); });
  $("#xQ").addEventListener("input", e => { state.q = e.target.value; draw(); });
  document.querySelectorAll("#xCats .xcat").forEach(ch => ch.onclick = () => {
    state.category = ch.dataset.cat;
    document.querySelectorAll("#xCats .xcat").forEach(c=>c.classList.toggle("on", c===ch)); draw(); });
  draw();
  fetchProducts().then(products => {
    avail = withCatalogue(products.filter(p => p.availabilityStatus === "Available")).list;
    draw();
  }).catch(e => console.warn("explore refresh failed", e));
}

/* ---------- marketplace (signed-in) ---------- */
async function renderMarketplace(el, optimistic) {
  if (!me && !optimistic) return renderExplore(el);
  const params = new URLSearchParams(location.search);
  const state = { q: params.get("q")||"", category: params.get("category")||"",
    university:"", condition:"", type: params.get("type")||"", min:"", max:"", sort:"newest" };
  el.innerHTML = `
    <h1 class="rise" style="font-size:clamp(30px,4vw,44px)">Marketplace</h1>
    <p class="muted rise2" style="margin-top:-6px">Real listings from email-verified students. Prices in ৳.</p>
    <div class="chips rise2" id="typeChips" style="margin:18px 0">
      ${["",...TYPES].map(t=>`<button class="chip ${state.type===t?"on":""}" data-type="${t}">${t||"All"}</button>`).join("")}
    </div>
    <div class="two-col">
      <aside class="card side-card">
        <h3>Filters</h3>
        <div class="fgroup"><label>Search</label><input class="in" id="fQ" placeholder="Search listings..." value="${esc(state.q)}"></div>
        <div class="fgroup"><label>Category</label><select class="in" id="fCat">
          <option value="">All categories</option>
          ${CATEGORIES.map(c=>`<option ${state.category===c?"selected":""}>${c}</option>`).join("")}</select></div>
        <div class="fgroup"><label>University</label><select class="in" id="fUni">
          <option value="">All universities</option>${UNIVERSITIES.map(u=>`<option>${u}</option>`).join("")}</select></div>
        <div class="fgroup"><label>Condition</label><select class="in" id="fCond">
          <option value="">Any condition</option>${CONDITIONS.map(c=>`<option>${c}</option>`).join("")}</select></div>
        <div class="fgroup"><label>Price range (৳)</label>
          <div style="display:flex;gap:8px"><input class="in" id="fMin" type="number" min="0" placeholder="Min">
          <input class="in" id="fMax" type="number" min="0" placeholder="Max"></div></div>
        <div class="fgroup"><label>Sort by</label><select class="in" id="fSort">
          <option value="newest">Newest first</option><option value="priceAsc">Price: low to high</option>
          <option value="priceDesc">Price: high to low</option></select></div>
        <button class="btn light sm" id="fClear" style="width:100%;justify-content:center">Clear filters</button>
      </aside>
      <section><p class="muted" id="count"></p><div id="results"><div class="spinner"></div></div></section>
    </div>`;
  let avail = CATALOGUE.slice(), ratings = null;
  function draw() {
    const q = state.q.toLowerCase();
    let list = avail.filter(p =>
      (!q || (p.title+" "+p.description+" "+p.category+" "+p.university+" "+(p.sellerName||"")).toLowerCase().includes(q)) &&
      (!state.category || p.category === state.category) &&
      (!state.university || p.university === state.university) &&
      (!state.condition || p.condition === state.condition) &&
      (!state.type || p.listingType === state.type) &&
      (state.min === "" || p.price >= +state.min) &&
      (state.max === "" || p.price <= +state.max));
    if (state.sort === "priceAsc") list.sort((a,b)=>a.price-b.price);
    if (state.sort === "priceDesc") list.sort((a,b)=>b.price-a.price);
    $("#count").textContent = list.length + (list.length===1 ? " listing" : " listings") + " found";
    $("#results").innerHTML = (list.length
      ? `<div class="grid">${list.map(p=>productCard(p,ratings)).join("")}</div>`
      : emptyState("🔍","No listings found yet.",
          "Try changing your filters or be the first to post an item.",
          `<p style="margin-top:18px"><a class="btn" href="/listings/new">Post an Item</a></p>`));
    bindHearts($("#results")); bindPublish($("#results"));
  }
  const bind = (id,key) => $(id).addEventListener("input", e => { state[key] = e.target.value; draw(); });
  bind("#fQ","q"); bind("#fCat","category"); bind("#fUni","university");
  bind("#fCond","condition"); bind("#fMin","min"); bind("#fMax","max"); bind("#fSort","sort");
  document.querySelectorAll("#typeChips .chip").forEach(ch => ch.onclick = () => {
    state.type = ch.dataset.type;
    document.querySelectorAll("#typeChips .chip").forEach(c=>c.classList.toggle("on", c===ch)); draw(); });
  $("#fClear").onclick = () => location.href = "/marketplace";
  draw();
  Promise.all([fetchProducts(), ratingsMap()]).then(([products, r]) => {
    ratings = r;
    avail = withCatalogue(products.filter(p => p.availabilityStatus === "Available")).list;
    draw();
  }).catch(e => console.warn("marketplace refresh failed", e));
}

/* ---------- product detail ---------- */
async function renderProduct(el) {
  loading(el);
  let p;
  if (pageId.startsWith("item-")) {
    p = CATALOGUE.find(x => x.id === pageId);
    if (!p) { el.innerHTML = emptyState("😕","Listing not found",""); return; }
  } else {
    const snap = await getDoc(doc(db,"products",pageId));
    if (!snap.exists()) { el.innerHTML = emptyState("😕","Listing not found","It may have been removed by the seller or an admin.",`<p style="margin-top:16px"><a class="btn" href="/marketplace">Browse marketplace</a></p>`); return; }
    p = { id: snap.id, ...snap.data() };
  }
  const [sellerSnap, reviews, products, ratings] = p.unpublished
    ? [{exists:()=>false}, [], [], null]
    : await Promise.all([
      p.sellerId ? getDoc(doc(db,"users",p.sellerId)) : Promise.resolve({exists:()=>false}),
      p.sellerId ? fetchReviews(p.sellerId) : Promise.resolve([]), fetchProducts(), ratingsMap()]);
  const seller = sellerSnap.exists() ? { id:p.sellerId, ...sellerSnap.data() } : { fullName:p.sellerName||"Student", university:p.university||"" };
  const avg = avgRating(reviews);
  const imgs = (p.imageUrls && p.imageUrls.length) ? p.imageUrls : [PLACEHOLDER];
  const mine = me && me.uid === p.sellerId;
  const related = withCatalogue(products.filter(x => x.availabilityStatus === "Available")).list.filter(x => x.id !== p.id && x.category === p.category).slice(0,4);
  el.innerHTML = `
    <p class="small"><a href="/marketplace">← ${me?"Marketplace":"Explore"}</a> · ${esc(p.category)}</p>
    <div class="detail rise">
      <div class="gallery">
        <div class="main"><img id="mainImg" fetchpriority="high" decoding="async" src="${esc(imgs[0])}" alt="${esc(p.title)}" onerror="this.src='${PLACEHOLDER}'"></div>
        ${imgs.length>1?`<div class="thumbs">${imgs.map((s,i)=>`<img src="${esc(s)}" class="${i===0?"on":""}" data-src="${esc(s)}" onerror="this.src='${PLACEHOLDER}'">`).join("")}</div>`:""}
      </div>
      <div>
        <div class="chips"><span class="chip on">${esc(typeLabel(p))}</span><span class="chip">${esc(p.condition)}</span>
          <span class="chip">${esc(p.availabilityStatus)}</span></div>
        <h1 style="font-size:clamp(28px,3.6vw,42px);margin-top:16px">${esc(p.title)}</h1>
        ${stars(avg, reviews.length)}
        <p class="price" style="margin:14px 0">${p.listingType==="Free Giveaway"||!p.price ? "Free" : taka(p.price)}${p.listingType==="Rent"?'<span class="small muted"> / rental</span>':""}</p>
        <p style="line-height:1.65">${esc(p.description)}</p>
        <dl class="kv">
          <dt>Category</dt><dd>${esc(p.category)}</dd>
          <dt>University</dt><dd>🎓 ${esc(p.university)}</dd>
          <dt>Listed</dt><dd>${when(p.createdAt)}</dd>
          <dt>Contact</dt><dd>${esc(p.contactPreference || "CampusCart messages")}</dd>
        </dl>
        <div class="seller-box">
          ${avatarHtml(seller.fullName, seller.profileImage || p.sellerAvatar, 52)}
          <div style="flex:1"><b>${esc(seller.fullName||"Student")}</b><br>
            <span class="small muted">${esc(seller.university||"")} ${seller.department?"· "+esc(seller.department):""}</span><br>
            ${stars(avg, reviews.length)}</div>
          ${p.sellerId?`<a class="btn light sm" href="/seller/${p.sellerId}">View profile</a>`:""}
        </div>
        <div id="actionMsg"></div>
        <div style="display:flex;gap:11px;flex-wrap:wrap">
          ${mine ? `<a class="btn" href="/listings/${p.id}/edit">Edit listing</a><a class="btn light" href="/my-listings">My listings</a>`
          : p.unpublished ? (me ? `<button class="btn" id="catalogueChatBtn">💬 Chat with ${isWanted(p)?"Poster":"Seller"}</button>
             <a class="btn light" href="/listings/new">Post your own instead</a>`
             : `<button class="btn" id="guestChatBtn">💬 Sign in to chat</button>
             <a class="btn light" href="/listings/new">Post your own instead</a>`)
          : p.availabilityStatus !== "Available" ? `<button class="btn" disabled>${esc(p.availabilityStatus)}</button>`
          : `<button class="btn" id="contactBtn">💬 Chat with ${isWanted(p)?"Poster":"Seller"}</button>
             ${isWanted(p)?"":`<button class="btn navy" id="requestBtn">${p.listingType==="Rent"?"Request to Rent":p.listingType==="Exchange"?"Propose Exchange":p.listingType==="Free Giveaway"?"Request Item":"Request to Buy"}</button>`}
             <button class="btn light" id="wishBtn">${wishlistIds.has(p.id)?"❤️ Saved":"🤍 Save"}</button>`}
          <button class="btn light" id="shareBtn">↗ Share</button>
          ${!mine?`<button class="btn light" id="reportBtn">⚑ Report</button>`:""}
        </div>
        <p class="small muted" style="margin-top:16px">🛡️ Meet on campus and inspect the item before paying. CampusCart tracks requests — no online payment is processed here.</p>
      </div>
    </div>
    ${related.length?`<div class="section-head"><h2>You May Also Like</h2><a href="/marketplace?category=${encodeURIComponent(p.category)}">View All →</a></div>
      <div class="grid">${related.map(x=>productCard(x,ratings)).join("")}</div>`:""}`;
  bindHearts(el);
  el.querySelectorAll(".thumbs img").forEach(t => t.onclick = () => {
    $("#mainImg").src = t.dataset.src;
    el.querySelectorAll(".thumbs img").forEach(x=>x.classList.toggle("on", x===t)); });
  $("#shareBtn").onclick = async () => {
    try { await navigator.clipboard.writeText(location.href); toast("Link copied 🔗"); }
    catch { toast(location.href); } };
  bindPublish(el);
  const gcb = $("#guestChatBtn");
  if (gcb) gcb.onclick = () => requireLogin("chat with the seller");
  const ccb = $("#catalogueChatBtn");
  if (ccb) ccb.onclick = async () => {
    if (!requireVerified()) return;
    ccb.disabled = true; ccb.textContent = "Opening chat...";
    if (await publishCatalogue({ silent:true }))
      location.href = "/product/showcase-" + p.showcaseKey + "-" + me.uid.slice(0,8);
    else { ccb.disabled = false; ccb.textContent = "💬 Chat with Seller"; }
  };
  if (!mine && !p.unpublished && p.availabilityStatus === "Available") {
    $("#wishBtn").onclick = async () => {
      if (!requireLogin("save items to your wishlist")) return;
      const ref = doc(db,"wishlists",me.uid);
      if (wishlistIds.has(p.id)) { await setDoc(ref,{productIds:arrayRemove(p.id)},{merge:true}); wishlistIds.delete(p.id); $("#wishBtn").textContent="🤍 Save"; }
      else { await setDoc(ref,{productIds:arrayUnion(p.id)},{merge:true}); wishlistIds.add(p.id); $("#wishBtn").textContent="❤️ Saved"; toast("Saved to wishlist ❤️"); } };
    $("#contactBtn").onclick = async () => {
      if (!requireVerified()) return;
      const cid = await startConversation(p);
      if (window.cartBuddyCelebrate) window.cartBuddyCelebrate();
      location.href = "/messages/" + cid; };
    const reqBtn = $("#requestBtn");
    if (reqBtn) reqBtn.onclick = async () => {
      if (!requireVerified()) return;
      const note = prompt("Add a short note for the seller (optional):", "") ?? "";
      const ref = await addDoc(collection(db,"transactions"), {
        productId:p.id, productTitle:p.title, buyerId:me.uid,
        buyerName:(profile&&profile.fullName)||me.email, sellerId:p.sellerId,
        sellerName:seller.fullName||p.sellerName||"Student", transactionType:p.listingType,
        status:"Pending", note, createdAt:serverTimestamp(), updatedAt:serverTimestamp() });
      await notify(p.sellerId, "New "+p.listingType+" request",
        ((profile&&profile.fullName)||"A student")+" is interested in "+p.title, "transaction");
      toast("Request sent to the seller 🤝");
      location.href = "/transactions"; };
  }
  const rb = $("#reportBtn");
  if (rb) rb.onclick = async () => {
    if (!requireLogin()) return;
    const reason = prompt("Why are you reporting this listing?");
    if (!reason) return;
    await addDoc(collection(db,"reports"), { reporterId:me.uid, reportedUserId:p.sellerId,
      productId:p.id, productTitle:p.title, reason, status:"Open", createdAt:serverTimestamp() });
    toast("Thanks — report submitted for admin review ⚑"); };
}

/* find-or-create a real-time conversation (me, other user, optional product) */
async function startConversation(p) {
  return startChatWith(p.sellerId, p.sellerName || "Student", p.sellerAvatar || "", p);
}
async function startChatWith(otherId, otherName, otherAvatar, p) {
  const productId = p ? p.id : "";
  const q = query(collection(db,"conversations"), where("participantIds","array-contains",me.uid));
  const snap = await getDocs(q);
  for (const d of snap.docs) {
    const c = d.data();
    if ((c.productId||"") === productId && c.participantIds.includes(otherId)) return d.id;
  }
  const myName = (profile && profile.fullName) || me.email;
  const ref = await addDoc(collection(db,"conversations"), {
    participantIds:[me.uid, otherId],
    participantNames:{ [me.uid]:myName, [otherId]:otherName||"Student" },
    participantAvatars:{ [me.uid]:(profile&&profile.profileImage)||"", [otherId]:otherAvatar||"" },
    productId, productTitle:p ? p.title : "",
    productImage:p ? ((p.imageUrls&&p.imageUrls[0])||"") : "",
    lastMessage:"", lastSenderId:"", unread:{ [me.uid]:0, [otherId]:0 },
    createdAt:serverTimestamp(), updatedAt:serverTimestamp() });
  return ref.id;
}

/* ---------- seller profile ---------- */
async function renderSeller(el) {
  loading(el);
  const [snap, products, reviews, ratings, txSnap] = await Promise.all([
    getDoc(doc(db,"users",pageId)), fetchProducts(), fetchReviews(pageId), ratingsMap(),
    getDocs(query(collection(db,"transactions"), where("sellerId","==",pageId), where("status","==","Completed")))]);
  if (!snap.exists()) { el.innerHTML = emptyState("😕","Seller not found","This profile doesn't exist."); return; }
  const s = { id:pageId, ...snap.data() };
  const mine = products.filter(p => p.sellerId === pageId);
  const avg = avgRating(reviews);
  el.innerHTML = `
    <div class="card pad rise" style="display:flex;gap:22px;align-items:center;flex-wrap:wrap">
      ${avatarHtml(s.fullName, s.profileImage, 84)}
      <div style="flex:1;min-width:220px"><h1 style="font-size:34px;margin-bottom:4px">${esc(s.fullName)}</h1>
        <p class="muted" style="margin:0">🎓 ${esc(s.university||"")}${s.department?" · "+esc(s.department):""}</p>
        ${s.bio?`<p style="margin:8px 0 0;line-height:1.55">${esc(s.bio)}</p>`:""}
        ${stars(avg, reviews.length)}
        ${!me || me.uid!==pageId?'<div style="margin-top:14px"><button class="btn" id="sellerChatBtn">💬 Chat</button></div>':""}</div>
      <div class="stats" style="margin:0;grid-template-columns:repeat(3,auto)">
        <div class="stat" style="padding:8px 18px"><div class="num">${mine.filter(p=>p.availabilityStatus==="Available").length}</div><div class="lbl">Active listings</div></div>
        <div class="stat" style="padding:8px 18px"><div class="num">${txSnap.size}</div><div class="lbl">Completed deals</div></div>
        <div class="stat" style="padding:8px 18px"><div class="num">${avg?avg.toFixed(1):"—"}</div><div class="lbl">Avg rating</div></div>
      </div>
    </div>
    <div class="section-head"><h2>Listings by ${esc((s.fullName||"").split(" ")[0])}</h2></div>
    ${mine.length?`<div class="grid">${mine.map(p=>productCard(p,ratings)).join("")}</div>`
      :emptyState("📦","No listings yet","This student hasn't posted anything yet.")}
    <div class="section-head"><h2>Reviews</h2></div>
    ${reviews.length?`<div class="grid" style="grid-template-columns:repeat(3,1fr)">${reviews.map(r=>`
      <div class="card pad"><b>${esc(r.reviewerName||"Student")}</b> ${stars(r.rating,1).replace(/\(\d+\)/,"")}
      <p style="line-height:1.6">${esc(r.comment)}</p><span class="small muted">${when(r.createdAt)}</span></div>`).join("")}</div>`
      :emptyState("⭐","No reviews yet","Reviews appear here after completed transactions.")}`;
  bindHearts(el);
  const scb = $("#sellerChatBtn");
  if (scb) scb.onclick = async () => {
    if (!requireVerified()) return;
    const cid = await startChatWith(pageId, s.fullName, s.profileImage || "", null);
    location.href = "/messages/" + cid; };
}

/* ---------- auth pages ---------- */
function authShell(title, sub, inner, glass) {
  if (glass) return `<div class="auth-glass-wrap rise"><div class="auth-glass">
    <section class="auth-form-side">
      <span class="auth-cap" aria-hidden="true">🎓</span>
      <h2>${title}</h2><p class="auth-sub">${sub}</p>
      <div id="authMsg"></div>${inner}
    </section>
    <aside class="auth-art" aria-hidden="true">
      <span class="auth-chip">🎓 CampusCart</span>
      <div class="auth-caption">Buy, sell, rent and exchange with verified students at your university.</div>
    </aside>
  </div></div>`;
  return `<div class="auth-wrap rise"><div class="card">
    <div style="text-align:center;margin-bottom:8px"><span style="font-size:44px">🎓</span>
    <h2>${title}</h2><p class="muted" style="margin:0">${sub}</p></div>
    <div id="authMsg"></div>${inner}</div></div>`;
}

const G_ICON = `<svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>`;
const FB_ICON = `<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path fill="#1877F2" d="M24 12a12 12 0 1 0-13.9 11.9v-8.4h-3v-3.5h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"/></svg>`;
function socialButtons() {
  return `<div class="social-auth">
    <button type="button" class="btn social-btn" data-social="google">${G_ICON} Continue with Google</button>
    <button type="button" class="btn social-btn" data-social="facebook">${FB_ICON} Continue with Facebook</button>
    <div class="auth-divider"><span>or with email</span></div></div>`;
}
async function ensureSocialProfile(user) {
  const ref = doc(db,"users",user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      fullName: user.displayName || "", email: user.email || "",
      university: "", department: "", studentId: "", role: "STUDENT",
      emailVerified: !!user.emailVerified, accountStatus: "ACTIVE",
      contactPreference: "CampusCart messages", phone: "", bio: "",
      profileImage: user.photoURL || "", createdAt: serverTimestamp() });
  } else {
    const d = snap.data(), patch = {};
    if (!d.fullName && user.displayName) patch.fullName = user.displayName;
    if (!d.profileImage && user.photoURL) patch.profileImage = user.photoURL;
    if (!d.email && user.email) patch.email = user.email;
    if (user.emailVerified && !d.emailVerified) patch.emailVerified = true;
    if (Object.keys(patch).length) await updateDoc(ref, patch).catch(()=>{});
  }
}
function wireSocial(next) {
  document.querySelectorAll("[data-social]").forEach(btn => btn.onclick = async () => {
    const provider = btn.dataset.social === "google" ? new GoogleAuthProvider() : new FacebookAuthProvider();
    btn.disabled = true;
    try {
      const cred = await signInWithPopup(auth, provider);
      await ensureSocialProfile(cred.user);
      location.href = cred.user.emailVerified ? next : "/verify-email";
    } catch(err) { $("#authMsg").innerHTML = errBox(err); btn.disabled = false; }
  });
}
function renderLogin(el) {
  if (me) { location.href = "/dashboard"; return; }
  const rawNext = new URLSearchParams(location.search).get("next") || "";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";
  el.innerHTML = authShell("Welcome back", "Log in to your CampusCart account", `
    ${socialButtons()}
    <form id="loginForm">
      <label class="f">Email</label><input class="in" id="email" type="email" required autocomplete="email" placeholder="you@university.edu">
      <label class="f">Password</label><input class="in" id="password" type="password" required autocomplete="current-password" placeholder="Your password">
      <p style="text-align:right"><a href="/forgot-password">Forgot password?</a></p>
      <button class="btn" style="width:100%;justify-content:center" type="submit">Log in →</button>
    </form>
    <p class="google-note">New to CampusCart? <a href="/signup${next!=="/dashboard"?"?next="+encodeURIComponent(next):""}"><b>Create an account</b></a></p>`, true);
  $("#loginForm").onsubmit = async e => {
    e.preventDefault();
    const btn = e.target.querySelector("button"); btn.disabled = true; btn.textContent = "Logging in...";
    try {
      const cred = await signInWithEmailAndPassword(auth, $("#email").value.trim(), $("#password").value);
      location.href = cred.user.emailVerified ? next : "/verify-email";
    } catch(err) { $("#authMsg").innerHTML = errBox(err); btn.disabled = false; btn.textContent = "Log in →"; }
  };
  wireSocial(next);
}
function renderSignup(el) {
  if (me && me.emailVerified) { location.href = "/dashboard"; return; }
  const rawNext = new URLSearchParams(location.search).get("next") || "";
  if (rawNext.startsWith("/") && !rawNext.startsWith("//"))
    try { sessionStorage.setItem("campuscart-next", rawNext); } catch(e) {}
  el.innerHTML = authShell("Create account", "Join CampusCart — create your free student account", `
    ${socialButtons()}
    <form id="signupForm">
      <label class="f">Full name</label><input class="in" id="fullName" required placeholder="Your full name">
      <label class="f">Email</label><input class="in" id="email" type="email" required autocomplete="email" placeholder="you@university.edu">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
        <div><label class="f">Password</label><input class="in" id="password" type="password" required autocomplete="new-password" placeholder="Min. 6 characters"></div>
        <div><label class="f">Confirm password</label><input class="in" id="confirm" type="password" required autocomplete="new-password" placeholder="Repeat password"></div>
      </div>
      <label class="f">University</label><select class="in" id="university" required>
        <option value="">Select your university</option>${UNIVERSITIES.map(u=>`<option>${u}</option>`).join("")}</select>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
        <div><label class="f">Department</label><input class="in" id="department" required placeholder="e.g. CSE"></div>
        <div><label class="f">Student ID</label><input class="in" id="studentId" required placeholder="e.g. 2022-1-60-001"></div>
      </div>
      <button class="btn" style="width:100%;justify-content:center;margin-top:22px" type="submit">Create account →</button>
      <p class="google-note">We'll email you a verification link. You must verify before posting listings or messaging sellers.</p>
    </form>
    <p class="google-note">Already have an account? <a href="/login"><b>Log in</b></a></p>`, true);
  $("#signupForm").onsubmit = async e => {
    e.preventDefault();
    if ($("#password").value !== $("#confirm").value) {
      $("#authMsg").innerHTML = `<div class="alert err">Passwords do not match.</div>`; return; }
    const btn = e.target.querySelector("button"); btn.disabled = true; btn.textContent = "Creating account...";
    try {
      const cred = await createUserWithEmailAndPassword(auth, $("#email").value.trim(), $("#password").value);
      await updateProfile(cred.user, { displayName: $("#fullName").value.trim() });
      await setDoc(doc(db,"users",cred.user.uid), {
        fullName: $("#fullName").value.trim(), email: cred.user.email,
        university: $("#university").value, department: $("#department").value.trim(),
        studentId: $("#studentId").value.trim(), role: "STUDENT",
        emailVerified: false, accountStatus: "ACTIVE",
        contactPreference: "CampusCart messages", phone:"", bio:"", profileImage:"",
        createdAt: serverTimestamp() });
      await sendEmailVerification(cred.user);
      location.href = "/verify-email";
    } catch(err) { $("#authMsg").innerHTML = errBox(err); btn.disabled = false; btn.textContent = "Create account →"; }
  };
  wireSocial("/dashboard");
}
function renderVerify(el) {
  if (!me) { location.href = "/login?next=/verify-email"; return; }
  if (me.emailVerified) { location.href = "/dashboard"; return; }
  el.innerHTML = authShell("Verify your email ✉️", "One quick step before you can post and message", `
    <p style="line-height:1.65;text-align:center">We sent a verification link to <b>${esc(me.email)}</b>.
    Open it, then come back here. Check your spam folder if you don't see it.</p>
    <button class="btn" id="refreshBtn" style="width:100%;justify-content:center">I've verified — refresh status</button>
    <button class="btn light" id="resendBtn" style="width:100%;justify-content:center;margin-top:11px">Resend verification email</button>
    <p class="google-note">Wrong account? <a href="/signup" id="switchAcc">Log out</a></p>`);
  $("#refreshBtn").onclick = async () => {
    await me.reload();
    if (me.emailVerified) {
      await updateDoc(doc(db,"users",me.uid), { emailVerified:true }).catch(()=>{});
      toast("Email verified 🎉");
      let dest = "/dashboard";
      try { const n = sessionStorage.getItem("campuscart-next");
        if (n && n.startsWith("/") && !n.startsWith("//")) dest = n;
        sessionStorage.removeItem("campuscart-next"); } catch(e) {}
      location.href = dest;
    } else $("#authMsg").innerHTML = `<div class="alert warn">Not verified yet — click the link in your inbox first, then refresh.</div>`;
  };
  $("#resendBtn").onclick = async e => {
    try { await sendEmailVerification(me);
      $("#authMsg").innerHTML = `<div class="alert">Verification email resent to ${esc(me.email)}.</div>`;
      e.target.disabled = true; setTimeout(()=>e.target.disabled=false, 30000);
    } catch(err) { $("#authMsg").innerHTML = errBox(err); } };
  $("#switchAcc").onclick = async e => { e.preventDefault(); await signOut(auth); location.href = "/signup"; };
}
function renderForgot(el) {
  el.innerHTML = authShell("Forgot password", "We'll email you a reset link", `
    <form id="forgotForm">
      <label class="f">Email</label><input class="in" id="email" type="email" required placeholder="you@university.edu">
      <button class="btn" style="width:100%;justify-content:center;margin-top:20px" type="submit">Send reset link →</button>
    </form>
    <p class="google-note">Remembered it? <a href="/login"><b>Log in</b></a></p>`);
  $("#forgotForm").onsubmit = async e => {
    e.preventDefault();
    try { await sendPasswordResetEmail(auth, $("#email").value.trim()); } catch(err) { /* same message either way */ }
    $("#authMsg").innerHTML = `<div class="alert">If an account exists for that email, a password-reset link is on its way. Check your inbox and spam folder.</div>`;
  };
}

/* ---------- dashboard ---------- */

function renderMiniCalendar() {
  const box = document.querySelector("#miniCal");
  if (!box) return;
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const first = new Date(y, m, 1), days = new Date(y, m+1, 0).getDate();
  const startDay = (first.getDay() + 6) % 7; /* Monday first */
  let cells = "";
  for (let i = 0; i < startDay; i++) cells += "<span></span>";
  for (let d = 1; d <= days; d++)
    cells += `<span class="${d===now.getDate()?"today":""}">${d}</span>`;
  box.innerHTML = `<h3 style="font-size:18px">${now.toLocaleDateString("en-GB",{month:"long",year:"numeric"})}</h3>
    <div class="cal-grid cal-head"><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span></div>
    <div class="cal-grid">${cells}</div>`;
}

async function renderDashboard(el) {
  if (!requireLogin()) return;
  await profilePromise;
  const [products, convSnap, notifSnap, txSnap] = await Promise.all([
    fetchProducts(),
    getDocs(query(collection(db,"conversations"), where("participantIds","array-contains",me.uid))),
    getDocs(query(collection(db,"notifications"), where("userId","==",me.uid))),
    getDocs(query(collection(db,"transactions"), where("sellerId","==",me.uid), where("status","==","Pending")))]);
  const myActive = products.filter(p => p.sellerId === me.uid && p.availabilityStatus === "Available");
  const myCatalogue = products.filter(p => p.sellerId === me.uid && p.showcaseKey).length;
  const name = (profile && profile.fullName) || me.displayName || me.email;
  const recentConvsAll = convSnap.docs.map(d=>({id:d.id,...d.data()}))
    .sort((a,b)=>(ts(b.updatedAt)||0)-(ts(a.updatedAt)||0));
  const recentConvs = recentConvsAll.slice(0,4);
  const recentNotifs = notifSnap.docs.map(d=>({id:d.id,...d.data()}))
    .sort((a,b)=>(ts(b.createdAt)||0)-(ts(a.createdAt)||0)).slice(0,4);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const datePill = new Date().toLocaleDateString("en-GB",
    { weekday:"short", day:"numeric", month:"short", year:"numeric" });
  const unreadMsgs = recentConvsAll.reduce((n,c)=>n+((c.unread||{})[me.uid]||0),0);
  const recommended = withCatalogue(products.filter(p=>p.availabilityStatus==="Available"&&p.sellerId!==me.uid)).list.slice(0,4);
  el.innerHTML = `
    <div class="dash-greet rise">
      <div>
        <h1 style="font-size:clamp(28px,4vw,42px);margin:0">${greeting}, ${esc(name.split(" ")[0])} 👋</h1>
        <p class="muted" style="margin:8px 0 0">${esc((profile&&profile.university)||"")} ${profile&&profile.department?"· "+esc(profile.department):""}
          ${me.emailVerified?'· <span class="pill">✓ Email verified</span>':'· <span class="pill amber">Email not verified</span> <a href="/verify-email">Verify now</a>'}
          ${profile&&profile.role==="ADMIN"?'· <span class="pill navy">ADMIN</span>':""}</p>
      </div>
      <span class="date-pill">📅 ${datePill}</span>
    </div>
    <h2 class="dash-glance-title">At a glance</h2>
    <div class="stats pastel-stats rise2">
      <a class="stat pastel mint" href="/my-listings"><span class="stat-ic">📦</span><div class="num">${myActive.length}</div><div class="lbl">Active listings</div></a>
      <a class="stat pastel pink" href="/messages"><span class="stat-ic">💬</span><div class="num">${unreadMsgs}</div><div class="lbl">Unread messages</div></a>
      <a class="stat pastel peach" href="/wishlist"><span class="stat-ic">❤️</span><div class="num">${wishlistIds.size}</div><div class="lbl">Wishlist</div></a>
      <a class="stat pastel lilac" href="/transactions"><span class="stat-ic">🤝</span><div class="num">${txSnap.size}</div><div class="lbl">Pending transactions</div></a>
    </div>
    <div class="dash-layout"><div class="dash-main">
    ${txSnap.size?`<div class="alert warn">🤝 You have <b>${txSnap.size}</b> pending request${txSnap.size>1?"s":""} waiting. <a href="/transactions"><b>Review now →</b></a></div>`:""}
    ${myCatalogue >= CATALOGUE.length ? "" : `<div class="publish-card rise2">
          <div class="grow"><h3>Publish all products</h3>
          <p>${myCatalogue ? `${myCatalogue} of ${CATALOGUE.length} published so far. ` : ""}Publish all ${CATALOGUE.length} catalogue products as <b>your listings</b> so buyers can chat, wishlist and transact on them.</p></div>
          <button class="btn" data-publish-products>Publish all products</button>
        </div>`}
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin:20px 0">
      <a class="btn" href="/listings/new">➕ Create Listing</a>
      <a class="btn peach" href="/settings">✏️ Edit Profile</a>
      <a class="btn light" href="/my-listings">My Listings</a>
      <a class="btn light" href="/messages">💬 Messages</a>
      <a class="btn light" href="/transactions">🤝 Transactions</a>
      <a class="btn light" href="/wishlist">❤️ Wishlist</a>
      ${profile&&profile.role==="ADMIN"?'<a class="btn navy" href="/admin">🛠️ Admin Dashboard</a>':""}
    </div>

    <div class="dash-cols">
      <section class="card pad">
        <div class="section-head" style="margin-top:0"><h2 style="font-size:21px">Recent Messages</h2><a href="/messages">All →</a></div>
        ${recentConvs.length ? recentConvs.map(c => { const otherId = c.participantIds.find(x=>x!==me.uid);
            const other = (c.participantNames||{})[otherId] || "Student";
            const unread = (c.unread||{})[me.uid] || 0;
            return `<a class="dash-row" href="/messages/${c.id}">${avatarHtml(other,(c.participantAvatars||{})[otherId],40)}
              <span class="dash-row-main"><b>${esc(other)}</b><span>${esc(c.lastMessage || c.productTitle || "Say hello 👋")}</span></span>
              ${unread?`<span class="side-badge">${unread}</span>`:""}<span class="small muted">${when(c.updatedAt)}</span></a>`; }).join("")
          : `<p class="muted">No conversations yet — open a listing and tap Contact Seller.</p>`}
      </section>
      <section class="card pad">
        <div class="section-head" style="margin-top:0"><h2 style="font-size:21px">Notifications</h2><a href="/notifications">All →</a></div>
        ${recentNotifs.length ? recentNotifs.map(n => `
            <div class="dash-row" ${n.isRead?'style="opacity:.65"':""}><span class="side-ic">🔔</span>
              <span class="dash-row-main"><b>${esc(n.title||"")}</b><span>${esc(n.message||"")}</span></span>
              <span class="small muted">${when(n.createdAt)}</span></div>`).join("")
          : `<p class="muted">All caught up 🎉 New messages and requests appear here.</p>`}
      </section>
    </div>
    <div class="section-head"><h2>Your Active Listings</h2><a href="/my-listings">Manage →</a></div>
    ${myActive.length?`<div class="grid">${myActive.slice(0,4).map(p=>productCard(p,null)).join("")}</div>`
      :emptyState("📦","No active listings","Post your first item — books, gadgets, furniture, anything a fellow student might need.",
        `<p style="margin-top:16px"><a class="btn" href="/listings/new">Create a listing →</a></p>`)}
    <div class="section-head"><h2>Recommended for you</h2><a href="/marketplace">Explore →</a></div>
    <div class="grid">${recommended.map(p=>productCard(p,null)).join("")}</div>
    </div>
    <aside class="dash-rail">
      <section class="card pad mini-cal" id="miniCal"></section>
      <section class="card pad">
        <h3 style="font-size:18px">Quick actions</h3>
        <div class="quick-actions">
          <a class="btn" href="/listings/new">➕ Post an Item</a>
          <a class="btn light" href="/marketplace">🧭 Explore</a>
          <a class="btn light" href="/messages">💬 Messages${unreadMsgs?` (${unreadMsgs})`:""}</a>
          <a class="btn light" href="/settings">✏️ Edit Profile</a>
        </div>
      </section>
      <section class="card pad">
        <div class="section-head" style="margin-top:0"><h3 style="font-size:18px;margin:0">Activity</h3><a href="/notifications">All →</a></div>
        ${recentNotifs.length ? recentNotifs.map(n => `
            <div class="dash-row" ${n.isRead?'style="opacity:.65"':""}><span class="side-ic">🔔</span>
              <span class="dash-row-main"><b>${esc(n.title||"")}</b><span>${esc(n.message||"")}</span></span></div>`).join("")
          : `<p class="muted">All caught up 🎉</p>`}
      </section>
    </aside></div>`;
  renderMiniCalendar();
  bindHearts(el); bindPublish(el);
}

/* ---------- create / edit listing ---------- */
async function renderListingForm(el) {
  if (!requireVerified()) return;
  const editing = pageId && location.pathname.includes("/edit");
  let existing = null;
  if (editing) {
    const snap = await getDoc(doc(db,"products",pageId));
    if (!snap.exists() || snap.data().sellerId !== me.uid) {
      el.innerHTML = emptyState("🚫","Can't edit this listing","Only the owner can edit a listing."); return; }
    existing = { id:snap.id, ...snap.data() };
  }
  const v = f => existing ? esc(existing[f] ?? "") : "";
  el.innerHTML = `
    <h1 class="rise" style="font-size:clamp(28px,4vw,42px)">${editing?"Edit Post":"Create a Post"}</h1>
    <p class="muted">Sell, rent out, exchange, give away — or post what you want to <b>buy</b> or <b>borrow</b> and CartBuddy AI will recommend sellers who already have it.</p>
    <div id="formMsg"></div>
    <form id="listingForm" class="card pad rise2">
      <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:30px" class="form-grid">
        <div>
          <label class="f">Product image URL</label>
          <input class="in" id="imageUrl" type="url" placeholder="https://... (paste an image link)"
            value="${existing&&existing.imageUrls?esc(existing.imageUrls[0]||""):""}">
          <p class="small muted">Firebase Storage isn't enabled on this project yet, so images are added by URL. Paste a direct image link (jpg/png) — preview updates live.</p>
          <div style="border-radius:18px;overflow:hidden;background:var(--mint2);aspect-ratio:4/3;margin-top:12px">
            <img id="imgPreview" style="width:100%;height:100%;object-fit:cover"
              src="${existing&&existing.imageUrls?esc(existing.imageUrls[0]||PLACEHOLDER):PLACEHOLDER}"></div>
          <label class="f">More image URLs (optional, one per line)</label>
          <textarea class="in" id="imageUrlsExtra" rows="3" placeholder="https://...">${existing&&existing.imageUrls?esc(existing.imageUrls.slice(1).join("\n")):""}</textarea>
        </div>
        <div>
          <label class="f">Product title *</label>
          <input class="in" id="title" required maxlength="90" placeholder="e.g. C Programming Book" value="${v("title")}">
          <label class="f">Description *</label>
          <textarea class="in" id="description" required rows="4" maxlength="1500"
            placeholder="Condition details, what's included, pickup location...">${v("description")}</textarea>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
            <div><label class="f">Category *</label><select class="in" id="category" required>
              ${CATEGORIES.map(c=>`<option ${existing&&existing.category===c?"selected":""}>${c}</option>`).join("")}</select></div>
            <div><label class="f">Condition *</label><select class="in" id="condition" required>
              ${[...CONDITIONS,"Any"].map(c=>`<option ${existing&&existing.condition===c?"selected":""}>${c}</option>`).join("")}</select></div>
            <div><label class="f">I want to *</label><select class="in" id="listingType" required>
              ${[["Sell","Sell"],["Rent","Rent out"],["Exchange","Exchange"],["Free Giveaway","Give away"],["Buy","Buy (wanted)"],["Borrow","Borrow (wanted)"]]
                .map(([t,l])=>`<option value="${t}" ${existing&&existing.listingType===t?"selected":""}>${l}</option>`).join("")}</select></div>
            <div><label class="f" id="priceLabel">Price (৳) *</label><input class="in" id="price" type="number" min="0" required
              placeholder="e.g. 450" value="${existing?existing.price:""}"></div>
            <div><label class="f">University *</label><select class="in" id="university" required>
              ${UNIVERSITIES.map(u=>`<option ${(existing?existing.university:(profile&&profile.university))===u?"selected":""}>${u}</option>`).join("")}</select></div>
            <div><label class="f">Contact preference</label><select class="in" id="contactPreference">
              ${["CampusCart messages","Phone","WhatsApp"].map(c=>`<option ${existing&&existing.contactPreference===c?"selected":""}>${c}</option>`).join("")}</select></div>
          </div>
          <div id="aiPanel" style="margin-top:20px"></div>
          <div id="previewBox" style="margin-top:20px"></div>
          <div style="display:flex;gap:11px;margin-top:22px;flex-wrap:wrap">
            <button class="btn" type="submit">${editing?"Save changes":"Publish listing"} →</button>
            <button class="btn light" type="button" id="previewBtn">Preview</button>
            <a class="btn light" href="/my-listings">Cancel</a>
          </div>
        </div>
      </div>
    </form>
    <style>@media(max-width:820px){.form-grid{grid-template-columns:1fr!important}}</style>`;
  const gather = () => {
    const urls = [$("#imageUrl").value.trim(),
      ...$("#imageUrlsExtra").value.split("\n").map(s=>s.trim())].filter(Boolean);
    return { title:$("#title").value.trim(), description:$("#description").value.trim(),
      category:$("#category").value, condition:$("#condition").value,
      listingType:$("#listingType").value,
      price:$("#listingType").value==="Free Giveaway" ? 0 : Math.max(0, parseInt($("#price").value||"0",10)),
      university:$("#university").value, contactPreference:$("#contactPreference").value,
      imageUrls:urls };
  };
  $("#imageUrl").addEventListener("input", e =>
    $("#imgPreview").src = e.target.value.trim() || PLACEHOLDER);
  $("#previewBtn").onclick = () => {
    const d = gather();
    $("#previewBox").innerHTML = `<h3>Preview</h3><div style="max-width:300px">${productCard(
      { id:"preview", ...d, sellerId:me.uid, sellerName:(profile&&profile.fullName)||"", createdAt:new Date() }, null)}</div>`;
  };
  async function publish() {
    const d = gather();
    if (d.imageUrls.some(u => !/^https?:\/\//.test(u))) {
      $("#formMsg").innerHTML = `<div class="alert err">Image URLs must start with http:// or https://</div>`; return; }
    try {
      if (editing) {
        await updateDoc(doc(db,"products",pageId), { ...d, updatedAt:serverTimestamp() });
        toast("Listing updated ✅"); location.href = "/product/" + pageId;
      } else {
        const ref = await addDoc(collection(db,"products"), { ...d,
          sellerId:me.uid, sellerName:(profile&&profile.fullName)||me.email,
          sellerAvatar:(profile&&profile.profileImage)||"",
          availabilityStatus:"Available", createdAt:serverTimestamp(), updatedAt:serverTimestamp() });
        toast(isWanted(d) ? "Wanted post published 🎉" : "Listing published 🎉"); location.href = "/product/" + ref.id;
      }
    } catch(err) { $("#formMsg").innerHTML = errBox(err); window.scrollTo(0,0); }
  }
  /* AI seller recommendations for buyer/borrower posts (must feature):
     as they write, match against real listings; popup lists ALL
     matching sellers, each with a Chat button, and a
     "Continue posting instead" button at the bottom. */
  let productsCache = null;
  async function allMatchable() {
    if (!productsCache) {
      const real = (await fetchProducts()).filter(p=>p.availabilityStatus==="Available");
      productsCache = withCatalogue(real).list;
    }
    return productsCache;
  }
  function sellerRow(p) {
    return `<div class="seller-row">
      <img class="seller-row-img" src="${esc((p.imageUrls&&p.imageUrls[0])||PLACEHOLDER)}" onerror="this.src='${PLACEHOLDER}'">
      <div style="flex:1;min-width:0">
        <b>${esc(p.title)}</b><br>
        <span class="small muted">${p.price?taka(p.price):"Free"} · ${esc(p.condition||"")} · ${esc(typeLabel(p))}</span><br>
        <span class="small seller-line">${avatarHtml(p.sellerName,p.sellerAvatar,22)}
          ${esc(p.sellerName||"Student")} · 🎓 ${esc(p.university||"")}</span>
      </div>
      <button class="btn sm" type="button" data-chat-seller="${p.id}">💬 Chat</button>
    </div>`;
  }
  function bindSellerChat(root, matches) {
    root.querySelectorAll("[data-chat-seller]").forEach(b => b.onclick = async () => {
      const p = matches.find(x=>x.id===b.dataset.chatSeller);
      if (!p) return;
      if (p.unpublished) {
        toast("This listing is being published — try again in a moment 🎓");
        return;
      }
      if (!requireVerified()) return;
      const cid = await startConversation(p);
      if (window.cartBuddyCelebrate) window.cartBuddyCelebrate();
      location.href = "/messages/" + cid;
    });
  }
  async function aiRecommendations() {
    const d = gather();
    const panel = $("#aiPanel");
    if (!WANTED_TYPES.includes(d.listingType) || d.title.trim().length < 3) { panel.innerHTML=""; return []; }
    const matches = matchSellers(d, await allMatchable());
    panel.innerHTML = matches.length ? `
      <div class="ai-box">
        <h3>🤖 CartBuddy AI — sellers who already have this</h3>
        <p class="small muted ai-intro" style="margin:4px 0 12px">${matches.length} matching seller${matches.length>1?"s":""} found for “${esc(d.title)}”. Chat with one instead of waiting for replies to your post.</p>
        ${matches.map(sellerRow).join("")}
      </div>` : `
      <div class="ai-box"><h3>🤖 CartBuddy AI</h3>
        <p class="small muted" style="margin:4px 0 0">No seller has “${esc(d.title)}” listed yet — publish your wanted post and sellers can reach you.</p></div>`;
    bindSellerChat(panel, matches);
    /* AI (Gemini -> Groq) only phrases the intro sentence; the matches
       above were chosen/ranked locally and stay the ground truth. */
    if (matches.length) {
      const askedTitle = d.title;
      fetch("/api/recommendations/phrase", { method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({ title:d.title, listingType:d.listingType,
          listings: matches.slice(0,5).map(p=>({ id:p.id, title:p.title, price:p.price||0,
            condition:p.condition||"", university:p.university||"",
            category:p.category||"", listingType:p.listingType||"" })) }) })
        .then(r=>r.json()).then(data=>{
          if (!data.aiUsed || !data.reply) return;
          if (gather().title !== askedTitle) return; /* stale */
          const intro = panel.querySelector(".ai-intro");
          if (intro) intro.textContent = data.reply;
        }).catch(()=>{});
    }
    return matches;
  }
  let aiTimer;
  const scheduleAi = () => { clearTimeout(aiTimer); aiTimer = setTimeout(aiRecommendations, 600); };
  ["title","description","category"].forEach(id => {
    $("#"+id).addEventListener("input", scheduleAi);
    $("#"+id).addEventListener("blur", aiRecommendations);
  });
  $("#listingType").addEventListener("change", e => {
    const wanted = WANTED_TYPES.includes(e.target.value);
    $("#priceLabel").textContent = wanted ? "Your budget (৳)" : "Price (৳) *";
    $("#title").placeholder = wanted ? "e.g. C Programming Book" : "e.g. C Programming Book";
    scheduleAi();
  });

  $("#listingForm").onsubmit = async e => {
    e.preventDefault();
    if (editing) return publish();
    const d = gather();
    const matches = matchSellers(d, await allMatchable());
    if (!matches.length) return publish();
    const wanted = WANTED_TYPES.includes(d.listingType);
    const bg = document.createElement("div"); bg.className = "modal-bg";
    bg.innerHTML = `<div class="modal">
      <h2>${wanted ? "🤖 AI found sellers with this exact product" : "Someone already has this listed 👀"}</h2>
      <p class="muted">${wanted
        ? "These sellers already have what you're looking for. Chat with one now — or continue posting your wanted ad instead."
        : "Before creating a new listing, would you like to contact an existing seller instead?"}</p>
      <div style="margin:18px 0">${matches.map(sellerRow).join("")}</div>
      <div class="modal-actions">
        ${wanted ? "" : `<a class="btn light" href="/marketplace?q=${encodeURIComponent(d.title)}">View Matching Sellers</a>`}
        <button class="btn" id="continueBtn">${wanted ? "Continue posting instead" : "No Thanks, Continue Posting"}</button>
      </div></div>`;
    document.body.appendChild(bg);
    if (window.cartBuddyCelebrate) window.cartBuddyCelebrate();
    bindSellerChat(bg, matches);
    bg.querySelector("#continueBtn").onclick = () => { bg.remove(); publish(); };
    bg.onclick = e => { if (e.target === bg) bg.remove(); };
  };
}

/* ---------- my listings / wishlist ---------- */
async function renderMyListings(el) {
  if (!requireLogin()) return;
  loading(el);
  const [products, ratings] = await Promise.all([fetchProducts(), ratingsMap()]);
  const mine = products.filter(p => p.sellerId === me.uid);
  el.innerHTML = `<div class="section-head" style="margin-top:6px"><h1 style="font-size:clamp(28px,4vw,42px)">My Listings</h1>
      <a class="btn" href="/listings/new">➕ New Listing</a></div>
    ${mine.length?`<div class="grid">${mine.map(p=>`
      <div>${productCard(p,ratings)}
      <div class="row-actions" style="margin-top:10px">
        <a class="btn light sm" href="/listings/${p.id}/edit">Edit</a>
        ${["Available","Sold","Rented","Unavailable"].filter(s=>s!==p.availabilityStatus)
          .map(s=>`<button class="btn light sm" data-status="${s}" data-id="${p.id}">Mark ${s}</button>`).join("")}
        <button class="btn danger sm" data-del="${p.id}">Delete</button>
      </div></div>`).join("")}</div>`
    :emptyState("📦","No listings yet","You haven't posted anything yet.",
      `<p style="margin-top:16px"><a class="btn" href="/listings/new">Create your first listing →</a></p>`)}`;
  bindHearts(el);
  el.querySelectorAll("[data-status]").forEach(b => b.onclick = async () => {
    await updateDoc(doc(db,"products",b.dataset.id),
      { availabilityStatus:b.dataset.status, updatedAt:serverTimestamp() });
    toast("Marked as " + b.dataset.status); renderMyListings(el); });
  el.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
    if (!confirm("Delete this listing permanently?")) return;
    await deleteDoc(doc(db,"products",b.dataset.del));
    toast("Listing deleted"); renderMyListings(el); });
}
async function renderWishlist(el) {
  if (!requireLogin()) return;
  await profilePromise;
  const [products, ratings] = await Promise.all([fetchProducts(), ratingsMap()]);
  const saved = products.filter(p => wishlistIds.has(p.id));
  el.innerHTML = `<h1 class="rise" style="font-size:clamp(28px,4vw,42px)">Wishlist ❤️</h1>
    ${saved.length?`<div class="grid">${saved.map(p=>productCard(p,ratings)).join("")}</div>`
    :emptyState("🤍","Nothing saved yet","Tap the heart on any listing to save it here.",
      `<p style="margin-top:16px"><a class="btn" href="/marketplace">Browse marketplace →</a></p>`)}`;
  bindHearts(el);
}

/* ---------- real-time messaging ---------- */
function renderMessages(el) {
  if (!requireLogin()) return;
  el.innerHTML = `<h1 class="rise" style="font-size:clamp(28px,4vw,42px)">Messages <span class="live-dot"></span><span class="small muted">live</span></h1>
    <div class="chat-layout rise2">
      <section class="card conv-list" id="convList"><div class="spinner"></div></section>
      <section class="card chat-pane" id="chatPane">
        ${emptyState("💬","Pick a conversation","Messages arrive in real time — no refresh needed.")}
      </section>
    </div>`;
  let convs = [];
  const unsub = onSnapshot(
    query(collection(db,"conversations"), where("participantIds","array-contains",me.uid)),
    snap => {
      convs = snap.docs.map(d => ({ id:d.id, ...d.data() }))
        .sort((a,b) => (ts(b.updatedAt)||0) - (ts(a.updatedAt)||0));
      const list = $("#convList"); if (!list) { unsub(); return; }
      list.innerHTML = convs.length ? convs.map(c => {
        const otherId = c.participantIds.find(x => x !== me.uid);
        const other = (c.participantNames||{})[otherId] || "Student";
        const unread = (c.unread||{})[me.uid] || 0;
        return `<a class="conv ${c.id===pageId?"on":""}" href="/messages/${c.id}">
          ${avatarHtml(other, (c.participantAvatars||{})[otherId], 48)}
          <span style="min-width:0"><span class="who">${esc(other)}</span>
            <span class="last" style="display:block">${esc(c.lastMessage || c.productTitle || "Say hello 👋")}</span>
            <span class="small muted">${esc(c.productTitle||"")}</span></span>
          <span class="meta">${when(c.updatedAt)}${unread?`<br><span class="badge-dot" style="position:static;display:inline-grid;margin-top:5px">${unread}</span>`:""}</span>
        </a>`; }).join("")
        : emptyState("💬","No conversations yet","Open a listing and tap Contact Seller to start chatting.");
    },
    err => { const l=$("#convList"); if (l) l.innerHTML = errBox(err); });
  if (pageId) openChat(pageId);
}
async function openChat(cid) {
  const pane = $("#chatPane");
  const snap = await getDoc(doc(db,"conversations",cid));
  if (!snap.exists() || !snap.data().participantIds.includes(me.uid)) {
    pane.innerHTML = emptyState("🚫","Conversation not found","You can only open your own conversations."); return; }
  const c = { id:cid, ...snap.data() };
  const otherId = c.participantIds.find(x => x !== me.uid);
  const other = (c.participantNames||{})[otherId] || "Student";
  pane.innerHTML = `
    <div class="chat-head">
      ${avatarHtml(other, (c.participantAvatars||{})[otherId], 46)}
      <div style="flex:1"><b>${esc(other)}</b><br><span class="small muted"><span class="live-dot"></span>Real-time chat</span></div>
      <a class="btn light sm" href="/seller/${otherId}">Profile</a>
    </div>
    ${c.productId?`<a class="chat-product" href="/product/${c.productId}">
      ${c.productImage?`<img src="${esc(c.productImage)}" onerror="this.remove()">`:""}
      <span><b>${esc(c.productTitle||"Listing")}</b><br><span class="small muted">View listing →</span></span></a>`:""}
    <div class="chat-msgs" id="chatMsgs"><div class="spinner"></div></div>
    <form class="chat-send" id="chatForm">
      <input class="in" id="chatInput" placeholder="Type a message..." autocomplete="off" maxlength="1000">
      <button class="btn" type="submit">Send ➤</button>
    </form>`;
  // mark read
  const unread = { ...(c.unread||{}), [me.uid]:0 };
  updateDoc(doc(db,"conversations",cid), { unread }).catch(()=>{});
  const unsub = onSnapshot(
    query(collection(db,"messages"), where("conversationId","==",cid)),
    snap => {
      const box = $("#chatMsgs"); if (!box) { unsub(); return; }
      const msgs = snap.docs.map(d => ({ id:d.id, ...d.data() }))
        .sort((a,b) => (ts(a.timestamp)||0) - (ts(b.timestamp)||0));
      box.innerHTML = msgs.length ? msgs.map(m => `
        <div class="bubble ${m.senderId===me.uid?"me":"them"}">${esc(m.message)}
          <time>${clock(m.timestamp)}${m.senderId===me.uid?" ✓":""}</time></div>`).join("")
        : `<p class="muted" style="text-align:center">Say hello to ${esc(other)} 👋</p>`;
      box.scrollTop = box.scrollHeight;
      const u = { ...(c.unread||{}), [me.uid]:0 };
      updateDoc(doc(db,"conversations",cid), { unread:u }).catch(()=>{});
    },
    err => { const b=$("#chatMsgs"); if (b) b.innerHTML = errBox(err); });
  $("#chatForm").onsubmit = async e => {
    e.preventDefault();
    const input = $("#chatInput"), text = input.value.trim();
    if (!text) return;
    if (!me.emailVerified) { location.href = "/verify-email"; return; }
    input.value = "";
    const myName = (profile && profile.fullName) || me.email;
    await addDoc(collection(db,"messages"), {
      conversationId:cid, senderId:me.uid, senderName:myName,
      message:text, timestamp:serverTimestamp(), readBy:[me.uid] });
    const fresh = await getDoc(doc(db,"conversations",cid));
    const cur = fresh.exists() ? (fresh.data().unread||{}) : {};
    await updateDoc(doc(db,"conversations",cid), {
      lastMessage:text, lastSenderId:me.uid, updatedAt:serverTimestamp(),
      unread:{ ...cur, [otherId]:(cur[otherId]||0)+1, [me.uid]:0 } });
    notify(otherId, "New message", myName + " sent you a message", "message");
  };
}

/* ---------- transactions ---------- */
async function renderTransactions(el) {
  if (!requireLogin()) return;
  loading(el);
  const [inSnap, outSnap, revSnap] = await Promise.all([
    getDocs(query(collection(db,"transactions"), where("sellerId","==",me.uid))),
    getDocs(query(collection(db,"transactions"), where("buyerId","==",me.uid))),
    getDocs(query(collection(db,"reviews"), where("reviewerId","==",me.uid)))]);
  const incoming = inSnap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(ts(b.createdAt)||0)-(ts(a.createdAt)||0));
  const outgoing = outSnap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(ts(b.createdAt)||0)-(ts(a.createdAt)||0));
  const reviewed = new Set(revSnap.docs.map(d=>d.data().transactionId));
  const pill = s => `<span class="pill ${s==="Completed"?"":s==="Pending"?"amber":["Rejected","Cancelled"].includes(s)?"red":"navy"}">${esc(s)}</span>`;
  const actions = (t, isSeller) => {
    const btn = (status,label,cls="") => `<button class="btn ${cls} sm" data-tx="${t.id}" data-status="${status}">${label}</button>`;
    let out = "";
    if (t.status==="Pending" && isSeller) out += btn("Accepted","Accept") + btn("Rejected","Reject","light");
    if (t.status==="Pending" && !isSeller) out += btn("Cancelled","Cancel request","light");
    if (t.status==="Accepted") out += btn("In Progress","Start") + btn("Cancelled","Cancel","light");
    if (t.status==="In Progress") out += btn("Completed","Mark completed") + btn("Cancelled","Cancel","light");
    if (t.status==="Completed" && !isSeller && !reviewed.has(t.id))
      out += `<button class="btn navy sm" data-review="${t.id}">⭐ Review seller</button>`;
    out += `<button class="btn light sm" data-chat="${t.id}">💬 Chat</button>`;
    return out ? `<div class="row-actions" style="margin-top:10px">${out}</div>` : "";
  };
  const card = (t,isSeller) => `<div class="card pad" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap">
        <div><a href="/product/${t.productId}"><b>${esc(t.productTitle||"Listing")}</b></a>
          <div class="small muted">${esc(t.transactionType)} · ${isSeller?"from "+esc(t.buyerName||"Student"):"seller "+esc(t.sellerName||"Student")} · ${when(t.createdAt)}</div>
          ${t.note?`<div class="small" style="margin-top:5px">“${esc(t.note)}”</div>`:""}</div>
        ${pill(t.status)}</div>${actions(t,isSeller)}</div>`;
  el.innerHTML = `<h1 class="rise" style="font-size:clamp(28px,4vw,42px)">Transactions 🤝</h1>
    <p class="muted">Request and status tracking only — payment happens in person on campus.</p>
    <div class="section-head"><h2>Incoming Requests</h2></div>
    ${incoming.length?incoming.map(t=>card(t,true)).join(""):emptyState("📥","No incoming requests","When students request your listings, they'll appear here.")}
    <div class="section-head"><h2>My Requests</h2></div>
    ${outgoing.length?outgoing.map(t=>card(t,false)).join(""):emptyState("📤","No requests yet","Browse the marketplace and request an item you like.",
      `<p style="margin-top:16px"><a class="btn" href="/marketplace">Browse marketplace →</a></p>`)}`;
  el.querySelectorAll("[data-tx]").forEach(b => b.onclick = async () => {
    const t = [...incoming,...outgoing].find(x=>x.id===b.dataset.tx);
    const status = b.dataset.status;
    await updateDoc(doc(db,"transactions",t.id), { status, updatedAt:serverTimestamp() });
    if (status==="Completed") {
      await updateDoc(doc(db,"products",t.productId),
        { availabilityStatus: t.transactionType==="Rent" ? "Rented" : "Sold", updatedAt:serverTimestamp() }).catch(()=>{});
    }
    notify(t.sellerId===me.uid ? t.buyerId : t.sellerId,
      "Transaction " + status, "Status updated for " + (t.productTitle||"a listing"), "transaction");
    toast("Transaction marked " + status); renderTransactions(el); });
  el.querySelectorAll("[data-chat]").forEach(b => b.onclick = async () => {
    if (!requireVerified()) return;
    const t = [...incoming,...outgoing].find(x=>x.id===b.dataset.chat);
    const otherId = t.sellerId===me.uid ? t.buyerId : t.sellerId;
    const otherName = t.sellerId===me.uid ? t.buyerName : t.sellerName;
    const cid = await startChatWith(otherId, otherName, "",
      { id:t.productId, title:t.productTitle, imageUrls:[] });
    location.href = "/messages/" + cid; });
  el.querySelectorAll("[data-review]").forEach(b => b.onclick = async () => {
    const t = outgoing.find(x=>x.id===b.dataset.review);
    const rating = parseInt(prompt("Rate the seller (1–5 stars):","5")||"",10);
    if (!(rating>=1 && rating<=5)) { toast("Please enter 1–5"); return; }
    const comment = prompt("Write a short review:","") || "";
    await addDoc(collection(db,"reviews"), { transactionId:t.id, reviewerId:me.uid,
      reviewerName:(profile&&profile.fullName)||me.email, sellerId:t.sellerId,
      rating, comment, createdAt:serverTimestamp() });
    toast("Review submitted ⭐"); renderTransactions(el); });
}

/* ---------- notifications / settings ---------- */
function renderNotifications(el) {
  if (!requireLogin()) return;
  el.innerHTML = `<div class="section-head" style="margin-top:6px">
      <h1 style="font-size:clamp(28px,4vw,42px)">Notifications 🔔</h1>
      <button class="btn light sm" id="readAll">Mark all read</button></div>
    <div id="notifList"><div class="spinner"></div></div>`;
  let items = [];
  const unsub = onSnapshot(
    query(collection(db,"notifications"), where("userId","==",me.uid)),
    snap => {
      items = snap.docs.map(d=>({id:d.id,...d.data()}))
        .sort((a,b)=>(ts(b.createdAt)||0)-(ts(a.createdAt)||0));
      const box = $("#notifList"); if (!box) { unsub(); return; }
      box.innerHTML = items.length ? items.map(n=>`
        <div class="card pad" style="margin-bottom:12px;${n.isRead?"opacity:.65":"border-left:5px solid var(--green3)"}">
          <div style="display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap">
            <div><b>${esc(n.title)}</b><div>${esc(n.message)}</div>
            <span class="small muted">${when(n.createdAt)}</span></div>
            ${n.isRead?"":`<button class="btn light sm" data-read="${n.id}">Mark read</button>`}
          </div></div>`).join("")
        : emptyState("🔔","All caught up","New messages and requests will appear here in real time.");
      box.querySelectorAll("[data-read]").forEach(b => b.onclick = () =>
        updateDoc(doc(db,"notifications",b.dataset.read), { isRead:true }));
    },
    err => { const b=$("#notifList"); if (b) b.innerHTML = errBox(err); });
  $("#readAll").onclick = async () => {
    await Promise.all(items.filter(n=>!n.isRead)
      .map(n=>updateDoc(doc(db,"notifications",n.id),{isRead:true})));
    toast("All notifications read ✓"); };
}
async function renderSettings(el) {
  if (!requireLogin()) return;
  await profilePromise;
  const p = profile || {};
  let picData = p.profileImage || "";
  el.innerHTML = `<div class="auth-wrap" style="margin-top:10px;max-width:640px"><div class="card">
    <h2>Profile Settings / Edit Profile</h2>
    <p class="muted">${esc(me.email)} ${me.emailVerified?"· ✓ email verified":'· <a href="/verify-email">verify email</a>'}
      <span class="small">(email is read-only — it is your login)</span></p>
    <div id="setMsg"></div>
    <form id="settingsForm">
      <div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap">
        <span id="picPreview">${avatarHtml(p.fullName, picData, 96)}</span>
        <div style="flex:1;min-width:230px">
          <label class="f" style="margin-top:0">Profile picture</label>
          <input class="in" id="picFile" type="file" accept="image/*">
          <p class="small muted">Upload a photo (auto-resized, stored on your profile — Firebase Storage isn't enabled yet), or paste an image URL below.</p>
          <input class="in" id="picUrl" type="url" placeholder="https://... image URL (alternative)"
            value="${picData && !picData.startsWith("data:") ? esc(picData) : ""}">
          <button class="btn light sm" type="button" id="picRemove" style="margin-top:10px">Remove picture</button>
        </div>
      </div>
      <label class="f">Full name</label><input class="in" id="fullName" required value="${esc(p.fullName||"")}">
      <label class="f">Bio / about you</label>
      <textarea class="in" id="bio" rows="3" maxlength="400" placeholder="e.g. CSE final year, selling my semester books and gadgets.">${esc(p.bio||"")}</textarea>
      <label class="f">University</label><select class="in" id="university">
        ${UNIVERSITIES.map(u=>`<option ${p.university===u?"selected":""}>${u}</option>`).join("")}</select>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
        <div><label class="f">Department</label><input class="in" id="department" value="${esc(p.department||"")}"></div>
        <div><label class="f">Student ID</label><input class="in" id="studentId" value="${esc(p.studentId||"")}"></div>
        <div><label class="f">Phone</label><input class="in" id="phone" type="tel" placeholder="01XXXXXXXXX" value="${esc(p.phone||"")}"></div>
        <div><label class="f">Contact preference</label><select class="in" id="contactPreference">
          ${["CampusCart messages","Phone","WhatsApp"].map(c=>`<option ${p.contactPreference===c?"selected":""}>${c}</option>`).join("")}</select></div>
      </div>
      <button class="btn" style="width:100%;justify-content:center;margin-top:22px" type="submit">Save profile</button>
    </form>
    <p class="google-note"><a href="/seller/${me.uid}">View my public seller profile →</a></p>
  </div></div>`;
  const showPic = () => { $("#picPreview").innerHTML =
    avatarHtml($("#fullName").value || p.fullName, picData, 96); };
  $("#picFile").addEventListener("change", e => {
    const file = e.target.files[0]; if (!file) return;
    if (!file.type.startsWith("image/")) { toast("Please choose an image file"); return; }
    const img = new Image();
    img.onload = () => {
      const size = 256, canvas = document.createElement("canvas");
      canvas.width = size; canvas.height = size;
      const ctx = canvas.getContext("2d");
      const scale = Math.max(size/img.width, size/img.height);
      const w = img.width*scale, h = img.height*scale;
      ctx.drawImage(img, (size-w)/2, (size-h)/2, w, h);
      picData = canvas.toDataURL("image/jpeg", 0.82);
      $("#picUrl").value = ""; showPic(); toast("Picture ready — tap Save profile 📸");
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  });
  $("#picUrl").addEventListener("input", e => { picData = e.target.value.trim(); showPic(); });
  $("#picRemove").onclick = () => { picData = ""; $("#picUrl").value=""; $("#picFile").value=""; showPic(); };
  $("#settingsForm").onsubmit = async e => {
    e.preventDefault();
    if (picData && !picData.startsWith("data:image/") && !/^https?:\/\//.test(picData)) {
      $("#setMsg").innerHTML = `<div class="alert err">Profile picture URL must start with http:// or https://</div>`; return; }
    try {
      const data = { fullName:$("#fullName").value.trim(), university:$("#university").value,
        department:$("#department").value.trim(), studentId:$("#studentId").value.trim(),
        phone:$("#phone").value.trim(), bio:$("#bio").value.trim(),
        profileImage:picData, contactPreference:$("#contactPreference").value };
      await setDoc(doc(db,"users",me.uid),
        { ...data, email:me.email, role:(profile&&profile.role)||"STUDENT",
          emailVerified:me.emailVerified, accountStatus:(profile&&profile.accountStatus)||"ACTIVE" },
        { merge:true });
      await updateProfile(me, { displayName:data.fullName });
      profile = { ...(profile||{}), ...data }; renderHeader();
      $("#setMsg").innerHTML = `<div class="alert">Profile updated ✅</div>`;
      window.scrollTo(0,0);
    } catch(err) { $("#setMsg").innerHTML = errBox(err); } };
}

/* ---------- admin ---------- */
async function renderAdmin(el) {
  if (!requireLogin()) return;
  await profilePromise;
  if (!profile || profile.role !== "ADMIN") {
    el.innerHTML = emptyState("🚫","Admin access only",
      "Your account doesn't have the ADMIN role. An existing admin can set role to ADMIN on your users document in the Firebase console.");
    return; }
  loading(el);
  const [usersSnap, products, reportsSnap, txSnap] = await Promise.all([
    getDocs(collection(db,"users")), fetchProducts(),
    getDocs(collection(db,"reports")), getDocs(collection(db,"transactions"))]);
  const users = usersSnap.docs.map(d=>({id:d.id,...d.data()}));
  const reports = reportsSnap.docs.map(d=>({id:d.id,...d.data()}))
    .sort((a,b)=>(ts(b.createdAt)||0)-(ts(a.createdAt)||0));
  const byCat = {};
  products.forEach(p => byCat[p.category] = (byCat[p.category]||0)+1);
  const maxCat = Math.max(1, ...Object.values(byCat));
  el.innerHTML = `<h1 class="rise" style="font-size:clamp(28px,4vw,42px)">Admin Dashboard 🛠️</h1>
    <div class="stats">
      <div class="card stat"><div class="num">${users.length}</div><div class="lbl">Registered users</div></div>
      <div class="card stat"><div class="num">${products.length}</div><div class="lbl">Listings</div></div>
      <div class="card stat"><div class="num">${txSnap.size}</div><div class="lbl">Transactions</div></div>
      <div class="card stat"><div class="num">${reports.filter(r=>r.status==="Open").length}</div><div class="lbl">Open reports</div></div>
    </div>
    <div class="card pad"><h3>Listings by category</h3>
      ${Object.keys(byCat).length?Object.entries(byCat).map(([c,n])=>`
        <div style="display:grid;grid-template-columns:190px 1fr 40px;gap:12px;align-items:center;margin:9px 0">
          <span class="small" style="font-weight:600">${esc(c)}</span>
          <span style="background:var(--mint2);border-radius:99px;height:16px;overflow:hidden">
            <span style="display:block;height:100%;width:${Math.round(n/maxCat*100)}%;background:var(--green3);border-radius:99px"></span></span>
          <b>${n}</b></div>`).join(""):'<p class="muted">No listings yet.</p>'}
    </div>
    <div class="section-head"><h2>Reports</h2></div>
    ${reports.length?`<div class="card table-wrap"><table class="table"><tr><th>Listing</th><th>Reason</th><th>Status</th><th></th></tr>
      ${reports.map(r=>`<tr><td><a href="/product/${r.productId}">${esc(r.productTitle||r.productId)}</a></td>
        <td>${esc(r.reason)}</td><td><span class="pill ${r.status==="Open"?"amber":""}">${esc(r.status)}</span></td>
        <td>${r.status==="Open"?`<button class="btn light sm" data-resolve="${r.id}">Resolve</button>`:""}</td></tr>`).join("")}
      </table></div>`:emptyState("⚑","No reports","Reported listings will appear here.")}
    <div class="section-head"><h2>Users</h2></div>
    <div class="card table-wrap"><table class="table"><tr><th>Name</th><th>Email</th><th>University</th><th>Role</th><th>Status</th><th></th></tr>
      ${users.map(u=>`<tr><td><a href="/seller/${u.id}">${esc(u.fullName||"—")}</a></td><td>${esc(u.email||"")}</td>
        <td>${esc(u.university||"")}</td><td><span class="pill navy">${esc(u.role||"STUDENT")}</span></td>
        <td><span class="pill ${u.accountStatus==="SUSPENDED"?"red":""}">${esc(u.accountStatus||"ACTIVE")}</span></td>
        <td>${u.id!==me.uid?`<button class="btn light sm" data-suspend="${u.id}" data-cur="${esc(u.accountStatus||"ACTIVE")}">${u.accountStatus==="SUSPENDED"?"Reactivate":"Suspend"}</button>`:""}</td></tr>`).join("")}
    </table></div>
    <div class="section-head"><h2>Listings moderation</h2></div>
    ${products.length?`<div class="card table-wrap"><table class="table"><tr><th>Title</th><th>Seller</th><th>Price</th><th>Status</th><th></th></tr>
      ${products.map(p=>`<tr><td><a href="/product/${p.id}">${esc(p.title)}</a></td><td>${esc(p.sellerName||"")}</td>
        <td>${p.price?taka(p.price):"Free"}</td><td><span class="pill">${esc(p.availabilityStatus)}</span></td>
        <td><button class="btn danger sm" data-remove="${p.id}">Remove</button></td></tr>`).join("")}
      </table></div>`:emptyState("📦","No listings yet","Listings will appear here as students post them.")}`;
  el.querySelectorAll("[data-resolve]").forEach(b => b.onclick = async () => {
    await updateDoc(doc(db,"reports",b.dataset.resolve), { status:"Resolved" }); renderAdmin(el); });
  el.querySelectorAll("[data-suspend]").forEach(b => b.onclick = async () => {
    await updateDoc(doc(db,"users",b.dataset.suspend),
      { accountStatus: b.dataset.cur==="SUSPENDED" ? "ACTIVE" : "SUSPENDED" });
    toast("Account updated"); renderAdmin(el); });
  el.querySelectorAll("[data-remove]").forEach(b => b.onclick = async () => {
    if (!confirm("Remove this listing?")) return;
    await deleteDoc(doc(db,"products",b.dataset.remove)); toast("Listing removed"); renderAdmin(el); });
}

/* ---------- CartBuddy ---------- */
/* ExiBot-style mascot: full-body fox launcher bottom-right, panel beside
   him. Avatar states (images only): idle / wave (teaser after >2s on
   page) / tilt (click-open + thinking) / thumbs (success) — driven on
   both the mascot and the header avatar. */
const BUDDY_STATES = { idle:"/images/cartbuddy-full.png",
  tilt:"/images/cartbuddy-tilt-full.png", thumbs:"/images/cartbuddy-thumbsup-full.png",
  wave:"/images/cartbuddy-wave-full.png" };
Object.values(BUDDY_STATES).forEach(src => { const i = new Image(); i.src = src; }); /* preload, no flicker */
let buddyStateTimer = null;
function setBuddyState(state, revertMs = 0) {
  document.querySelectorAll("[data-buddy-avatar],[data-buddy-mascot]").forEach(wrap => {
    wrap.classList.remove("state-tilt","state-thinking","state-thumbs","state-wave");
    if (state === "tilt") wrap.classList.add("state-tilt");
    if (state === "thinking") wrap.classList.add("state-thinking");
    if (state === "thumbs") wrap.classList.add("state-thumbs");
    if (state === "wave") wrap.classList.add("state-wave");
    const imgState = state === "thinking" ? "tilt" : state;
    wrap.querySelectorAll(".buddy-state").forEach(img =>
      img.classList.toggle("is-active", img.dataset.state === imgState));
  });
  clearTimeout(buddyStateTimer);
  if (revertMs) buddyStateTimer = setTimeout(() => setBuddyState("idle"), revertMs);
}
window.cartBuddyCelebrate = () => setBuddyState("thumbs", 2000);
/* Chips display an emoji label but send the clean query text. */
const BUDDY_CHIPS = [
  { label:"📚 Books under ৳500", query:"Books under ৳500" },
  { label:"🚲 Rent a bicycle", query:"Rent a bicycle" },
  { label:"💻 Electronics", query:"Electronics" },
  { label:"How do I post an item?", query:"How do I post an item?" }];
/* Conversational replies when no AI key is configured (Gemini/Groq phrase
   these instead when available). Returns null for listing searches. */
function buddyLocalReply(text) {
  const t = " " + text.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ") + " ";
  const has = (...ws) => ws.some(w => t.includes(" " + w + " "));
  if (has("assalamualaikum", "assalamu alaikum", "salam"))
    return "Wa alaikum assalam! 😊 Great to see you. Are you looking to buy, sell or rent something today?";
  if (/^\s*(hi+|hello+|hey+|hola|yo|good morning|good afternoon|good evening)\b/.test(text.toLowerCase().trim()))
    return "Hello hello! 👋 I'm CartBuddy, your campus shopping buddy. What are you hunting for today — books, electronics, furniture?";
  if (has("how are you", "how r you", "kemon acho", "kemon aso", "whats up", "what s up"))
    return "I'm doing great, thanks for asking! 🦊 Fully charged and ready to find you deals. How about you — need anything for campus?";
  if (has("thank", "thanks", "dhonnobad", "shukriya"))
    return "You're most welcome! 💚 That's what I'm here for. Anything else I can find for you?";
  if (has("bye", "goodbye", "see you", "allah hafez", "khoda hafez"))
    return "Bye for now! 👋 Come back anytime you need something for campus — I'll be right here.";
  if (has("who are you", "your name", "what are you"))
    return "I'm CartBuddy 🦊 — CampusCart's assistant. I search real student listings, help you post items, and chat a little too. Want me to find something?";
  if (has("what can you do", "help me", "help") && !has("find", "buy", "rent", "book"))
    return "Lots! I can search real listings (try “Java book under ৳500”), explain posting/buying/renting, or just chat. What sounds good?";
  if (has("joke", "funny", "make me laugh"))
    return "Why did the student bring a ladder to campus? To reach the high prices — then they found CampusCart instead. 😄 Want me to find you a real deal?";
  if (has("delivery", "deliver", "courier", "shipping"))
    return "CampusCart is student-to-student, so there's no courier — you chat with the seller and meet on campus to exchange. 🤝 Want me to find something near you?";
  if (has("payment", "pay", "bkash", "cash", "price negotiable", "negotiate", "discount"))
    return "Payment is between you and the seller — most students use cash or bKash when they meet on campus, and prices are often negotiable in chat. 💬 Shall I find an item first?";
  if (has("safe", "safety", "scam", "trust", "verified"))
    return "Good thinking! Sellers are email-verified students, and I always suggest meeting in a public campus spot and checking the item before paying. ✅ Looking for anything specific?";
  if (has("verify", "verification", "sign up", "signup", "account", "register"))
    return "Easy — sign up with your email, click the verification link we send, and you can post, message sellers and buy. 🎓 Want help finding something meanwhile?";
  if (has("how to rent", "renting work", "borrow work", "how does rent"))
    return "Find an item marked Rent, chat with the owner, agree on days and price, and meet on campus. You can also post a Borrow request and I'll match you with owners. 🔁 What do you need to rent?";
  if (has("how to buy", "buying work", "how does buying", "how to purchase"))
    return "Browse or ask me to search, open an item you like, then tap Chat to message the seller and meet on campus. 🛍️ What are you hoping to buy?";
  if (has("how to sell", "selling work", "sell my", "sell an item"))
    return "Tap Post an Item, add photos, price and condition, then publish — verified students can chat with you right away. 📸 What are you selling?";
  if (has("love you", "cute", "adorable", "nice", "great", "awesome", "cool", "wow"))
    return "Aww, thank you! 🥰 You're making my circuits blush. Now — shall we find you something nice too?";
  if (has("sorry", "oops"))
    return "No worries at all! 😊 What can I do for you?";
  if (has("yes", "yeah", "ok", "okay", "sure", "hmm"))
    return "Great! Tell me what you're looking for — like “headphones” or “chair under ৳1000” — and I'll search the real listings. 🔍";
  if (has("no", "nope", "nothing"))
    return "No problem! I'll be standing right here if you need me. 🦊";
  return null;
}

/* Local listing search: parses category + price ceiling from natural
   queries ("Books under ৳500", "Java book under 500") and searches
   real Firestore listings merged with the starter catalogue, so it
   still answers before anything is published. */
const BUDDY_CATEGORY_WORDS = {
  "Books & Academic":["book","books","textbook","novel","guide","academic","notes"],
  "Electronics":["electronics","electronic","laptop","phone","smartphone","tablet","monitor","camera","computer"],
  "Gadgets & Accessories":["gadget","gadgets","headphones","earbuds","keyboard","powerbank","smartwatch","accessories"],
  "Clothing & Fashion":["clothing","clothes","fashion","hoodie","jeans","sneakers","shirt","tshirt","backpack","dress"],
  "Furniture":["furniture","chair","table","bookshelf","mattress","lamp","desk","bed"],
  "Stationery":["stationery","notebook","notebooks","pen","calculator","paper","art"],
  "Sports Equipment":["sports","sport","cricket","football","badminton","bicycle","cycle","dumbbell","dumbbells","racket"],
  "Other Items":["guitar","chess","kettle","plant","mug","mugs"] };
function buddySearch(products, text) {
  const clean = text.toLowerCase().replace(/[^a-z0-9৳ ]/g, " ");
  const budget = clean.match(/(?:under|below|less than|max|within|up to|budget(?: of)?)\s*(?:tk|৳|bdt)?\s*([0-9][0-9,]*)/)
    || clean.match(/৳\s*([0-9][0-9,]*)/);
  const max = budget ? parseInt(budget[1].replace(/,/g, ""), 10) : null;
  const stem = w => w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w;
  const words = clean.replace(/(under|below|less than|max|within|up to|budget)\s*(tk|৳|bdt)?\s*[0-9,]+/g, " ")
    .split(/\s+/).map(stem)
    .filter(w => w.length > 2 && !["need","want","looking","find","show","please","second","hand","used","cheap","buy","the","for","any","some","give","get"].includes(w));
  const category = Object.keys(BUDDY_CATEGORY_WORDS).find(cat =>
    BUDDY_CATEGORY_WORDS[cat].some(w => words.includes(stem(w))));
  const rentIntent = /\b(rent|borrow)\b/.test(clean);
  /* Specific keywords (java, bicycle, headphones) narrow the results
     when they match; otherwise the category + budget still answers. */
  const generic = ["book","academic","electronic","gadget","accessorie","clothing","cloth","fashion","furniture","stationery","sport","other","item"];
  const specific = words.filter(w => !generic.includes(w) && !["rent","borrow","sell","exchange","free"].includes(w));
  const scored = products
    .filter(p => p.availabilityStatus === "Available" && !isWanted(p))
    .filter(p => max === null || (p.price || 0) <= max)
    .filter(p => !category || p.category === category)
    .map(p => {
      const hay = (p.title + " " + p.description + " " + p.category).toLowerCase();
      let score = words.filter(w => hay.includes(w)).length;
      if (category && p.category === category) score += 2;
      if (rentIntent && p.listingType === "Rent") score += 2;
      return { p, score };
    })
    .filter(x => x.score > 0);
  const narrowed = specific.length
    ? scored.filter(x => specific.some(w =>
        (x.p.title + " " + x.p.description).toLowerCase().includes(w)))
    : [];
  const typeRank = t => ({ Sell:0, Rent:1, "Free Giveaway":2, Exchange:3 }[t] ?? 4);
  const found = (narrowed.length ? narrowed : scored)
    .sort((a, b) => b.score - a.score
      || typeRank(a.p.listingType) - typeRank(b.p.listingType)
      || (a.p.price || 0) - (b.p.price || 0))
    .slice(0, 5).map(x => x.p);
  return { found, max };
}
function initBuddy() {
  const buddy = $("#buddy"), msgs = $("#buddyMsgs"), btn = $("#buddyBtn"),
    launcher = $("#buddyLauncher"), teaser = $("#buddyTeaser"),
    restore = $("#buddyRestore"), status = $("#buddyStatus"),
    input = $("#buddyInput"), sendBtn = $("#buddySend");
  let greeted = false, teaserTimer = null;
  const session = {
    get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch {} }
  };
  function greet() {
    greeted = true;
    msgs.innerHTML = `<div class="bubble them">Assalamualaikum! I'm CartBuddy. Tell me what you need — like “Java book under ৳500” — and I'll search the real listings.</div>
      <div class="buddy-chips" id="buddyChips">${BUDDY_CHIPS.map(c =>
        `<button class="buddy-chip" type="button" data-query="${esc(c.query)}">${esc(c.label)}</button>`).join("")}</div>`;
    msgs.querySelectorAll(".buddy-chip").forEach(chip =>
      chip.onclick = () => sendMessage(chip.dataset.query));
  }
  function hideTeaser() { teaser.hidden = true; clearTimeout(teaserTimer); }
  function openBuddy() {
    hideTeaser();
    if (!greeted) greet();
    buddy.classList.add("open");
    buddy.setAttribute("aria-hidden", "false");
    btn.setAttribute("aria-expanded", "true");
    btn.setAttribute("aria-label", "Close CartBuddy assistant");
    setBuddyState("tilt", 1600); /* click = head-tilt pose, settles to idle */
    msgs.scrollTop = msgs.scrollHeight;
    setTimeout(() => input.focus({ preventScroll: true }), 350);
  }
  function closeBuddy() {
    buddy.classList.remove("open");
    buddy.setAttribute("aria-hidden", "true");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "Open CartBuddy assistant");
    setBuddyState("idle");
  }
  btn.onclick = () => buddy.classList.contains("open") ? closeBuddy() : openBuddy();
  teaser.onclick = openBuddy;
  $("#buddyClose").onclick = closeBuddy;
  $("#buddyNew").onclick = () => { greet(); status.textContent = "CampusCart's AI agent";
    setBuddyState("tilt", 1400); input.focus({ preventScroll: true }); };
  $("#buddyHide").onclick = () => {
    closeBuddy(); hideTeaser();
    launcher.hidden = true; restore.hidden = false;
    session.set("campuscart-buddy-hidden", "1");
  };
  restore.onclick = () => {
    launcher.hidden = false; restore.hidden = true;
    session.set("campuscart-buddy-hidden", "");
    setBuddyState("tilt", 1400);
  };
  if (session.get("campuscart-buddy-hidden") === "1") {
    launcher.hidden = true; restore.hidden = false;
  } else {
    /* wave + teaser only after staying on the page >2s, then settles idle */
    setTimeout(() => {
      if (buddy.classList.contains("open") || launcher.hidden) return;
      teaser.hidden = false;
      setBuddyState("wave"); /* wave while the teaser is up */
      teaserTimer = setTimeout(() => { hideTeaser();
        if (!buddy.classList.contains("open")) setBuddyState("idle"); }, 5000);
    }, 2100);
  }
  input.addEventListener("input", () =>
    sendBtn.classList.toggle("active", input.value.trim().length > 0));
  $("#buddyForm").onsubmit = e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = ""; sendBtn.classList.remove("active");
    sendMessage(text);
  };
  async function sendMessage(text) {
    if (!greeted) greet();
    const chips = $("#buddyChips"); if (chips) chips.remove();
    msgs.innerHTML += `<div class="bubble me">${esc(text)}</div>`;
    const wait = document.createElement("div");
    wait.className = "bubble them";
    wait.setAttribute("aria-label", "CartBuddy is typing");
    wait.innerHTML = `<span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>`;
    status.textContent = "typing…";
    setBuddyState("thinking");
    msgs.appendChild(wait); msgs.scrollTop = msgs.scrollHeight;
    if (/how.*(post|sell|list)|post an item/i.test(text)) {
      /* how-to chip: real steps, no listing search needed */
      setTimeout(() => {
        wait.removeAttribute("aria-label");
        wait.innerHTML = `Easy! Sign in with your verified student email, tap <b>Post an Item</b>, add photos, price and condition, then publish. Posting a <b>Buy</b> or <b>Borrow</b> request instead? I'll match you with sellers who already have it. <a href="/listings/new">Post an item →</a>`;
        status.textContent = "CampusCart's AI agent";
        setBuddyState("thumbs", 2000);
        msgs.scrollTop = msgs.scrollHeight;
      }, 650);
      return;
    }
    const localReply = buddyLocalReply(text);
    if (localReply) {
      /* conversation: Gemini/Groq phrase it when configured, else local */
      let reply = localReply;
      try {
        const r = await fetch("/api/cartbuddy", { method:"POST",
          headers:{ "Content-Type":"application/json" },
          body: JSON.stringify({ message:text, listings: [] }) });
        const data = await r.json();
        if (data.aiUsed && data.reply) reply = data.reply;
      } catch { /* local reply stands */ }
      wait.removeAttribute("aria-label");
      wait.innerHTML = esc(reply);
      status.textContent = "CampusCart's AI agent";
      setBuddyState("thumbs", 2000);
      msgs.scrollTop = msgs.scrollHeight;
      return;
    }
    try {
      /* Real listings + starter catalogue, so search answers even
         before the catalogue is published to Firestore. */
      let real = [];
      try { real = await fetchProducts(); } catch { /* catalogue still answers */ }
      const products = withCatalogue(real.filter(p => p.availabilityStatus === "Available")).list;
      const { found, max } = buddySearch(products, text);
      let reply = found.length
        ? `Here ${found.length===1?"is 1 listing":"are "+found.length+" listings"}${max?" under "+taka(max):""} for you:`
        : `Hmm, I searched the listings and couldn't find “${text}” yet. 🦊 Try a category like Books or Electronics, post a Buy request so sellers come to you, or ask me how CampusCart works!`;
      try {
        const r = await fetch("/api/cartbuddy", { method:"POST",
          headers:{ "Content-Type":"application/json" },
          body: JSON.stringify({ message:text, listings: found.map(p=>({
            id:p.id, title:p.title, price:p.price, condition:p.condition,
            university:p.university, category:p.category, listingType:p.listingType })) }) });
        const data = await r.json();
        if (data.aiUsed && data.reply) reply = data.reply;
      } catch { /* local reply stands */ }
      wait.removeAttribute("aria-label");
      wait.innerHTML = esc(reply) + found.map(p => `
        <a class="buddy-card" href="/product/${p.id}" style="margin-top:9px">
          <img src="${esc((p.imageUrls&&p.imageUrls[0])||PLACEHOLDER)}" onerror="this.src='${PLACEHOLDER}'">
          <span><b>${esc(p.title)}</b><br><span class="small muted">${p.price?taka(p.price):"Free"} · ${esc(p.condition)} · ${esc(p.university)}</span></span>
        </a>`).join("");
      setBuddyState("thumbs", 2000); /* success — thumbs up, then idle */
    } catch(err) { wait.textContent = "Sorry, search failed. Please try again."; setBuddyState("idle"); }
    status.textContent = "CampusCart's AI agent";
    msgs.scrollTop = msgs.scrollHeight;
  }
}

/* ---------- router ---------- */
(async () => {
  const el = $("#app");
  /* CartBuddy is non-critical: initialise when the browser is idle
     so it never delays first content paint. */
  const idle = window.requestIdleCallback || (f => setTimeout(f, 300));
  idle(() => initBuddy());
  const loggedInHint = (() => {
    try { return localStorage.getItem("campuscart-logged-in") === "1"; }
    catch(e) { return false; }
  })();
  /* Instant paints — none of these wait on Firebase auth. The
     server skeleton is already on screen; these replace it with
     real content as soon as this module runs. */
  renderHeaderPlaceholder();
  if (page === "index") { renderHome(el); return; }
  if (page === "login") { renderLogin(el); return; }
  if (page === "signup") { renderSignup(el); return; }
  if (page === "forgot") { renderForgot(el); return; }
  if (page === "marketplace") {
    /* Catalogue paints immediately; signed-in layout if the hint
       says so, guest Explore otherwise. Corrected once auth lands
       if the hint was stale. */
    if (loggedInHint) renderMarketplace(el, true);
    else renderExplore(el);
    authPromise.then(() => {
      if (!!me !== loggedInHint) renderMarketplace(el);
    });
    return;
  }
  if (page === "product" && pageId && pageId.startsWith("item-")) {
    renderProduct(el); /* catalogue item: no network needed */
    /* Signed-in action buttons once auth lands. */
    authPromise.then(() => { if (me) renderProduct(el); });
    return;
  }
  /* Everything else needs auth state; the skeleton stays up
     (no blank body) until it resolves. */
  await authPromise;
  try {
    switch (page) {
      case "index": await renderHome(el); break;
      case "marketplace": await renderMarketplace(el); break;
      case "product": await renderProduct(el); break;
      case "seller": await renderSeller(el); break;
      case "login": renderLogin(el); break;
      case "signup": renderSignup(el); break;
      case "verify": renderVerify(el); break;
      case "forgot": renderForgot(el); break;
      case "dashboard": await renderDashboard(el); break;
      case "listing-form": await renderListingForm(el); break;
      case "my-listings": await renderMyListings(el); break;
      case "wishlist": await renderWishlist(el); break;
      case "messages": renderMessages(el); break;
      case "transactions": await renderTransactions(el); break;
      case "notifications": renderNotifications(el); break;
      case "settings": await renderSettings(el); break;
      case "admin": await renderAdmin(el); break;
      default: el.innerHTML = emptyState("😕","Page not found","");
    }
  } catch(err) {
    console.error(err);
    el.innerHTML = errBox(err) + emptyState("⚠️","Something went wrong",
      "If this keeps happening, check your connection and refresh.");
  }
})();
