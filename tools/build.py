#!/usr/bin/env python3
"""JAADUGAR site builder: content/posts.json se static post pages + sitemap banata hai.
Naya post add karne ke baad chalao:  python3 tools/build.py
"""
import json, os, html, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://babydoll3453.github.io/Jaadugar-comics/"
TYPE_DIR = {"story": "stories", "comic": "comics", "video": "videos", "article": "articles",
            "announcement": "announcements", "gallery": "gallery", "quote": "posts", "tool": "tools"}

posts = json.load(open(os.path.join(ROOT, "content/posts.json")))["posts"]
cats = {c["slug"]: c for c in json.load(open(os.path.join(ROOT, "content/categories.json")))["categories"]}
pub = sorted([p for p in posts if p.get("status") == "published"], key=lambda p: p["date"], reverse=True)

def esc(s): return html.escape(str(s or ""), quote=True)
def url(p): return f"{TYPE_DIR.get(p['type'],'posts')}/{p['slug']}/"

def header(root, title, desc, canonical, cover="assets/covers/og.svg"):
    return f"""<!DOCTYPE html>
<html lang="hi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{esc(title)} — JAADUGAR</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canonical}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="JAADUGAR">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{BASE}{cover}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{root}assets/favicon.svg">
<link rel="manifest" href="{root}manifest.webmanifest">
<link rel="stylesheet" href="{root}css/style.css">
</head>
<body data-root="{root}">
<a class="skip" href="#main">Content par jao</a>
<div class="progress" id="progressBar"></div>
<header class="header"><div class="header-in">
<a class="logo" href="{root}">🔐 JAADUGAR<span>COMIC • KAHANI • REELS • TOOLS</span></a>
<nav class="nav" aria-label="Main">
<a href="{root}">Home</a><a href="{root}categories/?c=comic">Comic</a><a href="{root}categories/?c=kahani">Kahani</a><a href="{root}categories/?c=reels">Reels</a><a href="{root}categories/?c=tools">Tools</a><a href="{root}categories/">Categories</a><a href="{root}about/">About</a>
</nav>
<button class="icon-btn" data-search-open aria-label="Search karo">🔍</button>
<button class="icon-btn burger" id="burger" aria-label="Menu" aria-expanded="false">☰</button>
</div>
<nav class="mobile-nav" id="mobileNav" aria-label="Mobile">
<a href="{root}">🏠 Home</a><a href="{root}categories/?c=comic">📚 Comic</a><a href="{root}categories/?c=kahani">✍️ Kahani</a><a href="{root}categories/?c=reels">🎬 Reels</a><a href="{root}categories/?c=gallery">🖼️ Gallery</a><a href="{root}categories/?c=tools">🛠️ Tools</a><a href="{root}categories/">🗂️ Categories</a><a href="{root}about/">👋 About</a>
</nav></header>
"""

def footer(root):
    return f"""
<footer class="footer">
<a class="logo" href="{root}">🔐 JAADUGAR</a>
<nav><a href="{root}">Home</a><a href="{root}categories/?c=comic">Comic</a><a href="{root}categories/?c=kahani">Kahani</a><a href="{root}categories/?c=reels">Reels</a><a href="{root}categories/?c=tools">Tools</a><a href="{root}about/">About</a><a href="https://instagram.com/jaadugar_41" target="_blank" rel="noopener">📸 @jaadugar_41</a></nav>
<p>© <span id="year">2026</span> Jaadugar • Comic, Kahani, Reels aur Tools — sab ek jagah.</p>
</footer>
<div class="search-overlay" id="searchOverlay" hidden role="dialog" aria-label="Search">
<div class="search-box">
<button class="icon-btn" id="searchClose" aria-label="Search band karo" style="float:right">✕</button>
<input id="searchInput" type="search" placeholder="🔍 Search karo — kahani, comic, reel…" aria-label="Search">
<div class="search-results" id="searchResults"></div>
</div></div>
<div class="reader" id="reader" hidden role="dialog" aria-label="Comic reader">
<button class="icon-btn reader-close" id="closeReader" aria-label="Reader band karo">✕</button>
<h3 id="readerTitle"></h3>
<div class="stage" id="readerBody"></div>
<div class="reader-nav">
<button id="prevPage">◀ Peeche</button><span id="pageNo"></span><button id="nextPage">Aage ▶</button>
<button id="zoomOut" aria-label="Zoom kam karo">➖</button><button id="zoomIn" aria-label="Zoom badhao">➕</button>
<button id="fullscreenBtn">⛶ Full Screen</button>
</div></div>
<script src="{root}js/app.js"></script>
</body>
</html>
"""

def card(p, root):
    c = cats.get(p["category"], {})
    return f"""<article class="card"><a href="{root}{url(p)}"><img class="cover" loading="lazy" src="{root}{esc(p.get('cover','assets/covers/og.svg'))}" alt="{esc(p.get('coverAlt', p['title']))}"></a>
<div class="card-body"><span class="chip">{esc(c.get('emoji',''))} {esc(c.get('name', p['category']))}</span>
<h3><a href="{root}{url(p)}">{esc(p.get('emoji',''))} {esc(p['title'])}</a></h3><p>{esc(p['description'])}</p>
<div class="meta"><span>✍️ {esc(p['author'])}</span><span>📅 {esc(p['date'])}</span></div>
<a class="read" href="{root}{url(p)}">Padho →</a></div></article>"""

for i, p in enumerate(pub):
    if p.get("customPage"):
        continue
    root = "../../"
    canonical = BASE + url(p)
    c = cats.get(p["category"], {})
    body = "\n".join(f"<p>{esc(par)}</p>" for par in p.get("body", []))
    quote = f"<blockquote>{esc(p['quote'])}</blockquote>" if p.get("quote") else ""
    ext = ""
    if p.get("externalUrl"):
        ext = f'<p><a class="btn gold" href="{esc(p["externalUrl"])}" target="_blank" rel="noopener">▶️ Instagram Par Dekho</a></p>'
    episodes = ""
    if p.get("episodes"):
        eps = []
        for ep in p["episodes"]:
            pages = json.dumps(ep.get("pages", []))
            eps.append(f"""<button class="ep" data-comic-title="Part {ep['part']} — {esc(ep['title'])} ({esc(ep['year'])})" data-comic-pages='{pages}'>
<div class="e" aria-hidden="true">{esc(ep.get('emoji','📖'))}</div><h3>Part {ep['part']} — {esc(ep['title'])} <small>({esc(ep['year'])})</small></h3><p>{esc(ep['desc'])}</p>
<p class="read">{'Comic Padho →' if ep.get('pages') else 'Jald aa rahi hai'}</p></button>""")
        episodes = '<h2>📚 Saare Parts</h2><div class="episodes">' + "\n".join(eps) + "</div>"
    gallery = ""
    if p.get("images"):
        imgs = "\n".join(f'<img loading="lazy" src="{root}{esc(im)}" alt="{esc(p["title"])}" style="border-radius:14px;margin:12px 0">' for im in p["images"])
        gallery = imgs
    tags = "".join(f'<a class="tagchip" href="{root}search/?q={esc(t)}">#{esc(t)}</a>' for t in p.get("tags", []))
    related = [x for x in pub if x["slug"] != p["slug"] and (x["category"] == p["category"] or set(x.get("tags", [])) & set(p.get("tags", [])))][:3]
    if len(related) < 3:
        related += [x for x in pub if x not in related and x["slug"] != p["slug"]][:3 - len(related)]
    rel_html = ""
    if related:
        rel_html = '<section class="section"><div class="section-head"><h2>🔗 Related <span>Posts</span></h2></div><div class="grid">' + "\n".join(card(x, root) for x in related) + "</div></section>"
    prev_p = pub[i + 1] if i + 1 < len(pub) else None
    next_p = pub[i - 1] if i > 0 else None
    pn = '<div class="share">'
    if prev_p: pn += f'<a href="{root}{url(prev_p)}">◀ Purana: {esc(prev_p["title"][:40])}</a>'
    if next_p: pn += f'<a href="{root}{url(next_p)}">Naya: {esc(next_p["title"][:40])} ▶</a>'
    pn += "</div>"
    ld = {"@context": "https://schema.org", "@type": "Article", "headline": p["title"],
          "description": p["description"], "author": {"@type": "Person", "name": p["author"]},
          "datePublished": p["date"], "mainEntityOfPage": canonical, "image": BASE + p.get("cover", "assets/covers/og.svg")}
    page = header(root, p["title"], p["description"], canonical, p.get("cover", "assets/covers/og.svg")) + f"""
<main id="main"><article class="article">
<a class="chip" href="{root}categories/?c={esc(p['category'])}">{esc(c.get('emoji',''))} {esc(c.get('name', p['category']))}</a>
<h1>{esc(p.get('emoji',''))} {esc(p['title'])}</h1>
<p class="subtitle">{esc(p.get('subtitle',''))}</p>
<div class="meta"><span>✍️ {esc(p['author'])}</span><span>📅 {esc(p['date'])}</span>{f"<span>⏱️ {esc(p['readingTime'])}</span>" if p.get('readingTime') else ""}</div>
<img class="cover" src="{root}{esc(p.get('cover','assets/covers/og.svg'))}" alt="{esc(p.get('coverAlt', p['title']))}">
{body}{quote}{ext}{gallery}{episodes}
<div class="tags">{tags}</div>
<div class="share">
<button data-share>🔗 Share Karo</button>
<button data-copy-link>📋 Link Copy Karo</button>
<a href="https://wa.me/?text={esc(p['title'])}%20{canonical}" target="_blank" rel="noopener">💬 WhatsApp</a>
<a href="{root}categories/?c={esc(p['category'])}">◀ {esc(c.get('name','Category'))} par wapas</a>
</div>
{pn}
</article>
<div class="wrap">{rel_html}</div>
</main>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
""" + footer(root)
    out = os.path.join(ROOT, url(p))
    os.makedirs(out, exist_ok=True)
    open(os.path.join(out, "index.html"), "w").write(page)

# sitemap
today = datetime.date.today().isoformat()
urls = [("", today), ("categories/", today), ("about/", today), ("search/", today)] + [(url(p), p["date"]) for p in pub]
sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for u, d in urls:
    sm.append(f"<url><loc>{BASE}{u}</loc><lastmod>{d}</lastmod></url>")
sm.append("</urlset>")
open(os.path.join(ROOT, "sitemap.xml"), "w").write("\n".join(sm) + "\n")
print(f"Built {len(pub)} post pages + sitemap ({len(urls)} urls)")
