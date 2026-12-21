/* JAADUGAR — app.js
   Vanilla JS, no dependencies. Static site: content lives in
   <root>content/posts.json + <root>content/categories.json where
   <root> is body[data-root] ("./", "../", "../../", ...).
   Everything is guarded by element presence, so the same file runs
   on home, listing, category, search, saved and post pages. */
(function () {
  "use strict";

  /* ---------- theme: apply as early as possible ----------
     build.py also inlines this init in <head>; repeating it here keeps
     the toggle correct even on pages without the inline snippet. */
  var THEME_KEY = "jaadugar-theme";
  /* Captured now: document.currentScript is null later in init().
     Used as a fallback to locate the site root for the service worker. */
  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || "";
  function storeGet(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function storeSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
  }
  function storeRaw(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function preferredTheme() {
    var saved = storeRaw(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
    return (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches)
      ? "dark" : "light";
  }
  function applyTheme(theme) {
    var t = theme === "dark" ? "dark" : "light";
    var html = document.documentElement;
    html.setAttribute("data-theme", t);
    html.classList.toggle("dark", t === "dark");
    html.classList.toggle("light", t === "light");
    html.style.colorScheme = t;
    if (document.body) {
      document.body.setAttribute("data-theme", t);
      document.body.classList.toggle("dark", t === "dark");
      document.body.classList.toggle("light", t === "light");
    }
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
      btn.setAttribute("aria-label", t === "dark" ? "Light theme karo" : "Dark theme karo");
      btn.setAttribute("title", t === "dark" ? "Light theme" : "Dark theme");
      /* Only swap the glyph on icon-only buttons; leave labelled ones alone. */
      if (btn.textContent.trim().length <= 3) btn.textContent = t === "dark" ? "☀️" : "🌙";
    });
    return t;
  }
  var currentTheme = applyTheme(preferredTheme());

  /* ---------- small helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function asArray(v) { return Array.isArray(v) ? v : (v == null || v === "" ? [] : [v]); }
  function dedupe(list) {
    var seen = {}, out = [];
    list.forEach(function (x) { if (x && !seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }

  var root = "./";
  var state = { posts: [], categories: [], loaded: false, loadError: false };

  var TYPE_DIR = {
    story: "stories", comic: "comics", video: "videos", reel: "videos",
    article: "articles", announcement: "announcements", gallery: "gallery",
    quote: "posts", tool: "tools", collection: "collections"
  };
  var TYPE_LABEL = {
    story: "✍️ Kahani", comic: "📚 Comic", video: "🎬 Video", reel: "🎬 Reel",
    article: "📰 Article", announcement: "📢 Announcement", gallery: "🖼️ Gallery",
    quote: "💬 Quote", tool: "🛠️ Tool", collection: "🗂️ Collection"
  };
  var READ_LABEL = {
    story: "Kahani Padho →", comic: "Comic Padho →", video: "Video Dekho →",
    reel: "Reel Dekho →", article: "Article Padho →", announcement: "Update Padho →",
    gallery: "Gallery Dekho →", quote: "Padho →", tool: "Tool Kholo →",
    collection: "Collection Dekho →"
  };

  function assetUrl(path) {
    if (!path) return "";
    path = String(path);
    if (/^(https?:)?\/\//i.test(path) || path.charAt(0) === "/" || /^data:/i.test(path)) return path;
    return root + path.replace(/^\.\//, "");
  }
  function postUrl(p) {
    return root + (TYPE_DIR[p.type] || "posts") + "/" + encodeURIComponent(p.slug) + "/";
  }
  function absUrl(url) {
    try { return new URL(url, location.href).href; } catch (e) { return url; }
  }
  function catOf(slug) {
    return state.categories.find(function (c) { return c.slug === slug; }) || null;
  }
  function catName(slug) {
    var c = catOf(slug);
    return c ? ((c.emoji ? c.emoji + " " : "") + c.name) : (slug || "");
  }
  function fmtDate(d) {
    if (!d) return "";
    var date = new Date(String(d).length <= 10 ? d + "T00:00:00" : d);
    if (isNaN(date)) return String(d);
    try {
      return date.toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return String(d); }
  }
  function byDateDesc(a, b) { return String(b.date || "").localeCompare(String(a.date || "")); }
  function published() {
    return state.posts.filter(function (p) { return !p.status || p.status === "published"; });
  }
  function isReel(p) {
    return p.type === "reel" || asArray(p.tags).some(function (t) {
      return /^(reel|reels)$/i.test(String(t));
    });
  }
  function matchesType(p, type) {
    if (!type) return true;
    if (type === "reel") return isReel(p);
    if (type === "video") return p.type === "video" || p.type === "reel";
    return p.type === type;
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    /* Minimal inline positioning so the toast works even if the
       stylesheet has no .toast rules yet; colours use theme vars. */
    el.style.cssText = "position:fixed;left:50%;bottom:26px;transform:translate(-50%,16px);" +
      "z-index:200;max-width:min(92vw,480px);padding:12px 22px;border-radius:999px;" +
      "background:var(--text,#121723);color:var(--bg,#faf6ea);font-weight:700;font-size:15px;" +
      "text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.28);opacity:0;pointer-events:none;" +
      "transition:opacity .25s,transform .25s";
    requestAnimationFrame(function () {
      el.style.opacity = "1";
      el.style.transform = "translate(-50%,0)";
      el.classList.add("show");
    });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.style.opacity = "0";
      el.style.transform = "translate(-50%,16px)";
      el.classList.remove("show");
    }, 2600);
  }

  /* ---------- bookmarks / history / recent searches ---------- */
  var BOOKMARK_KEY = "jaadugar-bookmarks";
  var HISTORY_KEY = "jaadugar-history";
  var RECENT_KEY = "jaadugar-recent-searches";

  function getBookmarks() { return asArray(storeGet(BOOKMARK_KEY, [])).filter(Boolean); }
  function isBookmarked(slug) { return getBookmarks().indexOf(slug) > -1; }
  function toggleBookmark(slug) {
    var list = getBookmarks(), i = list.indexOf(slug), added;
    if (i > -1) { list.splice(i, 1); added = false; }
    else { list.unshift(slug); added = true; }
    storeSet(BOOKMARK_KEY, list);
    syncBookmarkButtons(slug);
    toast(added ? "🔖 Saved! Baad mein Saved page par milega." : "Bookmark hata diya.");
    if (document.getElementById("savedGrid") && state.loaded) renderSaved();
    return added;
  }
  function syncBookmarkButtons(slug) {
    var saved = isBookmarked(slug);
    $$("[data-bookmark]").forEach(function (btn) {
      if ((btn.getAttribute("data-bookmark") || currentSlug()) !== slug) return;
      btn.setAttribute("aria-pressed", saved ? "true" : "false");
      btn.classList.toggle("saved", saved);
      btn.setAttribute("title", saved ? "Saved hai — hatane ke liye dabao" : "Save karo");
      var label = btn.querySelector("[data-bookmark-label]");
      if (label) label.textContent = saved ? "Saved" : "Save";
      var icon = btn.querySelector("[data-bookmark-icon]");
      if (icon) icon.textContent = saved ? "✅" : "🔖";
    });
  }
  function syncAllBookmarkButtons() {
    $$("[data-bookmark]").forEach(function (btn) {
      syncBookmarkButtons(btn.getAttribute("data-bookmark") || currentSlug());
    });
  }
  function currentSlug() {
    return (document.body && document.body.getAttribute("data-post-slug")) || "";
  }
  function getHistory() { return asArray(storeGet(HISTORY_KEY, [])).filter(Boolean); }
  function recordHistory() {
    var slug = currentSlug();
    if (!slug) return;
    var list = getHistory().filter(function (s) { return s !== slug; });
    list.unshift(slug);
    storeSet(HISTORY_KEY, list.slice(0, 30));
  }
  function getRecentSearches() { return asArray(storeGet(RECENT_KEY, [])).filter(Boolean); }
  function saveRecentSearch(q) {
    q = String(q || "").trim();
    if (q.length < 2) return;
    var list = getRecentSearches().filter(function (s) {
      return s.toLowerCase() !== q.toLowerCase();
    });
    list.unshift(q);
    storeSet(RECENT_KEY, list.slice(0, 8));
    renderRecentSearches();
  }

  /* ---------- cards ---------- */
  function highlight(text, query) {
    var out = esc(text);
    var terms = String(query || "").trim().toLowerCase().split(/\s+/)
      .filter(function (t) { return t.length > 1; })
      .sort(function (a, b) { return b.length - a.length; });
    if (!terms.length) return out;
    var re = new RegExp("(" + terms.map(function (t) { return escRe(esc(t)); }).join("|") + ")", "gi");
    return out.replace(re, "<mark>$1</mark>");
  }
  function coverHTML(p, cls) {
    if (p.cover) {
      return '<img class="' + (cls || "cover") + '" loading="lazy" src="' + esc(assetUrl(p.cover)) +
        '" alt="' + esc(p.coverAlt || p.title) + '">';
    }
    return '<div class="' + (cls || "cover") + ' cover-fallback" aria-hidden="true">' +
      esc(p.emoji || "✨") + "</div>";
  }
  function metaHTML(p) {
    return '<div class="meta">' +
      (p.author ? "<span>✍️ " + esc(p.author) + "</span>" : "") +
      (p.date ? "<span>📅 " + esc(fmtDate(p.date)) + "</span>" : "") +
      (p.readingTime ? "<span>⏱️ " + esc(p.readingTime) + "</span>" : "") +
      "</div>";
  }
  function actionsHTML(p) {
    var saved = isBookmarked(p.slug);
    return '<div class="card-actions">' +
      '<a class="read" href="' + esc(postUrl(p)) + '">' + esc(READ_LABEL[p.type] || "Padho →") + "</a>" +
      '<button type="button" class="mini-btn bookmark-btn' + (saved ? " saved" : "") +
        '" data-bookmark="' + esc(p.slug) + '" aria-pressed="' + saved +
        '" aria-label="' + esc(p.title) + ' ko save karo" title="' +
        (saved ? "Saved hai — hatane ke liye dabao" : "Save karo") + '">' +
        '<span data-bookmark-icon aria-hidden="true">' + (saved ? "✅" : "🔖") + "</span> " +
        '<span data-bookmark-label>' + (saved ? "Saved" : "Save") + "</span></button>" +
      '<button type="button" class="mini-btn share-btn" data-share-card="' + esc(p.slug) +
        '" aria-label="' + esc(p.title) + ' share karo" title="Share karo">' +
        '<span aria-hidden="true">↗</span> <span>Share</span></button>' +
      "</div>";
  }
  function card(p, opts) {
    opts = opts || {};
    var q = opts.query || "";
    return '<article class="card" data-slug="' + esc(p.slug) + '" data-type="' + esc(p.type) + '">' +
      '<a class="card-cover" href="' + esc(postUrl(p)) + '" aria-label="' + esc(p.title) + '">' +
        coverHTML(p) + "</a>" +
      '<div class="card-body">' +
        '<div class="card-chips"><span class="chip chip-type">' + esc(TYPE_LABEL[p.type] || p.type) + "</span>" +
        (p.category ? '<span class="chip">' + esc(catName(p.category)) + "</span>" : "") + "</div>" +
        '<h3><a href="' + esc(postUrl(p)) + '">' + esc(p.emoji ? p.emoji + " " : "") +
          highlight(p.title, q) + "</a></h3>" +
        (p.description ? "<p>" + highlight(p.description, q) + "</p>" : "") +
        metaHTML(p) + actionsHTML(p) +
      "</div></article>";
  }
  function emptyHTML(msg) { return '<div class="empty">' + esc(msg) + "</div>"; }
  function renderInto(id, posts, emptyMsg, opts) {
    var el = document.getElementById(id);
    if (!el) return false;
    el.innerHTML = posts.length
      ? posts.map(function (p) { return card(p, opts); }).join("")
      : emptyHTML(emptyMsg || "Abhi yahan kuch nahi hai — jald aayega! ✨");
    return true;
  }
  function rowLimit(id, fallback) {
    var el = document.getElementById(id);
    var n = el ? parseInt(el.getAttribute("data-limit"), 10) : NaN;
    return isNaN(n) || n < 1 ? fallback : n;
  }
  function renderRow(id, posts, emptyMsg) {
    if (!document.getElementById(id)) return;
    renderInto(id, posts.slice(0, rowLimit(id, 6)), emptyMsg);
  }

  /* ---------- home sections ---------- */
  function heroPost(pub) {
    var feat = pub.filter(function (p) { return p.featured; });
    return feat.find(function (p) { return p.type === "story" || p.type === "comic"; }) ||
      feat[0] || pub[0] || null;
  }
  function renderHome() {
    var pub = published().slice().sort(byDateDesc);
    var hero = heroPost(pub);
    var heroEl = document.getElementById("featured");
    if (heroEl) {
      if (hero) {
        var chip = hero.featured ? "⭐ Featured" : "🆕 Latest";
        heroEl.innerHTML =
          '<div class="featured-card">' +
          '<a href="' + esc(postUrl(hero)) + '" aria-label="' + esc(hero.title) + '">' +
            coverHTML(hero, "cover") + "</a>" +
          '<div class="card-body">' +
            '<div class="card-chips"><span class="chip">' + chip + "</span>" +
            '<span class="chip chip-type">' + esc(TYPE_LABEL[hero.type] || hero.type) + "</span>" +
            (hero.category ? '<span class="chip">' + esc(catName(hero.category)) + "</span>" : "") + "</div>" +
            "<h3>" + esc(hero.emoji ? hero.emoji + " " : "") + esc(hero.title) + "</h3>" +
            "<p>" + esc(hero.subtitle || hero.description || "") + "</p>" +
            metaHTML(hero) +
            '<p><a class="btn gold" href="' + esc(postUrl(hero)) + '">' +
              esc(READ_LABEL[hero.type] || "Abhi Padho →") + "</a></p>" +
            actionsHTML(hero) +
          "</div></div>";
      } else {
        heroEl.innerHTML = emptyHTML("Abhi koi post nahi hai — pehli kahani jald aa rahi hai! ✨");
      }
    }
    var rest = pub.filter(function (p) { return !hero || p.slug !== hero.slug; });
    var featRest = rest.filter(function (p) { return p.featured; });

    renderInto("feed", pub.slice(0, rowLimit("feed", 9)),
      "Abhi koi post nahi hai — jald aayega! ✨");
    /* Trending = featured first, then sabse naye. Koi fake views nahi. */
    renderRow("trendingRow", dedupePosts(featRest.concat(rest)),
      "Abhi trending mein kuch nahi hai — naye posts jald aayenge! 🔥");
    renderRow("editorPicks", featRest,
      "Editor's picks jald aa rahe hain — tab tak latest feed dekho! ⭐");
    renderRow("storiesRow", pub.filter(function (p) { return p.type === "story"; }),
      "✍️ Kahaniyan jald aa rahi hain!");
    renderRow("comicsRow", pub.filter(function (p) { return p.type === "comic"; }),
      "📚 Comics jald aa rahi hain!");
    renderRow("articlesRow", pub.filter(function (p) { return p.type === "article"; }),
      "📰 Articles jald aa rahe hain!");
    renderRow("galleryRow", pub.filter(function (p) { return p.type === "gallery"; }),
      "🖼️ Gallery jald aa rahi hai — photos yahin dikhengi.");
    renderRow("videosRow", pub.filter(function (p) { return matchesType(p, "video"); }),
      "🎬 Videos jald aa rahe hain!");
    renderRow("reelsRow", pub.filter(isReel),
      "🎬 Reels jald aa rahi hain — Instagram @jaadugar_41 par dekho!");
    renderRow("announcementsRow", pub.filter(function (p) { return p.type === "announcement"; }),
      "📢 Abhi koi announcement nahi hai.");
    renderRow("toolsRow", pub.filter(function (p) { return p.type === "tool"; }),
      "🛠️ Tools jald aa rahe hain — Jaadugar ke banaye tools yahin milenge.");
    renderRow("collectionsRow", pub.filter(function (p) { return p.type === "collection"; }),
      "🗂️ Collections jald aa rahe hain!");
    renderRow("recommendedRow", recommended(pub, hero),
      "⭐ Kuch posts padho ya save karo — phir tumhare liye recommendations yahin aayengi.");
    renderCategoryGrid(pub);
    renderCollectionItems(pub);
    renderRelated(pub);
  }
  function dedupePosts(posts) {
    var seen = {}, out = [];
    posts.forEach(function (p) { if (p && !seen[p.slug]) { seen[p.slug] = 1; out.push(p); } });
    return out;
  }
  function recommended(pub, hero) {
    var signalSlugs = dedupe(getBookmarks().concat(getHistory()));
    var bySlug = {};
    pub.forEach(function (p) { bySlug[p.slug] = p; });
    var tagScore = {}, catScore = {}, typeScore = {};
    signalSlugs.forEach(function (slug) {
      var p = bySlug[slug];
      if (!p) return;
      asArray(p.tags).forEach(function (t) { tagScore[t] = (tagScore[t] || 0) + 3; });
      if (p.category) catScore[p.category] = (catScore[p.category] || 0) + 2;
      if (p.type) typeScore[p.type] = (typeScore[p.type] || 0) + 1;
    });
    var scored = pub
      .filter(function (p) { return signalSlugs.indexOf(p.slug) === -1; })
      .map(function (p) {
        var score = (catScore[p.category] || 0) + (typeScore[p.type] || 0);
        asArray(p.tags).forEach(function (t) { score += tagScore[t] || 0; });
        return { p: p, score: score };
      })
      .filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score || byDateDesc(a.p, b.p); })
      .map(function (x) { return x.p; });
    if (scored.length) return scored;
    /* No signal yet: featured (hero ke bina), phir naye posts. */
    var rest = pub.filter(function (p) { return !hero || p.slug !== hero.slug; });
    return dedupePosts(rest.filter(function (p) { return p.featured; }).concat(rest));
  }
  function renderCategoryGrid(pub) {
    var cg = document.getElementById("categoryGrid");
    if (!cg) return;
    if (!state.categories.length) {
      cg.innerHTML = emptyHTML("🗂️ Categories jald aa rahi hain!");
      return;
    }
    cg.innerHTML = state.categories.map(function (c) {
      var n = pub.filter(function (p) { return p.category === c.slug; }).length;
      return '<a class="cat" href="' + esc(root + "categories/?c=" + encodeURIComponent(c.slug)) + '">' +
        '<div class="e" aria-hidden="true">' + esc(c.emoji || "🗂️") + "</div>" +
        "<h3>" + esc(c.name) + "</h3>" +
        (c.description ? "<p>" + esc(c.description) + "</p>" : "") +
        "<p>" + n + " post" + (n === 1 ? "" : "s") + "</p></a>";
    }).join("");
  }
  /* Optional containers a post page may provide. */
  function renderCollectionItems(pub) {
    var el = document.getElementById("collectionItems") || document.getElementById("collectionGrid");
    if (!el) return;
    var slug = currentSlug() || el.getAttribute("data-collection");
    var post = pub.find(function (p) { return p.slug === slug; });
    var items = post ? asArray(post.items) : [];
    var list = items.map(function (s) {
      return pub.find(function (p) { return p.slug === s; });
    }).filter(Boolean);
    el.innerHTML = list.length ? list.map(function (p) { return card(p); }).join("")
      : emptyHTML("🗂️ Is collection mein abhi kuch nahi hai — jald aayega!");
  }
  function renderRelated(pub) {
    var el = document.getElementById("relatedRow") || document.getElementById("relatedGrid");
    if (!el) return;
    var slug = currentSlug();
    var post = pub.find(function (p) { return p.slug === slug; });
    if (!post) { el.innerHTML = ""; return; }
    var tags = asArray(post.tags);
    var rel = pub.filter(function (p) {
      return p.slug !== slug && (p.category === post.category ||
        asArray(p.tags).some(function (t) { return tags.indexOf(t) > -1; }));
    }).sort(byDateDesc);
    if (rel.length < 3) {
      rel = dedupePosts(rel.concat(pub.filter(function (p) { return p.slug !== slug; })
        .sort(byDateDesc)));
    }
    el.innerHTML = rel.slice(0, rowLimit(el.id, 3))
      .map(function (p) { return card(p); }).join("") ||
      emptyHTML("Abhi related posts nahi hain.");
  }

  /* ---------- listing pages ---------- */
  var LISTING_TYPES = {
    explore: null, all: null,
    articles: "article", article: "article",
    stories: "story", story: "story",
    comics: "comic", comic: "comic",
    gallery: "gallery",
    videos: "video", video: "video",
    reels: "reel", reel: "reel",
    collections: "collection", collection: "collection",
    announcements: "announcement", announcement: "announcement",
    tools: "tool", tool: "tool",
    quotes: "quote", quote: "quote"
  };
  function renderListing() {
    var grid = document.getElementById("listingGrid");
    if (!grid) return;
    var kind = (grid.getAttribute("data-listing") || "explore").toLowerCase();
    var baseType = Object.prototype.hasOwnProperty.call(LISTING_TYPES, kind)
      ? LISTING_TYPES[kind] : null;
    var pub = published().slice().sort(byDateDesc);
    var base = baseType ? pub.filter(function (p) { return matchesType(p, baseType); }) : pub;

    var params = new URLSearchParams(location.search);
    var active = {
      type: params.get("type") || "",
      category: params.get("c") || params.get("category") || "",
      tag: params.get("tag") || ""
    };
    var sortEl = document.getElementById("listingSort");
    var filtersEl = document.getElementById("listingFilters");

    function countWhere(fn) { return base.filter(fn).length; }
    function filterBtn(kindName, value, label, count) {
      var on = active[kindName] === value;
      return '<button type="button" class="filter' + (on ? " active" : "") +
        '" data-filter-kind="' + esc(kindName) + '" data-filter-value="' + esc(value) +
        '" aria-pressed="' + on + '">' + esc(label) +
        (count != null ? " (" + count + ")" : "") + "</button>";
    }
    function buildFilters() {
      if (!filtersEl) return;
      var types = dedupe(base.map(function (p) { return p.type; }));
      var cats = state.categories.filter(function (c) {
        return base.some(function (p) { return p.category === c.slug; });
      });
      var tagCount = {};
      base.forEach(function (p) {
        asArray(p.tags).forEach(function (t) { tagCount[t] = (tagCount[t] || 0) + 1; });
      });
      var tags = Object.keys(tagCount)
        .sort(function (a, b) { return tagCount[b] - tagCount[a] || a.localeCompare(b); })
        .slice(0, 24);
      var anyActive = active.type || active.category || active.tag;
      var html = '<button type="button" class="filter' + (!anyActive ? " active" : "") +
        '" data-filter-kind="all" data-filter-value="" aria-pressed="' + !anyActive +
        '">Sab (' + base.length + ")</button>";
      if (types.length > 1 || !baseType) {
        html += '<span class="filter-group-label">Type:</span>' + types.map(function (t) {
          return filterBtn("type", t, TYPE_LABEL[t] || t,
            countWhere(function (p) { return matchesType(p, t); }));
        }).join("");
      }
      if (cats.length) {
        html += '<span class="filter-group-label">Category:</span>' + cats.map(function (c) {
          return filterBtn("category", c.slug, (c.emoji ? c.emoji + " " : "") + c.name,
            countWhere(function (p) { return p.category === c.slug; }));
        }).join("");
      }
      if (tags.length) {
        html += '<span class="filter-group-label">Tags:</span>' + tags.map(function (t) {
          return filterBtn("tag", t, "#" + t, tagCount[t]);
        }).join("");
      }
      filtersEl.innerHTML = html;
    }
    function draw() {
      var list = base.filter(function (p) {
        return matchesType(p, active.type) &&
          (!active.category || p.category === active.category) &&
          (!active.tag || asArray(p.tags).indexOf(active.tag) > -1);
      });
      var sort = sortEl ? sortEl.value : "new";
      if (sort === "old" || sort === "oldest") list.sort(function (a, b) { return -byDateDesc(a, b); });
      else if (sort === "title" || sort === "az") {
        list.sort(function (a, b) { return String(a.title).localeCompare(String(b.title), "hi"); });
      } else list.sort(byDateDesc);
      grid.innerHTML = list.length ? list.map(function (p) { return card(p); }).join("")
        : emptyHTML("😕 Is filter mein kuch nahi mila — doosra filter try karo.");
      var countEl = document.getElementById("listingCount");
      if (countEl) countEl.textContent = list.length + " post" + (list.length === 1 ? "" : "s");
      buildFilters();
    }
    if (filtersEl) {
      filtersEl.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-filter-kind]");
        if (!btn) return;
        var k = btn.getAttribute("data-filter-kind");
        var v = btn.getAttribute("data-filter-value") || "";
        if (k === "all") active = { type: "", category: "", tag: "" };
        else active[k] = active[k] === v ? "" : v; /* dobara dabao = filter hatao */
        draw();
      });
    }
    if (sortEl) sortEl.addEventListener("change", draw);
    draw();
  }

  /* ---------- categories page ---------- */
  function renderCategoryPage() {
    var el = document.getElementById("categoryPosts");
    if (!el) return;
    var pub = published().slice().sort(byDateDesc);
    var slug = new URLSearchParams(location.search).get("c") || "";
    if (slug && !catOf(slug)) slug = "";
    var filters = document.getElementById("filters");
    function draw() {
      var list = slug ? pub.filter(function (p) { return p.category === slug; }) : pub;
      var title = document.getElementById("categoryTitle");
      if (title) title.innerHTML = slug ? esc(catName(slug)) : "Sab <span>Categories</span>";
      var desc = document.getElementById("categoryDesc");
      if (desc) {
        var c = catOf(slug);
        desc.textContent = c && c.description ? c.description
          : "Comic, kahani, reels, gallery aur tools — sab categories ek jagah.";
      }
      var countEl = document.getElementById("categoryCount");
      if (countEl) countEl.textContent = list.length + " post" + (list.length === 1 ? "" : "s");
      renderInto("categoryPosts", list,
        "Is category mein abhi kuch nahi hai — jald aayega! ✨");
      if (filters) {
        $$("[data-cat]", filters).forEach(function (b) {
          var on = (b.getAttribute("data-cat") || "") === slug;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
      }
    }
    if (filters) {
      filters.innerHTML =
        '<button type="button" class="filter" data-cat="">Sab (' + pub.length + ")</button>" +
        state.categories.map(function (c) {
          var n = pub.filter(function (p) { return p.category === c.slug; }).length;
          return '<button type="button" class="filter" data-cat="' + esc(c.slug) + '">' +
            esc((c.emoji ? c.emoji + " " : "") + c.name) + " (" + n + ")</button>";
        }).join("");
      filters.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-cat]");
        if (!btn) return;
        slug = btn.getAttribute("data-cat") || "";
        try {
          history.replaceState(null, "", slug
            ? location.pathname + "?c=" + encodeURIComponent(slug)
            : location.pathname);
        } catch (err) { /* file:// etc. */ }
        draw();
      });
    }
    draw();
  }

  /* ---------- search ---------- */
  function searchPosts(query, type) {
    var q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    var words = q.split(/\s+/);
    return published().filter(function (p) { return matchesType(p, type || ""); })
      .map(function (p) {
        var fields = [
          { text: p.title, weight: 10 },
          { text: asArray(p.tags).join(" "), weight: 7 },
          { text: p.subtitle, weight: 6 },
          { text: catName(p.category) + " " + (TYPE_LABEL[p.type] || p.type), weight: 5 },
          { text: p.description, weight: 4 },
          { text: asArray(p.body).join(" "), weight: 2 },
          { text: asArray(p.episodes).map(function (e) {
              return (e.title || "") + " " + (e.desc || "");
            }).join(" "), weight: 2 }
        ].map(function (f) {
          return { text: String(f.text || "").toLowerCase(), weight: f.weight };
        });
        var score = 0;
        var allMatch = words.every(function (w) {
          var best = 0;
          fields.forEach(function (f) { if (f.text.indexOf(w) > -1) best = Math.max(best, f.weight); });
          score += best;
          return best > 0;
        });
        return allMatch ? { p: p, score: score } : null;
      })
      .filter(Boolean)
      .sort(function (a, b) { return b.score - a.score || byDateDesc(a.p, b.p); })
      .map(function (x) { return x.p; });
  }
  function suggestionData() {
    var tagCount = {};
    published().forEach(function (p) {
      asArray(p.tags).forEach(function (t) { tagCount[t] = (tagCount[t] || 0) + 1; });
    });
    var tags = Object.keys(tagCount)
      .sort(function (a, b) { return tagCount[b] - tagCount[a] || a.localeCompare(b); })
      .slice(0, 10);
    var titles = published().filter(function (p) { return p.featured; })
      .sort(byDateDesc).slice(0, 5).map(function (p) { return p.title; });
    return { tags: tags, titles: titles };
  }
  function suggestionsHTML(query) {
    var q = String(query || "").trim().toLowerCase();
    var data = suggestionData();
    var items = [];
    if (q) {
      data.tags.filter(function (t) { return t.toLowerCase().indexOf(q) > -1; })
        .forEach(function (t) { items.push({ label: "#" + t, value: t }); });
      published().filter(function (p) { return p.title.toLowerCase().indexOf(q) > -1; })
        .slice(0, 5)
        .forEach(function (p) { items.push({ label: (p.emoji ? p.emoji + " " : "") + p.title, value: p.title }); });
      items = items.slice(0, 8);
    } else {
      data.tags.forEach(function (t) { items.push({ label: "#" + t, value: t }); });
    }
    if (!items.length) return "";
    return '<div class="search-suggestions" aria-label="Suggestions">' +
      '<span class="filter-group-label">' + (q ? "Suggestions:" : "Popular tags:") + "</span>" +
      items.map(function (s) {
        return '<button type="button" class="filter suggestion" data-suggestion="' +
          esc(s.value) + '">' + esc(s.label) + "</button>";
      }).join("") + "</div>";
  }
  function renderRecentSearches() {
    var el = document.getElementById("recentSearches");
    if (!el) return;
    var list = getRecentSearches();
    el.innerHTML = list.length
      ? '<span class="filter-group-label">🕘 Recent searches:</span>' + list.map(function (q) {
          return '<button type="button" class="filter" data-suggestion="' + esc(q) + '">' +
            esc(q) + "</button>";
        }).join("") +
        '<button type="button" class="filter" data-clear-recent>Saaf karo ✕</button>'
      : "";
  }

  function initSearch() {
    var overlay = document.getElementById("searchOverlay");
    var input = document.getElementById("searchInput");
    var results = document.getElementById("searchResults");
    var pageInput = document.getElementById("searchPageInput");
    var pageResults = document.getElementById("searchPageResults");
    var typeSelect = document.getElementById("searchFilters");

    /* Type filter: <select> expected, but tolerate a button container. */
    var searchType = new URLSearchParams(location.search).get("type") || "";
    function setupTypeFilter() {
      if (!typeSelect || !state.loaded) return;
      var types = dedupe(published().map(function (p) { return p.type; }));
      if (typeSelect.tagName === "SELECT") {
        var current = typeSelect.value || searchType;
        typeSelect.innerHTML = '<option value="">Sab types</option>' + types.map(function (t) {
          return '<option value="' + esc(t) + '">' + esc(TYPE_LABEL[t] || t) + "</option>";
        }).join("");
        typeSelect.value = types.indexOf(current) > -1 ? current : "";
        searchType = typeSelect.value;
      } else {
        typeSelect.innerHTML =
          '<button type="button" class="filter' + (!searchType ? " active" : "") +
            '" data-search-type="">Sab types</button>' +
          types.map(function (t) {
            return '<button type="button" class="filter' + (searchType === t ? " active" : "") +
              '" data-search-type="' + esc(t) + '">' + esc(TYPE_LABEL[t] || t) + "</button>";
          }).join("");
      }
    }

    /* ----- search page ----- */
    var pageSuggest = document.getElementById("searchSuggestions");
    if (pageInput && !pageSuggest) {
      pageSuggest = document.createElement("div");
      pageSuggest.id = "searchSuggestions";
      if (pageInput.parentNode) pageInput.parentNode.insertBefore(pageSuggest, pageInput.nextSibling);
    }
    function drawPage() {
      if (!pageInput || !pageResults) return;
      var q = pageInput.value.trim();
      if (pageSuggest) pageSuggest.innerHTML = state.loaded ? suggestionsHTML(q) : "";
      renderRecentSearches();
      if (!state.loaded) {
        pageResults.innerHTML = state.loadError
          ? emptyHTML("⚠️ Content load nahi ho paya. Internet check karke page refresh karo.")
          : '<div class="skel"></div>';
        return;
      }
      if (!q) {
        pageResults.innerHTML = emptyHTML(
          "🔍 Upar search box mein likho — title, category ya tag. Jaise “kaala taala” ya “reel”.");
        var c0 = document.getElementById("searchCount");
        if (c0) c0.textContent = "";
        return;
      }
      var found = searchPosts(q, searchType);
      pageResults.innerHTML = found.length
        ? found.map(function (p) { return card(p, { query: q }); }).join("")
        : emptyHTML("😕 “" + q + "” ke liye kuch nahi mila. Kuch aur try karo — jaise “kaala taala” ya “reel”.");
      var countEl = document.getElementById("searchCount");
      if (countEl) {
        countEl.textContent = found.length
          ? found.length + " result" + (found.length === 1 ? "" : "s") + " mile"
          : "";
      }
    }
    if (pageInput) {
      pageInput.value = new URLSearchParams(location.search).get("q") || pageInput.value || "";
      pageInput.addEventListener("input", drawPage);
      pageInput.addEventListener("change", function () { saveRecentSearch(pageInput.value); });
      pageInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); saveRecentSearch(pageInput.value); drawPage(); }
      });
      var form = pageInput.closest("form");
      if (form) form.addEventListener("submit", function (e) {
        e.preventDefault(); saveRecentSearch(pageInput.value); drawPage();
      });
      if (pageResults) pageResults.addEventListener("click", function (e) {
        if (e.target.closest("a")) saveRecentSearch(pageInput.value);
      });
    }
    if (typeSelect) {
      typeSelect.addEventListener("change", function () {
        if (typeSelect.tagName === "SELECT") searchType = typeSelect.value;
        drawPage();
      });
      typeSelect.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-search-type]");
        if (!btn) return;
        searchType = btn.getAttribute("data-search-type") || "";
        setupTypeFilter();
        drawPage();
      });
    }

    /* ----- overlay ----- */
    var overlaySuggest = document.getElementById("searchOverlaySuggestions");
    if (overlay && input && !overlaySuggest) {
      overlaySuggest = document.createElement("div");
      overlaySuggest.id = "searchOverlaySuggestions";
      if (results && results.parentNode) results.parentNode.insertBefore(overlaySuggest, results);
    }
    var lastFocus = null;
    function drawOverlay() {
      if (!input || !results) return;
      var q = input.value.trim();
      if (overlaySuggest) overlaySuggest.innerHTML = state.loaded ? suggestionsHTML(q) : "";
      if (!state.loaded) {
        results.innerHTML = state.loadError
          ? emptyHTML("⚠️ Content load nahi ho paya. Page refresh karo.")
          : '<div class="empty">Load ho raha hai…</div>';
        return;
      }
      if (!q) {
        var recent = getRecentSearches();
        results.innerHTML = recent.length
          ? '<div class="search-suggestions"><span class="filter-group-label">🕘 Recent:</span>' +
            recent.map(function (r) {
              return '<button type="button" class="filter" data-suggestion="' + esc(r) + '">' +
                esc(r) + "</button>";
            }).join("") + "</div>"
          : "";
        return;
      }
      var found = searchPosts(q, "").slice(0, 10);
      results.innerHTML = found.length ? found.map(function (p) {
        return '<a href="' + esc(postUrl(p)) + '"><small>' +
          esc((TYPE_LABEL[p.type] || p.type) + (p.category ? " • " + catName(p.category) : "")) +
          "</small><div><strong>" + esc(p.emoji ? p.emoji + " " : "") + highlight(p.title, q) +
          "</strong></div><div>" + highlight(p.description || "", q) + "</div></a>";
      }).join("")
        : emptyHTML("😕 “" + q + "” ke liye kuch nahi mila. Kuch aur try karo — jaise “kaala taala” ya “reel”.");
    }
    function openSearch() {
      if (!overlay) { location.href = root + "search/"; return; }
      lastFocus = document.activeElement;
      overlay.hidden = false;
      document.body.style.overflow = "hidden";
      drawOverlay();
      if (input) { input.focus(); input.select(); }
    }
    function closeSearch() {
      if (!overlay || overlay.hidden) return;
      overlay.hidden = true;
      document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    if (input) {
      input.addEventListener("input", drawOverlay);
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          var q = input.value.trim();
          if (!q) return;
          saveRecentSearch(q);
          location.href = root + "search/?q=" + encodeURIComponent(q);
        }
      });
      if (results) results.addEventListener("click", function (e) {
        if (e.target.closest("a")) saveRecentSearch(input.value);
      });
    }
    var closeBtn = document.getElementById("searchClose");
    if (closeBtn) closeBtn.addEventListener("click", closeSearch);
    if (overlay) overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closeSearch();
    });

    /* Suggestion / recent chips work in both overlay and page. */
    document.addEventListener("click", function (e) {
      var clear = e.target.closest("[data-clear-recent]");
      if (clear) {
        storeSet(RECENT_KEY, []);
        renderRecentSearches();
        drawOverlay();
        return;
      }
      var chip = e.target.closest("[data-suggestion]");
      if (!chip) return;
      var value = chip.getAttribute("data-suggestion") || "";
      if (overlay && !overlay.hidden && input) {
        input.value = value;
        drawOverlay();
        input.focus();
      } else if (pageInput) {
        pageInput.value = value;
        saveRecentSearch(value);
        drawPage();
        pageInput.focus();
      }
    });

    document.addEventListener("keydown", function (e) {
      var typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName || "");
      if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        openSearch();
      } else if (e.key === "Escape") {
        closeSearch();
      }
    });

    /* Called again after content loads so filters/results fill in. */
    initSearch.refresh = function () { setupTypeFilter(); drawPage(); drawOverlay(); };
    setupTypeFilter();
    drawPage();
    renderRecentSearches();
    return { open: openSearch, close: closeSearch };
  }

  /* ---------- saved + history page ---------- */
  function renderSaved() {
    var pub = published();
    var bySlug = {};
    pub.forEach(function (p) { bySlug[p.slug] = p; });
    var savedEl = document.getElementById("savedGrid");
    if (savedEl) {
      var saved = getBookmarks().map(function (s) { return bySlug[s]; }).filter(Boolean);
      savedEl.innerHTML = saved.length ? saved.map(function (p) { return card(p); }).join("")
        : emptyHTML("🔖 Abhi kuch save nahi kiya. Kisi post par “Save” dabao — woh yahin milega.");
      var sc = document.getElementById("savedCount");
      if (sc) sc.textContent = saved.length + " saved post" + (saved.length === 1 ? "" : "s");
    }
    var histEl = document.getElementById("historyGrid");
    if (histEl) {
      var hist = getHistory().map(function (s) { return bySlug[s]; }).filter(Boolean);
      histEl.innerHTML = hist.length ? hist.map(function (p) { return card(p); }).join("")
        : emptyHTML("🕘 Abhi kuch padha nahi hai. Jo padhoge, woh yahin dikhega.");
      var hc = document.getElementById("historyCount");
      if (hc) hc.textContent = hist.length + " post" + (hist.length === 1 ? "" : "s");
    }
  }

  /* ---------- comic / gallery reader ---------- */
  var READER_KEY = "jaadugar-reader-positions";
  var reader = {
    pages: [], index: 0, zoom: 1, title: "", mode: "comic",
    episodes: [], epIndex: -1, returnFocus: null
  };
  function normalizePages(list, fallbackAlt) {
    return asArray(list).map(function (item, i) {
      if (item && typeof item === "object") {
        return {
          src: item.src || item.url || item.image || "",
          alt: item.alt || item.caption || (fallbackAlt + " " + (i + 1)),
          caption: item.caption || ""
        };
      }
      return { src: String(item || ""), alt: fallbackAlt + " " + (i + 1), caption: "" };
    }).filter(function (p) { return p.src; });
  }
  function readerPositions() { return storeGet(READER_KEY, {}) || {}; }
  function saveReaderPosition() {
    if (!reader.title || !reader.pages.length) return;
    var all = readerPositions();
    all[reader.title] = { page: reader.index, episode: reader.epIndex, at: Date.now() };
    storeSet(READER_KEY, all);
  }
  function savedPageFor(title, total) {
    var pos = readerPositions()[title];
    if (!pos || typeof pos.page !== "number") return 0;
    return Math.min(Math.max(0, pos.page), Math.max(0, total - 1));
  }
  function readerEls() {
    return {
      box: document.getElementById("reader"),
      title: document.getElementById("readerTitle"),
      body: document.getElementById("readerBody"),
      pageNo: document.getElementById("pageNo"),
      caption: document.getElementById("readerCaption"),
      progress: document.getElementById("readerProgress"),
      prev: document.getElementById("prevPage"),
      next: document.getElementById("nextPage"),
      prevEp: document.getElementById("prevEp"),
      nextEp: document.getElementById("nextEp")
    };
  }
  function drawReader() {
    var els = readerEls();
    if (!els.box || !els.body) return;
    if (els.title) els.title.textContent = reader.title;
    var total = reader.pages.length;
    if (!total) {
      els.body.innerHTML = '<div class="empty">📚 Is part ki comic pages abhi taiyaar ho rahe hain.<br>' +
        'Kahani padhni hai to story page dekho, aur nayi comic ke liye Instagram ' +
        '<a class="read" href="https://instagram.com/jaadugar_41" target="_blank" rel="noopener">@jaadugar_41</a> follow karo.</div>';
      if (els.pageNo) els.pageNo.textContent = "";
      if (els.caption) els.caption.textContent = "";
    } else {
      var page = reader.pages[reader.index];
      els.body.innerHTML = '<img loading="lazy" src="' + esc(assetUrl(page.src)) +
        '" alt="' + esc(page.alt) + '" style="transform:scale(' + reader.zoom + ')">' +
        (page.caption && !els.caption
          ? '<p class="reader-caption">' + esc(page.caption) + "</p>" : "");
      if (els.caption) els.caption.textContent = page.caption || "";
      if (els.pageNo) {
        els.pageNo.textContent = (reader.mode === "gallery" ? "Photo " : "Page ") +
          (reader.index + 1) + " / " + total;
      }
    }
    if (els.progress) {
      els.progress.style.width = total ? ((reader.index + 1) / total * 100) + "%" : "0";
    }
    if (els.prev) els.prev.disabled = reader.index <= 0;
    if (els.next) els.next.disabled = reader.index >= total - 1;
    var hasEps = reader.episodes.length > 1 && reader.epIndex > -1;
    [els.prevEp, els.nextEp].forEach(function (btn) {
      if (!btn) return;
      btn.hidden = !hasEps;
      btn.disabled = !hasEps;
    });
    if (hasEps) {
      if (els.prevEp) els.prevEp.disabled = reader.epIndex <= 0;
      if (els.nextEp) els.nextEp.disabled = reader.epIndex >= reader.episodes.length - 1;
    }
    saveReaderPosition();
  }
  function openReader(opts) {
    var els = readerEls();
    if (!els.box) return;
    reader.mode = opts.mode || "comic";
    reader.episodes = opts.episodes || [];
    reader.epIndex = typeof opts.epIndex === "number" ? opts.epIndex : -1;
    reader.title = opts.title || "";
    reader.pages = normalizePages(opts.pages,
      reader.mode === "gallery" ? "Photo" : "Comic page");
    reader.zoom = 1;
    reader.index = typeof opts.startIndex === "number"
      ? Math.min(Math.max(0, opts.startIndex), Math.max(0, reader.pages.length - 1))
      : savedPageFor(reader.title, reader.pages.length);
    reader.returnFocus = document.activeElement;
    els.box.hidden = false;
    els.box.removeAttribute("aria-hidden");
    document.body.style.overflow = "hidden";
    drawReader();
    if (reader.index > 0 && reader.pages.length > 1) {
      toast("📖 Wahin se shuru jahan chhoda tha — Page " + (reader.index + 1));
    }
    var close = document.getElementById("closeReader");
    if (close) close.focus();
  }
  function closeReader() {
    var els = readerEls();
    if (!els.box || els.box.hidden) return;
    saveReaderPosition();
    els.box.hidden = true;
    els.box.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
    if (reader.returnFocus && reader.returnFocus.focus) reader.returnFocus.focus();
  }
  function readerGo(delta) {
    var next = reader.index + delta;
    if (next < 0 || next > reader.pages.length - 1) return;
    reader.index = next;
    reader.zoom = 1;
    drawReader();
  }
  function episodeGo(delta) {
    var next = reader.epIndex + delta;
    if (next < 0 || next >= reader.episodes.length) return;
    var ep = reader.episodes[next];
    reader.epIndex = next;
    reader.title = ep.title;
    reader.pages = normalizePages(ep.pages, "Comic page");
    reader.zoom = 1;
    reader.index = savedPageFor(reader.title, reader.pages.length);
    drawReader();
    toast("📚 " + ep.title);
  }
  function parseJSONAttr(el, attr) {
    try { return JSON.parse(el.getAttribute(attr) || "[]"); } catch (e) { return []; }
  }
  function episodesFromPost() {
    var slug = currentSlug();
    var post = published().find(function (p) { return p.slug === slug; });
    if (!post || !asArray(post.episodes).length) return [];
    return post.episodes.map(function (ep) {
      return {
        title: "Part " + ep.part + " — " + ep.title + (ep.year ? " (" + ep.year + ")" : ""),
        pages: ep.pages || []
      };
    });
  }
  function openComicFromButton(btn) {
    var buttons = $$("[data-comic-title]");
    var episodes = buttons.map(function (b) {
      return { title: b.getAttribute("data-comic-title") || "", pages: parseJSONAttr(b, "data-comic-pages") };
    });
    var epIndex = buttons.indexOf(btn);
    if (episodes.length <= 1) {
      var fromPost = episodesFromPost();
      if (fromPost.length > 1) {
        episodes = fromPost;
        var title = btn.getAttribute("data-comic-title") || "";
        epIndex = episodes.findIndex(function (e) { return e.title === title; });
        if (epIndex < 0) epIndex = 0;
      }
    }
    openReader({
      title: btn.getAttribute("data-comic-title") || "Comic",
      pages: parseJSONAttr(btn, "data-comic-pages"),
      episodes: episodes,
      epIndex: epIndex,
      mode: "comic"
    });
  }
  function openGalleryFrom(el, clickedImg) {
    var images = parseJSONAttr(el, "data-gallery");
    if (!images.length && el.getAttribute("data-gallery")) {
      /* Tolerate a single path instead of a JSON array. */
      var raw = el.getAttribute("data-gallery");
      if (!/^\s*\[/.test(raw)) images = [raw];
    }
    var start = parseInt(el.getAttribute("data-gallery-index"), 10);
    if (isNaN(start)) start = 0;
    if (clickedImg) {
      var imgs = $$("img", el);
      var idx = imgs.indexOf(clickedImg);
      if (idx > -1 && images.length) start = Math.min(idx, images.length - 1);
      if (!images.length) images = imgs.map(function (im) {
        return { src: im.getAttribute("src"), alt: im.getAttribute("alt") || "" };
      });
    }
    if (!images.length) return;
    openReader({
      title: el.getAttribute("data-gallery-title") || el.getAttribute("data-title") ||
        (clickedImg && clickedImg.getAttribute("alt")) || "🖼️ Gallery",
      pages: images,
      startIndex: start,
      mode: "gallery"
    });
  }
  function initReader() {
    var els = readerEls();
    if (els.prev) els.prev.addEventListener("click", function () { readerGo(-1); });
    if (els.next) els.next.addEventListener("click", function () { readerGo(1); });
    if (els.prevEp) els.prevEp.addEventListener("click", function () { episodeGo(-1); });
    if (els.nextEp) els.nextEp.addEventListener("click", function () { episodeGo(1); });
    var close = document.getElementById("closeReader");
    if (close) close.addEventListener("click", closeReader);
    var zoomIn = document.getElementById("zoomIn");
    var zoomOut = document.getElementById("zoomOut");
    if (zoomIn) zoomIn.addEventListener("click", function () {
      reader.zoom = Math.min(3, reader.zoom + 0.25); drawReader();
    });
    if (zoomOut) zoomOut.addEventListener("click", function () {
      reader.zoom = Math.max(0.5, reader.zoom - 0.25); drawReader();
    });
    var full = document.getElementById("fullscreenBtn");
    if (full) full.addEventListener("click", function () {
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
      else if (els.box && els.box.requestFullscreen) {
        els.box.requestFullscreen().catch(function () { toast("Full screen nahi ho paya."); });
      }
    });
    if (els.box) els.box.addEventListener("click", function (e) {
      if (e.target === els.box) closeReader();
    });
    if (els.body) {
      /* Tap left/right half of the page image to turn pages (zoom=1 par). */
      els.body.addEventListener("click", function (e) {
        var img = e.target.closest("img");
        if (!img || reader.zoom !== 1) return;
        var rect = img.getBoundingClientRect();
        readerGo(e.clientX - rect.left > rect.width / 2 ? 1 : -1);
      });
      var touchX = null;
      els.body.addEventListener("touchstart", function (e) {
        touchX = e.changedTouches[0].clientX;
      }, { passive: true });
      els.body.addEventListener("touchend", function (e) {
        if (touchX == null) return;
        var dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 48) readerGo(dx < 0 ? 1 : -1);
        touchX = null;
      }, { passive: true });
    }
    document.addEventListener("keydown", function (e) {
      var box = document.getElementById("reader");
      if (!box || box.hidden) return;
      if (e.key === "Escape") closeReader();
      else if (e.key === "ArrowRight") readerGo(1);
      else if (e.key === "ArrowLeft") readerGo(-1);
      else if (e.key === "Home") { reader.index = 0; reader.zoom = 1; drawReader(); }
      else if (e.key === "End") {
        reader.index = Math.max(0, reader.pages.length - 1); reader.zoom = 1; drawReader();
      } else if (e.key === "+" || e.key === "=") {
        reader.zoom = Math.min(3, reader.zoom + 0.25); drawReader();
      } else if (e.key === "-") {
        reader.zoom = Math.max(0.5, reader.zoom - 0.25); drawReader();
      } else if (e.key.toLowerCase() === "f" && full) full.click();
    });
  }

  /* ---------- share / copy ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy") ? resolve() : reject(new Error("copy failed"));
      } catch (e) { reject(e); }
      ta.remove();
    });
  }
  function shareLink(url, title) {
    var absolute = absUrl(url);
    if (navigator.share) {
      return navigator.share({ title: title || document.title, url: absolute })
        .catch(function (e) {
          if (e && e.name === "AbortError") return;
          return copyText(absolute).then(function () { toast("✅ Link copy ho gaya!"); });
        });
    }
    return copyText(absolute)
      .then(function () { toast("✅ Link copy ho gaya — kahin bhi paste karo!"); })
      .catch(function () { toast("Link copy nahi ho paya: " + absolute); });
  }
  function flashButton(btn, msg) {
    if (!btn || btn.dataset.flashing) return;
    var original = btn.innerHTML;
    btn.dataset.flashing = "1";
    btn.innerHTML = esc(msg);
    setTimeout(function () { btn.innerHTML = original; delete btn.dataset.flashing; }, 2200);
  }

  /* ---------- reader tools: font size + width ---------- */
  var FONT_KEY = "jaadugar-font-size";
  var WIDTH_KEY = "jaadugar-reader-width";
  var fontSize = Math.min(24, Math.max(15, parseInt(storeRaw(FONT_KEY), 10) || 18));
  var readerWidth = storeRaw(WIDTH_KEY) === "wide" ? "wide" : "normal";
  function applyReaderTools(announce) {
    $$(".article").forEach(function (article) {
      article.style.fontSize = fontSize + "px";
      article.style.setProperty("--reader-font-size", fontSize + "px");
      article.style.maxWidth = readerWidth === "wide" ? "980px" : "760px";
      article.style.setProperty("--reader-width", readerWidth === "wide" ? "980px" : "760px");
      article.classList.toggle("reader-wide", readerWidth === "wide");
    });
    document.documentElement.style.setProperty("--reader-font-size", fontSize + "px");
    $$("[data-width]").forEach(function (btn) {
      var v = (btn.getAttribute("data-width") || "toggle").toLowerCase();
      btn.setAttribute("aria-pressed",
        (v === "toggle" ? readerWidth === "wide" : v === readerWidth) ? "true" : "false");
    });
    if (announce) toast(announce);
  }
  function handleFontButton(btn) {
    var v = (btn.getAttribute("data-font") || "").trim().toLowerCase();
    if (["+", "plus", "increase", "up", "bada", "bigger"].indexOf(v) > -1) fontSize += 1;
    else if (["-", "minus", "decrease", "down", "chhota", "smaller"].indexOf(v) > -1) fontSize -= 1;
    else if (["reset", "0", "normal"].indexOf(v) > -1) fontSize = 18;
    else if (!isNaN(parseInt(v, 10))) fontSize = parseInt(v, 10);
    else return;
    fontSize = Math.min(24, Math.max(15, fontSize));
    try { localStorage.setItem(FONT_KEY, String(fontSize)); } catch (e) {}
    applyReaderTools("🔤 Font size: " + fontSize + "px");
  }
  function handleWidthButton(btn) {
    var v = (btn.getAttribute("data-width") || "toggle").trim().toLowerCase();
    if (v === "wide" || v === "full" || v === "bada") readerWidth = "wide";
    else if (v === "normal" || v === "narrow" || v === "chhota") readerWidth = "normal";
    else readerWidth = readerWidth === "wide" ? "normal" : "wide";
    try { localStorage.setItem(WIDTH_KEY, readerWidth); } catch (e) {}
    applyReaderTools(readerWidth === "wide" ? "↔️ Chaudi (wide) reading width" : "↔️ Normal reading width");
  }

  /* ---------- nav, progress, loader, year ---------- */
  function initChrome() {
    $$("#year, [data-year]").forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
    var burger = document.getElementById("burger") || $("[data-burger]");
    var mobileNav = document.getElementById("mobileNav");
    if (burger && mobileNav) {
      burger.addEventListener("click", function () {
        var open = mobileNav.classList.toggle("open");
        burger.setAttribute("aria-expanded", open ? "true" : "false");
      });
      mobileNav.addEventListener("click", function (e) {
        if (e.target.closest("a")) {
          mobileNav.classList.remove("open");
          burger.setAttribute("aria-expanded", "false");
        }
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && mobileNav.classList.contains("open")) {
          mobileNav.classList.remove("open");
          burger.setAttribute("aria-expanded", "false");
        }
      });
    }
    var bar = document.getElementById("progressBar") || $("[data-progress]");
    if (bar) {
      var ticking = false;
      var update = function () {
        ticking = false;
        var h = document.documentElement;
        var max = h.scrollHeight - h.clientHeight;
        bar.style.width = (max > 0 ? Math.min(100, h.scrollTop / max * 100) : 0) + "%";
      };
      addEventListener("scroll", function () {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
      }, { passive: true });
      addEventListener("resize", update, { passive: true });
      update();
    }
  }
  var loaderHidden = false;
  function hideLoader() {
    if (loaderHidden) return;
    loaderHidden = true;
    var loader = document.getElementById("loader");
    if (!loader) return;
    loader.classList.add("done");
    setTimeout(function () { loader.remove(); }, 650);
  }

  /* ---------- global click delegation ---------- */
  function initDelegation(search) {
    document.addEventListener("click", function (e) {
      var themeBtn = e.target.closest("[data-theme-toggle]");
      if (themeBtn) {
        currentTheme = applyTheme(currentTheme === "dark" ? "light" : "dark");
        try { localStorage.setItem(THEME_KEY, currentTheme); } catch (err) {}
        toast(currentTheme === "dark" ? "🌙 Dark theme on" : "☀️ Light theme on");
        return;
      }
      if (e.target.closest("[data-search-open]")) { search.open(); return; }

      var bookmarkBtn = e.target.closest("[data-bookmark]");
      if (bookmarkBtn) {
        var slug = bookmarkBtn.getAttribute("data-bookmark") || currentSlug();
        if (slug) toggleBookmark(slug);
        return;
      }
      var shareCard = e.target.closest("[data-share-card]");
      if (shareCard) {
        var post = published().find(function (p) {
          return p.slug === shareCard.getAttribute("data-share-card");
        });
        if (post) shareLink(postUrl(post), post.title);
        return;
      }
      var shareBtn = e.target.closest("[data-share]");
      if (shareBtn) {
        var shareVal = shareBtn.getAttribute("data-share");
        shareLink(shareVal && shareVal !== "true" ? shareVal : location.href,
          shareBtn.getAttribute("data-share-title") || document.title);
        return;
      }
      var copyBtn = e.target.closest("[data-copy-link]");
      if (copyBtn) {
        var copyVal = copyBtn.getAttribute("data-copy-link");
        copyText(absUrl(copyVal && copyVal !== "true" ? copyVal : location.href))
          .then(function () {
            toast("✅ Link copy ho gaya!");
            flashButton(copyBtn, "✅ Link copy ho gaya!");
          })
          .catch(function () { toast("Link copy nahi ho paya."); });
        return;
      }
      var fontBtn = e.target.closest("[data-font]");
      if (fontBtn) { handleFontButton(fontBtn); return; }
      var widthBtn = e.target.closest("[data-width]");
      if (widthBtn) { handleWidthButton(widthBtn); return; }

      if (e.target.closest("[data-clear-bookmarks]") || e.target.closest("#clearBookmarks")) {
        storeSet(BOOKMARK_KEY, []);
        syncAllBookmarkButtons();
        renderSaved();
        toast("Saare bookmarks saaf kar diye.");
        return;
      }
      if (e.target.closest("[data-clear-history]") || e.target.closest("#clearHistory")) {
        storeSet(HISTORY_KEY, []);
        renderSaved();
        toast("History saaf kar di.");
        return;
      }

      var comicBtn = e.target.closest("[data-comic-title]");
      if (comicBtn) { openComicFromButton(comicBtn); return; }

      var galleryEl = e.target.closest("[data-gallery]");
      if (galleryEl) {
        openGalleryFrom(galleryEl, e.target.closest("img"));
        return;
      }
      var galleryImg = e.target.closest(".gallery img, [data-gallery-item] img, img[data-gallery-item]");
      if (galleryImg) {
        var wrap = galleryImg.closest(".gallery, [data-gallery-items]") || galleryImg.parentNode;
        var imgs = wrap ? $$("img", wrap) : [galleryImg];
        openReader({
          title: galleryImg.getAttribute("alt") || "🖼️ Gallery",
          pages: imgs.map(function (im) {
            return { src: im.getAttribute("src"), alt: im.getAttribute("alt") || "" };
          }),
          startIndex: Math.max(0, imgs.indexOf(galleryImg)),
          mode: "gallery"
        });
      }
    });
  }

  /* ---------- content loading ---------- */
  function normalizePost(p) {
    p = p || {};
    return {
      slug: String(p.slug || ""), title: String(p.title || "Untitled"),
      subtitle: p.subtitle || "", description: p.description || "",
      type: String(p.type || "article").toLowerCase(),
      category: p.category || "", tags: asArray(p.tags).map(String),
      author: p.author || "", date: p.date || "", readingTime: p.readingTime || "",
      cover: p.cover || "", coverAlt: p.coverAlt || "", emoji: p.emoji || "",
      featured: !!p.featured, status: p.status || "published",
      body: asArray(p.body), externalUrl: p.externalUrl || "",
      episodes: asArray(p.episodes), images: asArray(p.images),
      items: asArray(p.items).map(String), quote: p.quote || ""
    };
  }
  function showLoadError() {
    var msg = "⚠️ Content load nahi ho paya. Internet check karke page refresh karo.";
    ["featured", "feed", "trendingRow", "editorPicks", "storiesRow", "comicsRow",
     "articlesRow", "galleryRow", "videosRow", "reelsRow", "announcementsRow",
     "toolsRow", "collectionsRow", "recommendedRow", "categoryGrid",
     "listingGrid", "categoryPosts", "savedGrid", "historyGrid",
     "searchPageResults", "collectionItems", "collectionGrid", "relatedRow"
    ].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.innerHTML = emptyHTML(msg);
    });
  }
  function fetchJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + " → HTTP " + r.status);
      return r.json();
    });
  }
  function loadContent() {
    var postsP = fetchJSON(root + "content/posts.json");
    var catsP = fetchJSON(root + "content/categories.json")
      .catch(function () { return { categories: [] }; }); /* categories optional */
    return Promise.all([postsP, catsP]).then(function (data) {
      var posts = Array.isArray(data[0]) ? data[0] : (data[0].posts || []);
      var cats = Array.isArray(data[1]) ? data[1] : (data[1].categories || []);
      state.posts = posts.map(normalizePost).filter(function (p) { return p.slug; });
      state.categories = cats.filter(function (c) { return c && c.slug; });
      if (!state.categories.length) {
        /* Derive from posts so chips/filters still work. */
        state.categories = dedupe(state.posts.map(function (p) { return p.category; }))
          .map(function (slug) { return { slug: slug, name: slug, emoji: "🗂️", description: "" }; });
      }
      state.loaded = true;
    }).catch(function () {
      state.loadError = true;
      showLoadError();
    });
  }

  /* ---------- PWA: service worker ----------
     Site root differs per host (Vercel "/" vs GitHub Pages
     "/Jaadugar-comics/") and per page depth, so derive it — never
     hard-code "/sw.js". Order: manifest link (present in every
     page head, already depth-correct) → body[data-root] → this
     script's own src ("<root>js/app.js"). */
  function siteBaseUrl() {
    var link = document.querySelector('link[rel="manifest"]');
    if (link && link.href) {
      return link.href.replace(/manifest\.webmanifest(?:[?#].*)?$/, "");
    }
    if (root) {
      try { return new URL(root, location.href).href; } catch (e) { /* fall through */ }
    }
    if (SCRIPT_SRC) return SCRIPT_SRC.replace(/js\/app\.js(?:[?#].*)?$/, "");
    return null;
  }
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    /* Admin aur temp-email tool par SW register nahi karna. */
    if (/\/(admin|tools\/temporary-email)(\/|$)/.test(location.pathname)) return;
    var base = siteBaseUrl();
    if (!base) return;
    try {
      navigator.serviceWorker.register(base + "sw.js", { scope: base })
        .catch(function () { /* offline support optional hai */ });
    } catch (e) { /* insecure context / file:// — chup chaap chhodo */ }
  }

  /* ---------- boot ---------- */
  function init() {
    root = (document.body && document.body.getAttribute("data-root")) || "./";
    registerServiceWorker();
    applyTheme(currentTheme); /* body ab maujood hai — uspar bhi lagao */
    recordHistory();
    initChrome();
    initReader();
    applyReaderTools();
    syncAllBookmarkButtons();
    var search = initSearch();
    initDelegation(search);
    setTimeout(hideLoader, 2500); /* safety: loader kabhi atke nahi */
    loadContent().then(function () {
      if (!state.loadError) {
        renderHome();
        renderListing();
        renderCategoryPage();
        renderSaved();
        syncAllBookmarkButtons();
      }
      if (initSearch.refresh) initSearch.refresh();
    }).then(hideLoader, hideLoader);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  /* Chhota sa public handle — debugging / future pages ke liye. */
  window.Jaadugar = {
    toast: toast,
    openReader: openReader,
    closeReader: closeReader,
    toggleBookmark: toggleBookmark,
    search: searchPosts
  };
})();
