# JAADUGAR Website — Feature Status (Ultimate Guide)

Website: https://babydoll3453.github.io/Jaadugar-comics/
(Vercel par bhi wahi site chalti hai.)
Instagram: [@jaadugar_41](https://instagram.com/jaadugar_41)

Ye page sach batata hai: kya ban gaya hai, kya setup maangta hai,
aur kya abhi ho hi nahi sakta. Koi fake feature, fake login ya
fake counter nahi hai.

## ✅ Ban gaya hai (abhi kaam karta hai)

### Website
- Home page — Latest Feed, Featured, Editor's Picks
- Categories: Comic, Kahani, Reels & Video, Gallery, Tools, Updates, Articles + filter
- Har post ka apna page:
  `stories/ comics/ videos/ articles/ announcements/ gallery/ posts/ tools/ collections/`
- Search (title, category, tags, body)
- Comic reader — page aage/peeche, zoom, full screen, keyboard
- Share / link copy, reading progress, mobile menu
- 404 page, sitemap.xml, robots.txt, manifest (phone par app jaisa add)
- **Temporary Email tool** — `tools/temporary-email/`
  (free temporary email, OTP/mail wahi page par; lagbhag 1 ghante mein expire.
  Bank/Instagram/Gmail jaise important account ke liye use mat karo.)

### Content system
- Saara content 3 files mein hai:
  - `content/posts.json` — saare posts (story, comic, video/reel, article,
    announcement, gallery, quote, tool, collection)
  - `content/categories.json` — categories
  - `content/settings.json` — site name, tagline, Instagram link aadi
- Post status: `published` (live), `draft` (chhupa), `archived` (record only)
- `tools/build.py` — naya post judne ke baad har post ka page + sitemap banata hai

### Admin dashboard — `admin/index.html`
Bina login ke khulta hai, kyunki ye sirf **padhta** hai (data pehle se public hai):
- Asli counts: total / published / draft / archived, type aur category ke hisaab se
- Content manager: search, type/status filter, sort, har post ka live page link
- Editor: title, slug (apne aap banta hai), subtitle, description, type, category,
  tags, author, date, reading time, cover, emoji, featured, status,
  external URL, body paragraphs, quote — live preview ke saath
- Draft apne aap isi browser mein save (localStorage)
- Export: ek post ka JSON (download/copy) aur poora updated `posts.json` (download)
- Media: maujood cover images ki grid, path/URL copy, editor mein lagana
- Categories aur Settings: badal kar JSON export
- Dark purple premium theme + light theme toggle
- **Lekin:** yahan se direct publish nahi hota. JSON Muse ko bhejo,
  ya neeche wala CMS login setup karo.

### CMS page — `admin/cms.html`
- Decap CMS taiyaar hai, config `admin/config.yml` mein hai
  (posts, categories, settings — teeno collections bane hue hain).
- Sirf login ka setup baki hai (neeche dekho).

## 🔑 Setup chahiye (credentials / approval ke baad hoga)

| Feature | Kya chahiye | Guide |
|---|---|---|
| Admin CMS login (khud publish karna) | GitHub OAuth proxy **ya** Sveltia CMS + apna GitHub token | [SETUP.md](SETUP.md) |
| Media/photo upload admin se | Upar wala CMS login | [SETUP.md](SETUP.md) |
| Comments | Backend (Supabase sujhaya gaya hai) — **abhi approve nahi hua** | — |
| User accounts / login (visitors ke liye) | Backend (Supabase) — abhi approve nahi hua | — |
| Polls / voting | Backend (Supabase) — abhi approve nahi hua | — |
| Newsletter (email list) | Backend + email service — abhi approve nahi hua | — |
| Likes / views counter (asli wala) | Backend (Supabase) — abhi approve nahi hua | — |
| Apne naam ka temporary email domain | Apna domain kharidna hoga (abhi koi domain nahi hai) | — |

Backend wala kaam shuru karne se pehle Jaadugar ki haan zaroori hai —
bina approval ke kuch nahi banaya gaya hai.

## ⛔ Abhi ho nahi sakta (static hosting ki seema)

- **Browser dashboard se direct publish** — GitHub Pages/Vercel static hain,
  server nahi hai. Publish = CMS login (OAuth ke baad) ya JSON Muse ko bhejna.
- **Scheduled publish** (date/time par apne aap live) — static site mein
  ghadi wala server nahi hota. Date aane par status badalna hoga ya Muse ko bolna hoga.
- **Fake stats** — views/likes ke jhoothe number kabhi nahi dikhaye jayenge.
  Asli analytics chahiye to backend/analytics setup alag se hoga.
- **Password wala admin login** — static site par password check karne wala
  server nahi hota, isliye fake login nahi banaya gaya. Asli login sirf
  GitHub account se hoga (CMS).

## Publish karne ke tareeke (short mein)
1. **Sabse aasan:** content Muse ko bhej do — Muse publish kar dega.
2. **Dashboard se:** `admin/` → Editor → JSON export → Muse ko bhej do.
3. **Khud CMS se:** pehle [SETUP.md](SETUP.md) wala OAuth/Sveltia setup,
   phir `admin/cms.html` se login karke publish karo.
   Poori detail: [PUBLISHING.md](PUBLISHING.md)

## Security (short mein)
- Token/password/secret kabhi code, chat ya screenshot mein mat daalo.
- Sveltia use karo to token sirf **apne browser** mein rakho.
- Poori detail: [SECURITY.md](SECURITY.md)
