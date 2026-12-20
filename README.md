# 🔐 Jaadugar Comics

**काला ताला: सौ साल का राज़** — mysterious adventure crime thriller comic website.
Live website: https://babydoll3453.github.io/jaadugar-comics/
Instagram: [@jaadugar_41](https://instagram.com/jaadugar_41)

## 📖 Nayi comic kaise add karein (sabse aasan tareeka)

**Tareeka 1 — Muse ko bhejo (sabse aasan):**
Comic ki photos Muse ko chat mein bhej do aur bolo "website par Part 1 ki comic laga do".
Muse khud upload karke website update kar dega.

**Tareeka 2 — Khud GitHub se:**
1. Is repo mein `comics/part1/` folder kholo (Part 2 ke liye `comics/part2/` naya folder banao).
2. **Add file → Upload files** par tap karke comic ki photos upload karo.
   Photo ke naam aise rakho: `01.jpg`, `02.jpg`, `03.jpg` … (pehla page = 01).
3. Phir `comics-data.js` file kholo, ✏️ (edit) dabao, aur us part ke `pages: []` mein photo ke naam likho:
   ```js
   pages: ["comics/part1/01.jpg", "comics/part1/02.jpg", "comics/part1/03.jpg"]
   ```
4. **Commit changes** dabao. 1–2 minute mein website par comic dikhne lagegi. 🎉

Cover photo lagani ho to `cover: "comics/part1/cover.jpg"` likh do.

## 📁 Files
- `index.html` — website ka page
- `style.css` — design (dark + gold theme)
- `comics-data.js` — comic ki list (nayi comic yahin add hoti hai)
- `script.js` — comic reader ka kaam
- `comics/` — comic ki photos ke folder

© 2026 Jaadugar Comics
