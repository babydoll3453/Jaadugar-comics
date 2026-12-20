# Content Publish Kaise Karein

## Sabse aasan tareeka
Muse ko bhej do:
- Comic ki photos → "Part 1 ki comic hai, website par daal do"
- Kahani / article ka text
- Reel ka Instagram link
- Tool ki file ya link
- Gallery ki photos

Muse post bana kar, page generate karke, live kar dega.

## Khud publish karna (Admin setup ke baad)
1. https://babydoll3453.github.io/Jaadugar-comics/admin/ kholo, GitHub se login karo.
2. "📝 Posts" → "Saare Posts" → list mein naya item add karo.
3. Title, slug, type, category, description, date bharo. Status `draft` rakho.
4. Preview dekho, phir status `published` karke Publish karo.
5. Muse ko bolo "build kar do" — woh post ka page bana kar push kar dega.
   (Ya khud: repo clone karke `python3 tools/build.py` chalao aur commit karo.)

## Content types
- `article` — blog/article/tutorial/review → /articles/slug/
- `story` — kahani → /stories/slug/
- `comic` — comic series + episodes/pages → /comics/slug/
- `video` — reel/video (externalUrl mein Instagram/YouTube link) → /videos/slug/
- `gallery` — images list → /gallery/slug/
- `announcement` — ghoshna/update → /announcements/slug/
- `quote` — quote post → /posts/slug/
- `tool` — tool post → /tools/slug/

## Comic pages add karna
1. Photos ko `media/uploads/` (admin se) ya `comics/part1/` mein rakho:
   `01.jpg, 02.jpg, 03.jpg…`
2. Comic post ke episode ke `pages` mein unke path likho.
3. Build + push. Reader mein page aage/peeche, zoom, full screen chalega.

## Nayi category add karna
Admin → "🗂️ Categories" → naya item (slug, name, emoji, description).
Phir posts mein wahi category slug use karo. (Admin ke category dropdown
mein naya naam dikhane ke liye `admin/config.yml` bhi update karna hoga —
Muse kar dega.)

## Draft / Archive
- `status: draft` — website par nahi dikhega.
- `status: archived` — website par nahi dikhega, record rahega.
- Scheduled publish abhi nahi hai (static hosting) — date aane par
  status badalna hoga ya Muse ko bolna hoga.
