#!/usr/bin/env python3
"""JAADUGAR Ultimate builder.
content/posts.json + categories.json se poori static site banata hai:
home, explore, listing pages, post pages, about, privacy, terms, saved,
search, categories, 404, sitemap. Temporary-email custom page aur admin
dashboard ko haath nahi lagata.
Chalao: python3 tools/build.py
"""
import json, os, html, datetime, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://babydoll3453.github.io/Jaadugar-comics/"
TYPE_DIR = {"story": "stories", "comic": "comics", "video": "videos", "reel": "videos",
            "article": "articles", "announcement": "announcements", "gallery": "gallery",
            "quote": "posts", "tool": "tools", "collection": "collections"}
TYPE_LABEL = {"story": "Kahani", "comic": "Comic", "video": "Video", "reel": "Reel",
              "article": "Article", "announcement": "Announcement", "gallery": "Gallery",
              "quote": "Quote", "tool": "Tool", "collection": "Collection"}
NAV = [("", "Home"), ("explore/", "Explore"), ("articles/", "Articles"), ("stories/", "Stories"),
       ("comics/", "Comics"), ("gallery/", "Gallery"), ("videos/", "Videos"), ("reels/", "Reels"),
       ("collections/", "Collections"), ("about/", "About")]

posts = json.load(open(os.path.join(ROOT, "content/posts.json")))["posts"]
cats_list = json.load(open(os.path.join(ROOT, "content/categories.json")))["categories"]
cats = {c["slug"]: c for c in cats_list}
pub = sorted([p for p in posts if p.get("status") == "published"], key=lambda p: p["date"], reverse=True)
by_slug = {p["slug"]: p for p in pub}

def esc(s): return html.escape(str(s or ""), quote=True)
def url(p): return f"{TYPE_DIR.get(p['type'], 'posts')}/{p['slug']}/"
def write(rel, content):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w", encoding="utf-8").write(content)

HAT = ('<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">'
       '<stop offset="0" stop-color="#e879f9"/><stop offset=".55" stop-color="#a855f7"/><stop offset="1" stop-color="#6d28d9"/></linearGradient></defs>'
       '<path d="M50 6 C44 24 30 40 20 52 C34 46 66 46 80 52 C70 40 58 22 62 8 C56 14 52 12 50 6Z" fill="url(#hg)"/>'
       '<ellipse cx="50" cy="56" rx="42" ry="11" fill="url(#hg)"/><path d="M28 50 Q50 60 72 50 L74 58 Q50 68 26 58Z" fill="#3b0764"/>'
       '<circle cx="42" cy="34" r="2.6" fill="#fde68a"/><circle cx="58" cy="26" r="2" fill="#fff"/><path d="M66 38 l1.6 4 4 1.6-4 1.6L66 49l-1.6-3.8-4-1.6 4-1.6Z" fill="#fde68a"/></svg>')

# Admin panel alag website (jaadugar-admin) par hai — public nav/footer mein admin link nahi.
def header(root, title, desc, canonical, cover="assets/covers/og.svg", current="", slug=""):
    nav = "".join(f'<a href="{root}{u}"{" aria-current=\"page\"" if u == current else ""}>{n}</a>' for u, n in NAV)
    mnav = "".join(f'<a href="{root}{u}">{n}</a>' for u, n in NAV)
    mnav += (f'<a href="{root}categories/">Categories</a><a href="{root}search/">Search</a>'
             f'<a href="{root}saved/">Saved / Bookmarks</a><a href="{root}tools/temporary-email/">Temporary Email Tool</a>'
)
    return f"""<!DOCTYPE html>
<html lang="hi" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{esc(title)} — JAADUGAR</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="JAADUGAR">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{BASE}{esc(cover)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#07030f">
<link rel="icon" href="{root}assets/favicon.svg">
<link rel="manifest" href="{root}manifest.webmanifest">
<link rel="apple-touch-icon" href="{root}assets/favicon.svg">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="JAADUGAR">
<link rel="stylesheet" href="{root}css/style.css">
<script>try{{var t=localStorage.getItem('jaadugar-theme');if(t)document.documentElement.dataset.theme=t}}catch(e){{}}</script>
</head>
<body data-root="{root}"{f' data-post-slug="{esc(slug)}"' if slug else ''}>
<a class="skip" href="#main">Content par jao</a>
<div class="progress" id="progressBar"></div>
<div class="loader" id="loader" aria-hidden="true"><div>{HAT}<p>JAADUGAR</p><small>Preparing your world of Stories, Comics &amp; More…</small><div class="ring"></div></div></div>
<header class="header"><div class="header-in">
<a class="logo" href="{root}">{HAT}<span style="display:block">JAADUGAR<span>COMIC • KAHANI • REELS • TOOLS</span></span></a>
<nav class="nav" aria-label="Main">{nav}</nav>
<button class="icon-btn" data-search-open aria-label="Search karo">🔍</button>
<button class="icon-btn" data-theme-toggle aria-label="Dark / Light theme badlo">🌙</button>
<button class="icon-btn burger" id="burger" aria-label="Menu" aria-expanded="false">☰</button>
</div>
<nav class="mobile-nav" id="mobileNav" aria-label="Mobile">{mnav}</nav></header>
"""

def footer(root):
    return f"""
<footer class="footer"><div class="footer-in">
<div><a class="logo" href="{root}">{HAT}JAADUGAR</a>
<p>Har kahani mein ek raaz, har reel mein ek jaadu. Comic, kahani, reels, gallery aur tools — sab ek jagah.</p>
<p><a href="https://instagram.com/jaadugar_41" target="_blank" rel="noopener">📸 Instagram @jaadugar_41</a></p></div>
<div><h3>Explore</h3><nav>
<a href="{root}explore/">Explore</a><a href="{root}stories/">Stories</a><a href="{root}comics/">Comics</a>
<a href="{root}reels/">Reels</a><a href="{root}gallery/">Gallery</a><a href="{root}collections/">Collections</a></nav></div>
<div><h3>Categories</h3><nav>{''.join(f'<a href="{root}categories/?c={c["slug"]}">{esc(c["emoji"])} {esc(c["name"])}</a>' for c in cats_list)}</nav></div>
<div><h3>Jaadugar</h3><nav>
<a href="{root}about/">About</a><a href="{root}saved/">Saved / Bookmarks</a><a href="{root}search/">Search</a>
<a href="{root}tools/temporary-email/">Temporary Email Tool</a>
<a href="https://babydoll3453.github.io/Jadugar-privacy-policy/" target="_blank" rel="noopener">Privacy Policy</a><a href="{root}terms/">Terms</a><a href="{root}sitemap.xml">Sitemap</a></nav></div>
</div><p class="copy">© <span id="year">2026</span> Jaadugar • Sab kahaniyan aur content original hai. Instagram: @jaadugar_41</p></footer>
<nav class="bottom-nav" aria-label="Mobile bottom">
<a href="{root}"><b>🏠</b>Home</a><a href="{root}explore/"><b>🧭</b>Explore</a>
<a href="{root}comics/"><b>📚</b>Comics</a><a href="{root}reels/"><b>🎬</b>Reels</a>
<a href="{root}saved/"><b>🔖</b>Saved</a></nav>
<div class="search-overlay" id="searchOverlay" hidden role="dialog" aria-modal="true" aria-label="Search">
<div class="search-box">
<button class="icon-btn" id="searchClose" aria-label="Search band karo" style="float:right">✕</button>
<input id="searchInput" type="search" placeholder="🔍 Search karo — kahani, comic, reel…" aria-label="Search">
<div id="searchSuggest"></div>
<div class="search-results" id="searchResults"></div>
</div></div>
<div class="reader" id="reader" hidden role="dialog" aria-modal="true" aria-label="Reader">
<button class="icon-btn reader-close" id="closeReader" aria-label="Reader band karo">✕</button>
<h3 id="readerTitle"></h3>
<div class="stage" id="readerBody"></div>
<div class="reader-nav">
<button id="prevEp">⏮ Pichhla Part</button><button id="prevPage">◀ Peeche</button><span id="pageNo"></span><button id="nextPage">Aage ▶</button><button id="nextEp">Agla Part ⏭</button>
<button id="zoomOut" aria-label="Zoom kam karo">➖</button><button id="zoomIn" aria-label="Zoom badhao">➕</button>
<button id="fullscreenBtn">⛶ Full Screen</button>
</div></div>
<div class="toast" id="toast" role="status"></div>
<script src="{root}js/app.js" defer></script>
</body>
</html>
"""

def card(p, root):
    c = cats.get(p["category"], {})
    return f"""<article class="card"><a href="{root}{url(p)}"><img class="cover" loading="lazy" src="{root}{esc(p.get('cover','assets/covers/og.svg'))}" alt="{esc(p.get('coverAlt', p['title']))}"></a>
<div class="card-body"><span class="chip">{esc(TYPE_LABEL.get(p['type'], p['type']))} • {esc(c.get('emoji',''))} {esc(c.get('name', p['category']))}</span>
<h3><a href="{root}{url(p)}">{esc(p.get('emoji',''))} {esc(p['title'])}</a></h3><p>{esc(p['description'])}</p>
<div class="meta"><span>✍️ {esc(p['author'])}</span><span>📅 {esc(p['date'])}</span>{f"<span>⏱️ {esc(p['readingTime'])}</span>" if p.get('readingTime') else ''}</div>
<div class="card-actions"><a class="read" href="{root}{url(p)}">Padho / Dekho →</a>
<button class="mini-btn" data-bookmark="{esc(p['slug'])}" aria-label="Bookmark karo">🔖 Save</button>
<button class="mini-btn" data-share-url="{BASE}{url(p)}" data-share-title="{esc(p['title'])}">↗ Share</button></div>
</div></article>"""

def section(sid, title, href, root, sub=""):
    return (f'<section class="section"><div class="section-head"><h2>{title}</h2>'
            f'{f"<a href={chr(34)}{root}{href}{chr(34)}>Sab dekho →</a>" if href else ""}</div>'
            f'{f"<p class=section-sub>{sub}</p>" if sub else ""}'
            f'<div class="grid" id="{sid}"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div></section>')

# ---------- HOME ----------
root = "./"
home = header(root, "JAADUGAR — Comic, Kahani, Reels, Tools",
              "Jaadugar ki official website — comic, kahani, reels, gallery aur tools. काला ताला: सौ साल का राज़.",
              BASE, current="")
home += f"""
<main id="main">
<section class="hero wrap"><div class="hat">{HAT}</div>
<p class="kicker">COMIC • KAHANI • REELS • GALLERY • TOOLS</p>
<h1>JAADUGAR</h1>
<p class="tagline">Har kahani mein ek raaz, har reel mein ek jaadu ✨</p>
<p>Funny cartoon reels, motivational kahaniyan, mysterious comic series aur useful tools — sab kuch ek hi jagah. Jo naya aayega, woh sabse pehle yahin dikhega.</p>
<div><a class="btn gold" href="stories/kaala-taala-part-1-bina-chhed-wala-taala/">🔐 काला ताला Padho</a>
<a class="btn" href="explore/">🧭 Explore Karo</a>
<a class="btn" href="https://instagram.com/jaadugar_41" target="_blank" rel="noopener">📸 Instagram @jaadugar_41</a></div>
</section>
<div class="wrap">
<section class="section" aria-label="Featured"><div id="featured"><div class="skel"></div></div></section>
{section("feed", "📰 Latest <span>Posts</span>", "explore/", root)}
{section("trendingRow", "🔥 Trending <span>Abhi</span>", "explore/", root, "Featured aur sabse naye posts — asli data par based, koi fake views nahi.")}
<section class="section"><div class="section-head"><h2>🗂️ Popular <span>Categories</span></h2><a href="categories/">Sab categories →</a></div>
<div class="cat-grid" id="categoryGrid"></div></section>
{section("editorPicks", "⭐ Editor's <span>Picks</span>", "explore/", root)}
{section("storiesRow", "✍️ Popular <span>Kahaniyan</span>", "stories/", root)}
{section("comicsRow", "📚 Latest <span>Comics</span>", "comics/", root)}
{section("articlesRow", "📰 Recent <span>Articles</span>", "articles/", root)}
{section("galleryRow", "🖼️ <span>Gallery</span>", "gallery/", root)}
{section("videosRow", "🎬 Latest <span>Videos</span>", "videos/", root)}
{section("reelsRow", "📱 Latest <span>Reels</span>", "reels/", root)}
{section("announcementsRow", "📢 <span>Announcements</span>", "explore/", root)}
{section("collectionsRow", "🧺 Featured <span>Collections</span>", "collections/", root)}
{section("toolsRow", "🛠️ Free <span>Tools</span>", "categories/?c=tools", root)}
{section("recommendedRow", "💜 Tumhare Liye <span>Recommended</span>", "explore/", root, "Tumhare bookmarks aur padhi hui posts ke hisaab se — sirf is device par, koi account nahi chahiye.")}
<section class="section" style="text-align:center">
<h2 style="font-family:Georgia,serif;font-size:clamp(26px,4vw,38px)">📸 Instagram Par <span style="color:var(--gold)">Follow Karo</span></h2>
<p style="color:var(--muted)">Roz nayi reel, har hafte naya raaz — @jaadugar_41. Naye posts ki khabar sabse pehle Instagram par milti hai.</p>
<a class="btn gold" href="https://instagram.com/jaadugar_41" target="_blank" rel="noopener">Follow @jaadugar_41</a>
</section>
</div></main>
""" + footer(root)
write("index.html", home)

# ---------- LISTING PAGES ----------
LISTINGS = [
    ("explore", "Explore", "🧭 <span>Explore</span>", "Sab content ek jagah — type, category ya tag se filter karo."),
    ("articles", "Articles", "📰 <span>Articles</span>", "Articles, updates aur likhi hui baatein."),
    ("stories", "Stories", "✍️ <span>Stories / Kahaniyan</span>", "Mystery, motivational aur adventure kahaniyan."),
    ("comics", "Comics", "📚 <span>Comics</span>", "Comic series aur episodes — reader mein padho."),
    ("gallery", "Gallery", "🖼️ <span>Gallery</span>", "Cover art aur photo galleries."),
    ("videos", "Videos", "🎬 <span>Videos</span>", "Video posts aur Instagram reels."),
    ("reels", "Reels", "📱 <span>Reels</span>", "Instagram reels — funny cartoon aur cinematic."),
    ("collections", "Collections", "🧺 <span>Collections</span>", "Ek theme ki sab cheezein ek jagah."),
]
for slug_dir, name, title_html, sub in LISTINGS:
    r = "../"
    page = header(r, name, sub, BASE + slug_dir + "/", current=slug_dir + "/")
    page += f"""<main id="main"><div class="wrap">
<section class="section"><div class="section-head"><h2>{title_html}</h2></div>
<p class="section-sub">{esc(sub)}</p>
<div class="filters" id="listingFilters"></div>
<p><label>Sort karo: <select id="listingSort" class="filter">
<option value="new">Sabse naya pehle</option><option value="old">Sabse purana pehle</option>
<option value="title">Naam (A–Z)</option></select></label></p>
<div class="grid" id="listingGrid" data-listing="{slug_dir}"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>
</section></div></main>""" + footer(r)
    write(f"{slug_dir}/index.html", page)

# categories, search, saved, about, privacy, terms
r = "../"
page = header(r, "Categories", "JAADUGAR ki sab categories — comic, kahani, reels, gallery, tools.", BASE + "categories/")
page += """<main id="main"><div class="wrap"><section class="section">
<div class="section-head"><h2 id="categoryTitle">Sab <span>Categories</span></h2></div>
<div class="cat-grid" id="categoryGrid" style="margin-bottom:28px"></div>
<div class="filters" id="filters"></div>
<div class="grid" id="categoryPosts"><div class="skel"></div><div class="skel"></div></div>
</section></div></main>""" + footer(r)
write("categories/index.html", page)

page = header(r, "Search", "JAADUGAR website par kuch bhi dhundho — kahani, comic, reel, tool.", BASE + "search/")
page += """<main id="main"><div class="wrap"><section class="section">
<div class="section-head"><h2>🔍 <span>Search</span></h2></div>
<input id="searchPageInput" class="search-page-input" type="search" placeholder="Search karo — jaise kaala taala, saanp, tool…" aria-label="Search">
<p style="margin:16px 0"><label>Type: <select id="searchType" class="filter">
<option value="">Sab types</option><option value="story">Kahani</option><option value="comic">Comic</option>
<option value="video">Video/Reel</option><option value="article">Article</option><option value="gallery">Gallery</option>
<option value="tool">Tool</option><option value="announcement">Announcement</option><option value="collection">Collection</option>
</select></label></p>
<div id="recentSearches"></div><div id="searchSuggest"></div>
<div class="grid" id="searchPageResults" style="margin-top:20px"></div>
</section></div></main>""" + footer(r)
write("search/index.html", page)

page = header(r, "Saved / Bookmarks", "Tumhare bookmark kiye posts aur reading history — sirf is device par save hote hain.", BASE + "saved/")
page += """<main id="main"><div class="wrap">
<section class="section"><div class="section-head"><h2>🔖 Saved <span>Posts</span></h2></div>
<p class="section-sub">Bookmark isi phone/browser mein save hote hain — koi account nahi chahiye.</p>
<div class="grid" id="savedGrid"></div></section>
<section class="section"><div class="section-head"><h2>🕘 Reading <span>History</span></h2></div>
<div class="grid" id="historyGrid"></div></section>
</div></main>""" + footer(r)
write("saved/index.html", page)

def simple_page(dirn, title, desc, body_html):
    page = header(r, title, desc, BASE + dirn + "/", current=dirn + "/" if dirn == "about" else "")
    page += f'<main id="main"><article class="article"><h1>{esc(title)}</h1>{body_html}</article></main>' + footer(r)
    write(f"{dirn}/index.html", page)

simple_page("about", "About Jaadugar 👋", "Jaadugar kaun hai — funny cartoon reels, motivational kahaniyan aur mysterious comic series.",
"""<p class="subtitle">Main Jaadugar — funny cartoon reels, motivational kahaniyan aur ek mysterious comic series banata hoon.</p>
<p>Is website par tumhe milega: <a class="read" href="../comics/">Comic</a> (काला ताला: सौ साल का राज़),
<a class="read" href="../stories/">Kahaniyan</a>, <a class="read" href="../reels/">Reels</a>,
<a class="read" href="../gallery/">Gallery</a>, free <a class="read" href="../categories/?c=tools">Tools</a> aur roz ke updates.</p>
<p>Meri pehchan: funny snake cartoon, motivational kahani, aur nayi series “Jaadugar Ki Ulti Duniya” —
jahan sab kuch ulta hota hai!</p>
<p><a class="btn gold" href="https://instagram.com/jaadugar_41" target="_blank" rel="noopener">📸 Instagram @jaadugar_41 par follow karo</a></p>
<p>Baatchit ke liye Instagram DM sabse tez tarika hai.</p>""")

# Privacy Policy alag website par hai (Jaadugar ki maang par) — purana /privacy/ URL wahan redirect karta hai
write("privacy/index.html", f"""<!DOCTYPE html>
<html lang="hi"><head><meta charset="UTF-8">
<meta http-equiv="refresh" content="0; url=https://babydoll3453.github.io/Jadugar-privacy-policy/">
<link rel="canonical" href="https://babydoll3453.github.io/Jadugar-privacy-policy/">
<title>Privacy Policy — JAADUGAR</title></head>
<body style="font-family:system-ui;background:#07030f;color:#ede9fe;text-align:center;padding:60px 20px">
<p>🪄 Privacy Policy alag website par hai.</p>
<p><a style="color:#e879f9" href="https://babydoll3453.github.io/Jadugar-privacy-policy/">Privacy Policy padho →</a></p>
<script>location.replace("https://babydoll3453.github.io/Jadugar-privacy-policy/")</script></body></html>""")

# Admin Panel alag website par hai (Jaadugar ki maang par) — purana /admin/ URL wahan redirect karta hai
write("admin/index.html", f"""<!DOCTYPE html>
<html lang="hi"><head><meta charset="UTF-8">
<meta name="robots" content="noindex, nofollow">
<meta http-equiv="refresh" content="0; url=https://babydoll3453.github.io/Jadugar-admit-panel/">
<link rel="canonical" href="https://babydoll3453.github.io/Jadugar-admit-panel/">
<title>Admin Panel — JAADUGAR</title></head>
<body style="font-family:system-ui;background:#07030f;color:#ede9fe;text-align:center;padding:60px 20px">
<p>🪄 Admin Panel alag website par hai.</p>
<p><a style="color:#e879f9" href="https://babydoll3453.github.io/Jadugar-admit-panel/">Admin Panel kholo →</a></p>
<script>location.replace("https://babydoll3453.github.io/Jadugar-admit-panel/")</script></body></html>""")

simple_page("terms", "Terms & Conditions", "JAADUGAR website ke niyam — simple shabdon mein.",
"""<p>Is website ka sab content (kahaniyan, comic, art, tools) Jaadugar ka original kaam hai.</p>
<h2>Use karne ke niyam</h2>
<p>Content padhna, dekhna aur link share karna bilkul free hai. Bina permission ke content ko apna bata kar
dobara publish ya bechna mana hai.</p>
<h2>Tools</h2>
<p>Free tools jaise Temporary Email “jaise hain waise” diye jate hain. Inse koi nuksan ho to zimmedari user ki hogi.
Important account ke liye temporary email mat use karo.</p>
<h2>Badlav</h2>
<p>Website aur ye niyam samay ke saath badal sakte hain.</p>""")

# ---------- POST PAGES ----------
for i, p in enumerate(pub):
    if p.get("customPage"):
        continue
    root = "../../"
    canonical = BASE + url(p)
    c = cats.get(p["category"], {})
    paras = p.get("body", [])
    body = "\n".join(f'<p id="para-{j+1}">{esc(par)}</p>' for j, par in enumerate(paras))
    toc = ""
    if len(paras) >= 4:
        toc = ('<nav class="toc" aria-label="Is page mein"><h2>📑 Is Page Mein</h2>' +
               "".join(f'<a href="#para-{j+1}">Hissa {j+1}</a>' for j in range(len(paras))) + "</nav>")
    quote = f"<blockquote>{esc(p['quote'])}</blockquote>" if p.get("quote") else ""
    ext = ""
    if p.get("externalUrl"):
        ext = f'<p><a class="btn gold" href="{esc(p["externalUrl"])}" target="_blank" rel="noopener">▶️ Instagram Par Dekho</a></p>'
    episodes = ""
    if p.get("episodes"):
        eps = []
        for ep in p["episodes"]:
            pages = json.dumps(ep.get("pages", []))
            eps.append(f"""<button class="ep" data-comic-title="Part {ep['part']} — {esc(ep['title'])} ({esc(ep['year'])})" data-comic-pages='{pages}' data-episode="{ep['part']}">
<div class="e" aria-hidden="true">{esc(ep.get('emoji','📖'))}</div><h3>Part {ep['part']} — {esc(ep['title'])} <small>({esc(ep['year'])})</small></h3><p>{esc(ep['desc'])}</p>
<p class="read">{'Comic Padho →' if ep.get('pages') else 'Pages jald aa rahe hain — tap karke dekho'}</p></button>""")
        episodes = '<h2>📚 Saare Parts / Episodes</h2><div class="episodes">' + "\n".join(eps) + "</div>"
    gallery = ""
    if p.get("images"):
        imgs = "\n".join(
            f'<button data-gallery-index="{j}" aria-label="Photo {j+1} badi dekho"><img loading="lazy" src="{root}{esc(im)}" alt="{esc(p["title"])} — photo {j+1}"></button>'
            for j, im in enumerate(p["images"]))
        gallery = (f'<div class="gallery-grid" data-gallery=\'{json.dumps(p["images"])}\' data-gallery-title="{esc(p["title"])}">{imgs}</div>')
    items_html = ""
    if p.get("items"):
        items = [by_slug[s] for s in p["items"] if s in by_slug]
        if items:
            items_html = ('<h2>🧺 Is Collection Mein</h2><div class="grid">' +
                          "\n".join(card(x, root) for x in items) + "</div>")
    tags = "".join(f'<a class="tagchip" href="{root}search/?q={urllib.parse.quote(t)}">#{esc(t)}</a>' for t in p.get("tags", []))
    related = [x for x in pub if x["slug"] != p["slug"] and (x["category"] == p["category"] or set(x.get("tags", [])) & set(p.get("tags", [])))][:3]
    if len(related) < 3:
        related += [x for x in pub if x not in related and x["slug"] != p["slug"]][:3 - len(related)]
    rel_html = ('<section class="section"><div class="section-head"><h2>🔗 Related <span>Posts</span></h2></div><div class="grid">' +
                "\n".join(card(x, root) for x in related) + "</div></section>") if related else ""
    prev_p = pub[i + 1] if i + 1 < len(pub) else None
    next_p = pub[i - 1] if i > 0 else None
    pn = '<div class="share">'
    if prev_p: pn += f'<a href="{root}{url(prev_p)}">◀ Purana: {esc(prev_p["title"][:42])}</a>'
    if next_p: pn += f'<a href="{root}{url(next_p)}">Naya: {esc(next_p["title"][:42])} ▶</a>'
    pn += "</div>"
    ld = {"@context": "https://schema.org", "@type": "Article", "headline": p["title"],
          "description": p["description"], "author": {"@type": "Person", "name": p["author"]},
          "datePublished": p["date"], "mainEntityOfPage": canonical,
          "image": BASE + p.get("cover", "assets/covers/og.svg")}
    crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": BASE},
        {"@type": "ListItem", "position": 2, "name": c.get("name", p["category"]),
         "item": BASE + "categories/?c=" + p["category"]},
        {"@type": "ListItem", "position": 3, "name": p["title"], "item": canonical}]}
    page = header(root, p["title"], p["description"], canonical,
                  p.get("cover", "assets/covers/og.svg"), slug=p["slug"]) + f"""
<main id="main"><article class="article">
<nav class="breadcrumb" aria-label="Breadcrumb"><a href="{root}">Home</a> <span>›</span>
<a href="{root}categories/?c={esc(p['category'])}">{esc(c.get('name', p['category']))}</a> <span>›</span>
<span>{esc(TYPE_LABEL.get(p['type'], p['type']))}</span></nav>
<h1>{esc(p.get('emoji',''))} {esc(p['title'])}</h1>
<p class="subtitle">{esc(p.get('subtitle',''))}</p>
<div class="meta"><span>✍️ {esc(p['author'])}</span><span>📅 {esc(p['date'])}</span>{f"<span>⏱️ {esc(p['readingTime'])}</span>" if p.get('readingTime') else ''}
<span class="chip">{esc(TYPE_LABEL.get(p['type'], p['type']))}</span></div>
<div class="reader-tools" aria-label="Padhne ki settings">
<button data-font="-1">A− Chhota</button><button data-font="1">A+ Bada</button>
<button data-width>↔️ Width Badlo</button>
<button data-bookmark="{esc(p['slug'])}">🔖 Bookmark</button></div>
<img class="cover" src="{root}{esc(p.get('cover','assets/covers/og.svg'))}" alt="{esc(p.get('coverAlt', p['title']))}">
{toc}{body}{quote}{ext}{gallery}{episodes}{items_html}
<div class="tags">{tags}</div>
<div class="share">
<button data-share>🔗 Share Karo</button>
<button data-copy-link>📋 Link Copy Karo</button>
<a href="https://wa.me/?text={urllib.parse.quote(p['title'] + ' ' + canonical)}" target="_blank" rel="noopener">💬 WhatsApp</a>
<a href="{root}categories/?c={esc(p['category'])}">◀ {esc(c.get('name','Category'))} par wapas</a>
</div>
{pn}
</article>
<div class="wrap">{rel_html}</div>
</main>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(crumbs, ensure_ascii=False)}</script>
""" + footer(root)
    write(url(p) + "index.html", page)

# ---------- 404 ----------
page = header("./", "404 — Page Nahi Mila", "Ye page nahi mila. Home par wapas jao ya search karo.", BASE + "404.html")
page += """<main id="main"><article class="article" style="text-align:center">
<h1>🪄 404</h1><p class="subtitle">Jaadu se bhi ye page nahi mila!</p>
<p>Ho sakta hai link purana ho. Neeche se sahi jagah chuno:</p>
<p><a class="btn gold" href="./">🏠 Home</a> <a class="btn" href="explore/">🧭 Explore</a>
<a class="btn" href="search/">🔍 Search</a> <a class="btn" href="comics/">📚 Comics</a></p>
</article></main>""" + footer("./")
write("404.html", page)

# ---------- sitemap + robots ----------
today = datetime.date.today().isoformat()
urls = [("", today)] + [(d + "/", today) for d, *_ in LISTINGS] + \
       [("categories/", today), ("about/", today), ("search/", today), ("saved/", today),
        ("terms/", today)] + [(url(p), p["date"]) for p in pub]
sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for u, d in urls:
    sm.append(f"<url><loc>{BASE}{u}</loc><lastmod>{d}</lastmod></url>")
sm.append("</urlset>")
write("sitemap.xml", "\n".join(sm) + "\n")
write("robots.txt", f"User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: {BASE}sitemap.xml\n")
print(f"Built home + {len(LISTINGS)} listings + {len([p for p in pub if not p.get('customPage')])} post pages + sitemap ({len(urls)} urls)")
