# Content Publish Kaise Karein

Sach pehle: website static hai, isliye browser se ek click mein publish
nahi hota. Neeche 3 asli tareeke hain.

## Tareeka 1 — Sabse aasan: Muse ko bhej do
- Comic ki photos → "Part 1 ki comic hai, website par daal do"
- Kahani / article ka text
- Reel ka Instagram link
- Tool ki file ya link
- Gallery ki photos

Muse post bana kar, page generate karke, live kar dega.

## Tareeka 2 — Admin dashboard se likho, JSON Muse ko bhejo
1. Website par `/admin/` kholo (login nahi chahiye).
2. Sidebar mein **✏️ Editor** dabao.
3. Title, description, type, category, date bharo. Slug title se apne
   aap banega (Hindi title hai to slug english mein haath se likho,
   jaise `kaala-taala-part-2`).
4. Body mein har paragraph ke beech ek khaali line rakho.
   Right side live preview dikhega. Draft isi browser mein apne aap
   save hota rahega.
5. **"Post JSON download"** ya **"Post JSON copy"** dabao aur file/text
   Muse ko bhej do. (Ya **"Poora posts.json download"** — usme ye post
   jud kar poori file milti hai.)
6. Muse use `content/posts.json` mein daal kar, `tools/build.py` chala
   kar, page bana kar live kar dega.

Purane post jaisa naya banana hai? **Content** tab mein us post par
**Duplicate** dabao — copy Editor mein khul jayegi, badal kar export karo.

Categories/Settings badalne ke liye bhi wahi tareeka hai: dashboard mein
badlo → JSON export → Muse ko bhejo.

## Tareeka 3 — Khud CMS se (setup ke baad)
Pehle [SETUP.md](SETUP.md) wala setup karna hoga (Sveltia token ya
Decap OAuth proxy). Uske baad:
1. `/admin/cms.html` kholo, GitHub se login karo.
2. "📝 Posts" → "Saare Posts" → list mein naya item add karo.
3. Title, slug, type, category, description, date bharo. Status `draft` rakho.
4. Preview dekho, phir status `published` karke Publish karo.
5. Muse ko bolo "build kar do" — woh post ka page bana kar push kar dega.
   (Ya khud: repo clone karke `python3 tools/build.py` chalao aur commit karo.)

## Content types
- `story` — kahani → `/stories/slug/`
- `comic` — comic series + episodes/pages → `/comics/slug/`
- `video` / `reel` — reel/video (externalUrl mein Instagram/YouTube link) → `/videos/slug/`
- `article` — blog/article/tutorial/review → `/articles/slug/`
- `announcement` — ghoshna/update → `/announcements/slug/`
- `gallery` — images list → `/gallery/slug/`
- `quote` — quote post → `/posts/slug/`
- `tool` — tool post → `/tools/slug/`
- `collection` — jude hue posts ka sangrah → `/collections/slug/`

## Comic pages add karna
1. Photos ko `media/uploads/` (CMS se) ya `comics/part1/` mein rakho:
   `01.jpg, 02.jpg, 03.jpg…`
2. Comic post ke episode ke `pages` mein unke path likho.
3. Build + push. Reader mein page aage/peeche, zoom, full screen chalega.
   (Dashboard Editor mein episodes/pages nahi bante — comic pages ke liye
   photos Muse ko bhej do ya CMS use karo.)

## Nayi category add karna
Dashboard → **🗂️ Categories** → "Nayi category" → bhar kar
`categories.json` export karke Muse ko bhejo.
(CMS ke category dropdown mein naya naam dikhane ke liye
`admin/config.yml` bhi update karna hoga — Muse kar dega.)

## Draft / Archive / Schedule
- `status: draft` — website par nahi dikhega.
- `status: archived` — website par nahi dikhega, record rahega.
- Scheduled publish abhi nahi hai (static hosting) — date aane par
  status badalna hoga ya Muse ko bolna hoga.
