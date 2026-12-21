# 🔐 JAADUGAR — Official Website

**Live:** https://babydoll3453.github.io/Jaadugar-comics/
(Vercel par bhi wahi site chalti hai.)
**Instagram:** [@jaadugar_41](https://instagram.com/jaadugar_41)

Comic, Kahani, Reels, Gallery, Tools aur Updates — sab ek jagah.
Featured series: **काला ताला: सौ साल का राज़** (Season 1, 10 parts).
Free **Temporary Email** tool bhi hai: `tools/temporary-email/`

## Structure
- `index.html` — home page (feed, featured, categories)
- `content/posts.json` — saara content (posts)
- `content/categories.json` — categories
- `content/settings.json` — site name, tagline, Instagram link
- `stories/ comics/ videos/ articles/ announcements/ gallery/ posts/ tools/ collections/`
  — har post ka page
- `css/style.css`, `js/app.js` — design + search/reader/feed
- `admin/index.html` — admin dashboard (asli counts, content list, editor,
  media, categories, settings, JSON export; login nahi chahiye,
  direct publish nahi hota)
- `admin/cms.html` + `admin/config.yml` — Decap CMS login page
  (GitHub OAuth setup pending — docs/SETUP.md dekho)
- `tools/build.py` — naya post add karne ke baad chalao, pages + sitemap ban jayenge
- `docs/` — README-ULTIMATE (feature status), SETUP, PUBLISHING, SECURITY guide

## Naya content publish karna
Sabse aasan: Muse ko bhej do.
Khud likhna hai to `/admin/` dashboard ke Editor mein likh kar JSON export
karke Muse ko bhej do. Poori detail: docs/PUBLISHING.md
Kya ban gaya hai aur kya baki hai: docs/README-ULTIMATE.md

## PWA (phone par app jaisa install)
Website installable PWA hai: `manifest.webmanifest` + `sw.js` (offline fallback
`offline.html`, admin/temp-email cache nahi hota). Phone browser mein site khol
kar "Add to Home Screen / Install app" se JAADUGAR icon ban jayega; content
website se hi aata hai, naya content bina dobara install kiye dikhega.
Icons `assets/icons/generate_icons.py` se bante hain aur GitHub Actions
workflow `.github/workflows/generate-pwa-icons.yml` unhe repo mein commit karta hai.
Privacy Policy alag site par hai, Admin panel bhi alag site par hai.
