# JAADUGAR Website — Setup Guide

Website: https://babydoll3453.github.io/Jaadugar-comics/
Repo: babydoll3453/Jaadugar-comics (GitHub Pages, branch `main`, folder `/ (root)`)

## Kya abhi se kaam karta hai (bina kisi setup ke)
- Home page, Latest Feed, Featured, Editor's Picks
- Categories (Comic, Kahani, Reels, Gallery, Tools, Updates, Articles) + filter
- Har post ka apna page (stories/, comics/, videos/, articles/, announcements/)
- Search (title, category, tags, body)
- Comic reader (page aage/peeche, zoom, full screen, keyboard)
- Share / link copy, reading progress, mobile menu, 404 page, sitemap, robots

## Admin Dashboard (/admin/) — ek setup baki hai

Admin Decap CMS se bana hai. GitHub Pages static hosting hai, isliye
GitHub login ke liye ek chhota **OAuth proxy** chahiye. Bina iske login
nahi hoga — aur koi fake login nahi banaya gaya hai.

### Option A (sabse aasan): Sveltia CMS
Sveltia CMS Decap ka naya version hai aur GitHub login ke liye
personal access token se bhi kaam karta hai (bina server ke).
1. `admin/index.html` mein Decap ki script ko Sveltia se badlo:
   `<script src="https://unpkg.com/@sveltia/cms/dist/sveltia-cms.js"></script>`
2. https://babydoll3453.github.io/Jaadugar-comics/admin/ kholo.
3. "Sign in with GitHub" → token wala option chuno aur GitHub se
   fine-grained token banao (sirf is repo ke liye, Contents read/write).
4. Token sirf apne browser mein rakho — chat, code ya kisi ko mat bhejo.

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
4. /admin/ kholo → "Login with GitHub" → authorize karo.

### Dhyaan do
- Client Secret, token ya password kabhi code, chat ya screenshot mein mat daalo.
- Admin se publish karne par content `content/posts.json` mein save hota hai.
- Naye post ka apna page banane ke liye `python3 tools/build.py` chalana
  padta hai (Muse ye kar dega — bas bol do "naya post publish kar diya").

## Abhi publish kaise karein (bina admin setup ke)
Sabse aasan: content Muse ko bhej do (photo, kahani, reel link, tool).
Muse post add karke, pages bana kar, GitHub par push kar dega.
Details: PUBLISHING.md
