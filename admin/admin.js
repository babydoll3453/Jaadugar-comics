/* JAADUGAR Admin dashboard
   Asli data: ../content/posts.json, categories.json, settings.json
   Yahan se direct publish NAHI hota (static site hai) — JSON export karke
   Muse ko bhejo, ya CMS login ke liye GitHub OAuth setup karo (docs/SETUP.md).
   Koi password/token/secret is file mein nahi hai — kabhi mat daalna. */
'use strict';

var TYPE_DIRS = {
  story: 'stories', comic: 'comics', video: 'videos', reel: 'videos',
  article: 'articles', announcement: 'announcements', gallery: 'gallery',
  quote: 'posts', tool: 'tools', collection: 'collections'
};
var MEDIA_FILES = [
  'assets/covers/kaala-taala.svg', 'assets/covers/comic.svg',
  'assets/covers/kahani.svg', 'assets/covers/reels.svg',
  'assets/covers/gallery.svg', 'assets/covers/tools.svg',
  'assets/covers/updates.svg', 'assets/covers/articles.svg',
  'assets/covers/og.svg', 'assets/favicon.svg'
];
var DRAFT_KEY = 'jaadugar-admin-editor-draft-v1';
var THEME_KEY = 'jaadugar-admin-theme';

var state = { posts: [], categories: [], settings: {}, loaded: false };
var slugTouched = false;

function $(id) { return document.getElementById(id); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function toast(msg) {
  var t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._h); toast._h = setTimeout(function () { t.classList.remove('show'); }, 3200);
}
function postUrl(p) {
  var dir = TYPE_DIRS[p.type] || 'posts';
  return '../' + dir + '/' + encodeURIComponent(p.slug || '') + '/';
}
function coverSrc(cover) {
  if (!cover) return '../assets/covers/og.svg';
  if (/^https?:\/\//.test(cover) || cover.charAt(0) === '/') return cover;
  return '../' + cover.replace(/^\.\//, '');
}
function countBy(list, key) {
  var m = {};
  list.forEach(function (x) { var k = x[key] || '(khali)'; m[k] = (m[k] || 0) + 1; });
  return m;
}
function download(name, text) {
  var blob = new Blob([text], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
}
function copyText(text, okMsg) {
  function done() { toast(okMsg); }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, function () { fallback(); });
  } else fallback();
  function fallback() {
    var ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); }
    catch (e) { toast('Copy nahi hua — download wala button use karo.'); }
    ta.remove();
  }
}

/* ---------- Views / sidebar ---------- */
var TITLES = {
  dashboard: '📊 Dashboard', content: '📝 Content', editor: '✏️ Editor',
  media: '🖼️ Media', categories: '🗂️ Categories', settings: '⚙️ Settings'
};
function showView(name) {
  document.querySelectorAll('.view').forEach(function (v) {
    v.classList.toggle('active', v.id === 'view-' + name);
  });
  document.querySelectorAll('.nav-btn[data-view]').forEach(function (b) {
    b.classList.toggle('active', b.dataset.view === name);
  });
  $('pageTitle').textContent = TITLES[name] || 'Admin';
  $('sidebar').classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
document.querySelectorAll('.nav-btn[data-view]').forEach(function (b) {
  b.addEventListener('click', function () { showView(b.dataset.view); });
});
document.querySelectorAll('[data-goto]').forEach(function (b) {
  b.addEventListener('click', function () { showView(b.dataset.goto); });
});
$('burger').addEventListener('click', function () { $('sidebar').classList.toggle('open'); });

/* Theme (dark default, light optional) */
function applyTheme(light) {
  document.body.classList.toggle('light', light);
  $('themeBtn').textContent = light ? '🌙 Dark theme' : '☀️ Light theme';
  try { localStorage.setItem(THEME_KEY, light ? 'light' : 'dark'); } catch (e) {}
}
try { applyTheme(localStorage.getItem(THEME_KEY) === 'light'); } catch (e) {}
$('themeBtn').addEventListener('click', function () {
  applyTheme(!document.body.classList.contains('light'));
});

/* ---------- Dashboard ---------- */
function barRows(map) {
  var keys = Object.keys(map).sort(function (a, b) { return map[b] - map[a]; });
  var max = keys.length ? map[keys[0]] : 1;
  if (!keys.length) return '<p class="muted">Abhi kuch nahi hai.</p>';
  return keys.map(function (k) {
    return '<div class="bar-row"><span>' + esc(k) + '</span>' +
      '<span class="bar"><i style="width:' + Math.round(map[k] / max * 100) + '%"></i></span>' +
      '<strong>' + map[k] + '</strong></div>';
  }).join('');
}
function statusPill(s) { return '<span class="pill ' + esc(s) + '">' + esc(s || 'draft') + '</span>'; }
function postRow(p, full) {
  var cells = '<td><strong>' + esc(p.emoji || '') + ' ' + esc(p.title || '(bina title)') + '</strong>' +
    '<br><span class="muted">' + esc(p.slug || '') + '</span></td>' +
    '<td><span class="pill">' + esc(p.type || '') + '</span></td>' +
    '<td>' + esc(p.category || '') + '</td><td>' + esc(p.date || '') + '</td>' +
    '<td>' + statusPill(p.status) + '</td>';
  if (full) cells += '<td>' + (p.featured ? '⭐ Haan' : '—') + '</td>';
  cells += '<td style="white-space:nowrap">' +
    '<a class="btn ghost small" href="' + esc(postUrl(p)) + '" target="_blank" rel="noopener">Live page ↗</a> ' +
    '<button class="btn ghost small" type="button" data-dup="' + esc(p.slug || '') + '">Duplicate</button></td>';
  return '<tr>' + cells + '</tr>';
}
function renderDashboard() {
  var posts = state.posts;
  var byStatus = countBy(posts, 'status');
  var featured = posts.filter(function (p) { return p.featured; }).length;
  var cards = [
    ['Total posts', posts.length], ['Published', byStatus.published || 0],
    ['Draft', byStatus.draft || 0], ['Archived', byStatus.archived || 0],
    ['⭐ Featured', featured], ['Categories', state.categories.length]
  ];
  $('statCards').innerHTML = cards.map(function (c) {
    return '<div class="card stat"><div class="num">' + c[1] + '</div><div class="lbl">' + esc(c[0]) + '</div></div>';
  }).join('');
  $('byType').innerHTML = barRows(countBy(posts, 'type'));
  var catNames = {};
  state.categories.forEach(function (c) { catNames[c.slug] = (c.emoji || '') + ' ' + c.name; });
  var byCat = {};
  posts.forEach(function (p) {
    var label = catNames[p.category] || p.category || '(khali)';
    byCat[label] = (byCat[label] || 0) + 1;
  });
  $('byCategory').innerHTML = barRows(byCat);
  var recent = posts.slice().sort(function (a, b) {
    return String(b.date || '').localeCompare(String(a.date || ''));
  }).slice(0, 6);
  $('recentBody').innerHTML = recent.length
    ? recent.map(function (p) { return postRow(p, false); }).join('')
    : '<tr><td colspan="6" class="muted">Abhi koi post nahi hai.</td></tr>';
  bindDupButtons($('recentBody'));
}

/* ---------- Content manager ---------- */
function renderContent() {
  var q = $('searchBox').value.trim().toLowerCase();
  var type = $('typeFilter').value, status = $('statusFilter').value, sort = $('sortSel').value;
  var list = state.posts.filter(function (p) {
    if (type && p.type !== type) return false;
    if (status && (p.status || 'draft') !== status) return false;
    if (!q) return true;
    var hay = [p.title, p.slug, p.category, p.type, (p.tags || []).join(' ')]
      .join(' ').toLowerCase();
    return hay.indexOf(q) !== -1;
  });
  list.sort(function (a, b) {
    if (sort === 'date-asc') return String(a.date || '').localeCompare(String(b.date || ''));
    if (sort === 'title-asc') return String(a.title || '').localeCompare(String(b.title || ''));
    if (sort === 'title-desc') return String(b.title || '').localeCompare(String(a.title || ''));
    if (sort === 'type-asc') return String(a.type || '').localeCompare(String(b.type || ''));
    return String(b.date || '').localeCompare(String(a.date || ''));
  });
  $('contentCount').textContent = list.length + ' / ' + state.posts.length + ' posts dikh rahe hain.';
  $('contentBody').innerHTML = list.length
    ? list.map(function (p) { return postRow(p, true); }).join('')
    : '<tr><td colspan="7" class="muted">Is search/filter mein kuch nahi mila.</td></tr>';
  bindDupButtons($('contentBody'));
}
['searchBox', 'typeFilter', 'statusFilter', 'sortSel'].forEach(function (id) {
  $(id).addEventListener('input', renderContent);
  $(id).addEventListener('change', renderContent);
});
function bindDupButtons(root) {
  root.querySelectorAll('[data-dup]').forEach(function (b) {
    b.addEventListener('click', function () { duplicateToEditor(b.dataset.dup); });
  });
}
function duplicateToEditor(slug) {
  var p = state.posts.filter(function (x) { return x.slug === slug; })[0];
  if (!p) { toast('Post nahi mila.'); return; }
  fillEditor({
    title: (p.title || '') + ' (Copy)', slug: (p.slug || 'post') + '-copy',
    subtitle: p.subtitle || '', description: p.description || '',
    type: p.type || 'story', category: p.category || '', status: 'draft',
    date: new Date().toISOString().slice(0, 10), author: p.author || 'Jaadugar',
    readingTime: p.readingTime || '', tags: (p.tags || []).join(', '),
    cover: p.cover || '', emoji: p.emoji || '', featured: false,
    externalUrl: p.externalUrl || '', quote: p.quote || '',
    body: (p.body || []).join('\n\n')
  });
  slugTouched = true;
  showView('editor');
  toast('Copy Editor mein khul gayi — slug badal kar JSON export karo.');
}

/* ---------- Editor ---------- */
var FIELDS = ['title', 'slug', 'subtitle', 'description', 'type', 'category',
  'status', 'date', 'author', 'readingTime', 'tags', 'cover', 'emoji',
  'externalUrl', 'quote', 'body'];
function slugify(text) {
  return String(text || '').toLowerCase().normalize('NFKD')
    .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '').slice(0, 80);
}
function readEditor() {
  var d = {};
  FIELDS.forEach(function (f) { d[f] = $('f-' + f).value.trim(); });
  d.featured = $('f-featured').checked;
  return d;
}
function fillEditor(d) {
  FIELDS.forEach(function (f) { if (d[f] != null) $('f-' + f).value = d[f]; });
  $('f-featured').checked = !!d.featured;
  updatePreview(); autosave();
}
function editorPost() {
  var d = readEditor();
  var post = {
    title: d.title, slug: d.slug, type: d.type, status: d.status || 'draft',
    featured: d.featured, subtitle: d.subtitle, description: d.description,
    category: d.category,
    tags: d.tags ? d.tags.split(',').map(function (t) { return t.trim(); }).filter(Boolean) : [],
    author: d.author || 'Jaadugar', date: d.date, readingTime: d.readingTime,
    cover: d.cover, emoji: d.emoji, externalUrl: d.externalUrl, quote: d.quote,
    body: d.body ? d.body.split(/\n\s*\n/).map(function (s) { return s.trim(); }).filter(Boolean) : []
  };
  Object.keys(post).forEach(function (k) {
    if (post[k] === '' || (Array.isArray(post[k]) && !post[k].length)) delete post[k];
  });
  post.featured = d.featured;
  return post;
}
function validate() {
  var d = readEditor(), errs = [];
  if (!d.title) errs.push('Title zaroori hai.');
  if (!d.slug) errs.push('Slug zaroori hai (Hindi title hai to slug haath se english mein likho).');
  else if (!/^[a-z0-9-]+$/.test(d.slug)) errs.push('Slug mein sirf chhote english akshar, number aur dash chalenge.');
  if (!d.description) errs.push('Description zaroori hai (card par dikhta hai).');
  if (!d.category) errs.push('Category chuno.');
  if (!d.date) errs.push('Date zaroori hai.');
  if (d.externalUrl && !/^https?:\/\//.test(d.externalUrl)) errs.push('External URL https:// se shuru hona chahiye.');
  var box = $('editorErrors');
  if (errs.length) {
    $('editorErrorList').innerHTML = errs.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('');
    box.classList.add('show');
  } else box.classList.remove('show');
  return errs;
}
function updatePreview() {
  var d = readEditor();
  $('pv-cover').src = coverSrc(d.cover);
  $('pv-type').textContent = d.type || 'type';
  var st = $('pv-status'); st.textContent = d.status || 'draft';
  st.className = 'pill ' + (d.status || 'draft');
  $('pv-emoji').textContent = d.emoji || '';
  $('pv-title').textContent = d.title || 'Title yahan dikhega';
  $('pv-subtitle').textContent = d.subtitle || '';
  $('pv-description').textContent = d.description || 'Description yahan dikhega.';
  $('pv-meta').textContent = [d.author, d.date, d.readingTime, d.category]
    .filter(Boolean).join(' • ');
  $('pv-quote').textContent = d.quote ? '“' + d.quote + '”' : '';
  $('pv-url').textContent = d.slug
    ? 'URL: /' + (TYPE_DIRS[d.type] || 'posts') + '/' + d.slug + '/' : '';
}
var autosaveTimer = null;
function autosave() {
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(function () {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(readEditor()));
      $('autosaveNote').textContent = '💾 Draft isi browser mein save ho gaya (' +
        new Date().toLocaleTimeString() + '). Live publish ke liye JSON export karke Muse ko bhejo.';
    } catch (e) { /* private mode — chup raho */ }
  }, 400);
}
FIELDS.concat(['featured']).forEach(function (f) {
  $('f-' + f).addEventListener('input', function () {
    if (f === 'title' && !slugTouched) $('f-slug').value = slugify($('f-title').value);
    if (f === 'slug') slugTouched = $('f-slug').value.trim() !== '';
    updatePreview(); autosave();
  });
  $('f-' + f).addEventListener('change', function () { updatePreview(); autosave(); });
});
function restoreDraft() {
  try {
    var raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return false;
    var d = JSON.parse(raw);
    if (!d || (!d.title && !d.body)) return false;
    fillEditor(d); slugTouched = !!d.slug;
    $('autosaveNote').textContent = '💾 Purana draft wapas mil gaya (isi browser se). Naya shuru karna hai to “Draft saaf karo” dabao.';
    return true;
  } catch (e) { return false; }
}
$('clearDraftBtn').addEventListener('click', function () {
  if (!confirm('Editor ka draft saaf kar dein? Ye wapas nahi aayega.')) return;
  try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
  FIELDS.forEach(function (f) { $('f-' + f).value = ''; });
  $('f-author').value = 'Jaadugar'; $('f-status').value = 'draft';
  $('f-type').value = 'story';
  $('f-date').value = new Date().toISOString().slice(0, 10);
  $('f-featured').checked = false; slugTouched = false;
  $('editorErrors').classList.remove('show');
  updatePreview();
  toast('Draft saaf ho gaya.');
});
$('exportPostBtn').addEventListener('click', function () {
  if (validate().length) { toast('Pehle laal wali galtiyan theek karo.'); return; }
  var post = editorPost();
  download(post.slug + '.json', JSON.stringify(post, null, 2));
  toast('Post JSON download ho gaya — Muse ko bhej do, woh publish kar dega.');
});
$('copyPostBtn').addEventListener('click', function () {
  if (validate().length) { toast('Pehle laal wali galtiyan theek karo.'); return; }
  copyText(JSON.stringify(editorPost(), null, 2), 'Post JSON copy ho gaya — Muse ko bhej do.');
});
$('exportAllBtn').addEventListener('click', function () {
  if (validate().length) { toast('Pehle laal wali galtiyan theek karo.'); return; }
  if (!state.loaded) { toast('Data abhi load nahi hua — thoda ruko.'); return; }
  var post = editorPost();
  var posts = state.posts.slice();
  var idx = -1;
  posts.forEach(function (p, i) { if (p.slug === post.slug) idx = i; });
  if (idx >= 0) {
    if (!confirm('Slug "' + post.slug + '" pehle se hai — wohi post update karke posts.json banayein?')) return;
    posts[idx] = Object.assign({}, posts[idx], post);
  } else posts.unshift(post);
  download('posts.json', JSON.stringify({ posts: posts }, null, 2));
  toast('Poora posts.json download ho gaya (' + posts.length + ' posts).');
});

/* ---------- Media ---------- */
function renderMedia() {
  $('mediaGrid').innerHTML = MEDIA_FILES.map(function (path) {
    var name = path.split('/').pop();
    return '<div class="card media-card"><img src="../' + esc(path) + '" alt="' + esc(name) + '" loading="lazy">' +
      '<div class="path">' + esc(path) + '</div><div class="row">' +
      '<button class="btn ghost small" type="button" data-copy-path="' + esc(path) + '">Path copy</button>' +
      '<button class="btn ghost small" type="button" data-copy-url="' + esc(path) + '">URL copy</button>' +
      '<button class="btn small" type="button" data-use-cover="' + esc(path) + '">Editor mein lagao</button>' +
      '</div></div>';
  }).join('');
  $('coverList').innerHTML = MEDIA_FILES.map(function (p) {
    return '<option value="' + esc(p) + '">';
  }).join('');
  $('mediaGrid').querySelectorAll('[data-copy-path]').forEach(function (b) {
    b.addEventListener('click', function () { copyText(b.dataset.copyPath, 'Path copy ho gaya.'); });
  });
  $('mediaGrid').querySelectorAll('[data-copy-url]').forEach(function (b) {
    b.addEventListener('click', function () {
      copyText(new URL('../' + b.dataset.copyUrl, location.href).href, 'Poora URL copy ho gaya.');
    });
  });
  $('mediaGrid').querySelectorAll('[data-use-cover]').forEach(function (b) {
    b.addEventListener('click', function () {
      $('f-cover').value = b.dataset.useCover;
      updatePreview(); autosave(); showView('editor');
      toast('Cover Editor mein lag gaya.');
    });
  });
}

/* ---------- Categories ---------- */
function renderCategories() {
  var counts = countBy(state.posts, 'category');
  $('catList').innerHTML = state.categories.map(function (c, i) {
    return '<div class="cat-row" data-cat="' + i + '">' +
      '<div class="form-grid">' +
      '<div class="field"><label>Emoji</label><input data-k="emoji" value="' + esc(c.emoji || '') + '"></div>' +
      '<div class="field"><label>Name</label><input data-k="name" value="' + esc(c.name || '') + '"></div>' +
      '<div class="field"><label>Slug</label><input data-k="slug" value="' + esc(c.slug || '') + '"></div>' +
      '<div class="field"><label>Posts (asli count)</label><input value="' + (counts[c.slug] || 0) + '" disabled></div>' +
      '</div>' +
      '<div class="field"><label>Description</label><input data-k="description" value="' + esc(c.description || '') + '"></div>' +
      '<div class="check"><input type="checkbox" data-k="featured" id="catf-' + i + '"' + (c.featured ? ' checked' : '') + '>' +
      '<label for="catf-' + i + '" style="margin:0">⭐ Featured</label></div></div>';
  }).join('') || '<p class="muted">Koi category nahi mili.</p>';
}
function readCategories() {
  var out = [];
  document.querySelectorAll('#catList .cat-row').forEach(function (row) {
    var c = {};
    row.querySelectorAll('[data-k]').forEach(function (inp) {
      c[inp.dataset.k] = inp.type === 'checkbox' ? inp.checked : inp.value.trim();
    });
    if (c.slug || c.name) out.push({
      slug: c.slug, name: c.name, emoji: c.emoji,
      description: c.description, featured: !!c.featured
    });
  });
  return out;
}
$('addCatBtn').addEventListener('click', function () {
  state.categories = readCategories();
  state.categories.push({ slug: '', name: '', emoji: '📌', description: '', featured: false });
  renderCategories();
  toast('Nayi khaali category jud gayi — bhar kar export karo.');
});
$('exportCatBtn').addEventListener('click', function () {
  download('categories.json', JSON.stringify({ categories: readCategories() }, null, 2));
  toast('categories.json download ho gaya — live karne ke liye Muse ko bhejo.');
});
$('copyCatBtn').addEventListener('click', function () {
  copyText(JSON.stringify({ categories: readCategories() }, null, 2), 'categories.json copy ho gaya.');
});

/* ---------- Settings ---------- */
var SETTING_LABELS = {
  siteName: 'Site name', tagline: 'Tagline', description: 'Description',
  instagram: 'Instagram URL', instagramHandle: 'Instagram handle',
  author: 'Author', baseUrl: 'Base URL'
};
function renderSettings() {
  var keys = Object.keys(state.settings);
  if (!keys.length) { $('settingsForm').innerHTML = '<p class="muted">Settings load nahi huin.</p>'; return; }
  $('settingsForm').innerHTML = keys.map(function (k) {
    var v = state.settings[k];
    var label = SETTING_LABELS[k] || k;
    if (typeof v === 'boolean') {
      return '<div class="field check"><input type="checkbox" data-set="' + esc(k) + '" id="set-' + esc(k) + '"' +
        (v ? ' checked' : '') + '><label for="set-' + esc(k) + '" style="margin:0">' + esc(label) + '</label></div>';
    }
    var long = String(v).length > 70;
    return '<div class="field"><label for="set-' + esc(k) + '">' + esc(label) + ' <span class="muted">(' + esc(k) + ')</span></label>' +
      (long
        ? '<textarea id="set-' + esc(k) + '" data-set="' + esc(k) + '" style="min-height:70px">' + esc(v) + '</textarea>'
        : '<input id="set-' + esc(k) + '" data-set="' + esc(k) + '" value="' + esc(v) + '">') +
      '</div>';
  }).join('');
}
function readSettings() {
  var out = {};
  document.querySelectorAll('[data-set]').forEach(function (inp) {
    out[inp.dataset.set] = inp.type === 'checkbox' ? inp.checked : inp.value.trim();
  });
  return out;
}
$('exportSetBtn').addEventListener('click', function () {
  download('settings.json', JSON.stringify(readSettings(), null, 2));
  toast('settings.json download ho gaya — live karne ke liye Muse ko bhejo.');
});
$('copySetBtn').addEventListener('click', function () {
  copyText(JSON.stringify(readSettings(), null, 2), 'settings.json copy ho gaya.');
});

/* ---------- Load asli data ---------- */
function fetchJson(path) {
  return fetch(path, { cache: 'no-store' }).then(function (r) {
    if (!r.ok) throw new Error(path + ' — ' + r.status);
    return r.json();
  });
}
function init() {
  $('f-date').value = new Date().toISOString().slice(0, 10);
  renderMedia();
  Promise.all([
    fetchJson('../content/posts.json'),
    fetchJson('../content/categories.json'),
    fetchJson('../content/settings.json')
  ]).then(function (res) {
    state.posts = (res[0] && res[0].posts) || [];
    state.categories = (res[1] && res[1].categories) || [];
    state.settings = res[2] || {};
    state.loaded = true;
    /* Editor category dropdown + content type filter */
    $('f-category').innerHTML = state.categories.map(function (c) {
      return '<option value="' + esc(c.slug) + '">' + esc(c.emoji || '') + ' ' + esc(c.name) + '</option>';
    }).join('');
    var types = Object.keys(countBy(state.posts, 'type')).sort();
    $('typeFilter').innerHTML = '<option value="">Sab types</option>' + types.map(function (t) {
      return '<option value="' + esc(t) + '">' + esc(t) + '</option>';
    }).join('');
    renderDashboard(); renderContent(); renderCategories(); renderSettings();
    if (!restoreDraft()) updatePreview();
    $('loadStatus').textContent = '✅ Asli data load ho gaya: ' + state.posts.length +
      ' posts, ' + state.categories.length + ' categories (content/*.json se).';
  }).catch(function (err) {
    $('loadStatus').innerHTML = '❌ Data load nahi hua (' + esc(err.message) + '). ' +
      'Agar file seedha computer se kholi hai to browser JSON rok deta hai — ' +
      'website par <code>/admin/</code> kholo, wahan chalega. Editor phir bhi use kar sakte ho.';
    $('f-category').innerHTML = ['comic', 'kahani', 'reels', 'gallery', 'tools', 'updates', 'articles']
      .map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');
    renderSettings();
    if (!restoreDraft()) updatePreview();
  });
}
init();
