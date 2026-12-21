# JAADUGAR Website — Setup Guide

Website: https://babydoll3453.github.io/Jaadugar-comics/
(Vercel par bhi wahi site chalti hai.)
Repo: babydoll3453/Jaadugar-comics (GitHub Pages, branch `main`, folder `/ (root)`)

## Kya abhi se kaam karta hai (bina kisi setup ke)
- Home page, Latest Feed, Featured, Editor's Picks
- Categories (Comic, Kahani, Reels, Gallery, Tools, Updates, Articles) + filter
- Har post ka apna page (`stories/ comics/ videos/ articles/ announcements/`
  `gallery/ posts/ tools/ collections/`)
- Search (title, category, tags, body)
- Comic reader (page aage/peeche, zoom, full screen, keyboard)
- Share / link copy, reading progress, mobile menu, 404 page, sitemap, robots
- Temporary Email tool (`tools/temporary-email/`)
- **Admin dashboard** (`admin/index.html`) — asli counts, content list,
  editor, media, categories, settings aur JSON export. Login nahi chahiye,
  kyunki ye sirf data padhta hai. Lekin yahan se direct publish nahi hota —
  JSON export karke Muse ko bhejna padta hai.

Feature ki poori sach wali list: [README-ULTIMATE.md](README-ULTIMATE.md)

## CMS Login (`admin/cms.html`) — ek setup baki hai

CMS page Decap CMS se bana hai, config `admin/config.yml` mein taiyaar hai.
GitHub Pages static hosting hai, isliye GitHub login ke liye ek chhota
**OAuth proxy** chahiye. Bina iske login nahi hoga — aur koi fake login
nahi banaya gaya hai. Do tareeke hain:

### Option A (sabse aasan): Sveltia CMS + apna token
Sveltia CMS Decap ka naya version hai aur wahi `config.yml` padhta hai.
Ye GitHub personal access token se bhi kaam karta hai — bina server ke.

1. `admin/cms.html` mein Decap wali script line ko Sveltia se badlo
   (Muse ko bol do, woh badal dega):
   `<script src="https://unpkg.com/@sveltia/cms/dist/sveltia-cms.js"></script>`
2. GitHub par fine-grained token banao:
   GitHub → Settings → Developer settings → Personal access tokens →
   Fine-grained tokens → Generate new token.
   - Repository access: **sirf** `Jaadugar-comics` repo
   - Permissions: Contents → **Read and write** (bas itna hi)
   - Expiry: 90 din jaisi chhoti expiry rakho
3. `admin/cms.html` kholo → "Sign in with GitHub" → token wala option
   chuno → token wahan paste karo.
4. **Token sirf apne browser mein rehta hai.** Token kabhi chat, code,
   screenshot ya kisi ko mat bhejo. Token leak ho jaye to GitHub se
   turant delete (revoke) kar do aur naya banao.

### Option B: Decap CMS + OAuth proxy (proper setup)
1. GitHub → Settings → Developer settings → OAuth Apps → New OAuth App.
   - Homepage URL: `https://babydoll3453.github.io/Jaadugar-comics/`
   - Authorization callback URL: tumhare OAuth proxy ka `/callback`
2. Ek chhota OAuth proxy deploy karo (free options: Cloudflare Workers
   par `decap-cms-oauth` / `netlify-cms-github-oauth-provider` ke
   Cloudflare version). Client ID + Client Secret sirf proxy ki
   environment settings mein daalo — repo mein kabhi nahi.
3. `admin/config.yml` mein `base_url` aur `auth_endpoint` uncomment
   karke proxy ka URL daalo, phir commit karo.
4. `admin/cms.html` kholo → "Login with GitHub" → authorize karo.

### Dhyaan do
- Client Secret, token ya password kabhi code, chat ya screenshot mein mat daalo.
- CMS se publish karne par content `content/posts.json` mein save hota hai.
- Naye post ka apna page banane ke liye `python3 tools/build.py` chalana
  padta hai (Muse ye kar dega — bas bol do "naya post publish kar diya").

## Backend wale feature (abhi approve nahi hue)
Comments, visitor accounts, polls, newsletter aur asli likes/views counter
ke liye backend chahiye. Muse ne free Supabase sujhaya hai, lekin
**Jaadugar ne abhi haan nahi kahi hai** — isliye ye feature abhi bane nahi
hain aur fake version bhi nahi dikhaya gaya hai. Haan milte hi setup hoga.

## Abhi publish kaise karein (bina CMS setup ke)
1. Sabse aasan: content Muse ko bhej do (photo, kahani, reel link, tool).
2. Ya dashboard (`admin/`) ke Editor mein post likho → JSON export karo →
   Muse ko bhej do.
Details: [PUBLISHING.md](PUBLISHING.md)
