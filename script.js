const grid = document.getElementById('comicGrid');
const partList = document.getElementById('partList');
const reader = document.getElementById('reader');
const readerTitle = document.getElementById('readerTitle');
const readerBody = document.getElementById('readerBody');
const pageNo = document.getElementById('pageNo');
let current = null, page = 0;

COMICS.forEach(c => {
  const ready = c.pages.length > 0;
  const card = document.createElement('button');
  card.className = 'card';
  card.innerHTML = `<div class="cover">${c.cover ? `<img src="${c.cover}" alt="Part ${c.part} cover">` : c.emoji}</div>
    <span class="badge ${ready ? '' : 'soon'}">${ready ? '▶ PADHO' : 'JALD AA RAHA HAI'}</span>
    <h3>Part ${c.part} — ${c.title}</h3><p>${c.year} • ${c.desc}</p>`;
  card.onclick = () => openReader(c);
  grid.appendChild(card);

  const mini = document.createElement('div');
  mini.className = 'card';
  mini.innerHTML = `<span class="badge ${c.part === 1 ? '' : 'soon'}">PART ${c.part}</span>
    <h3>${c.emoji} ${c.title}</h3><p>${c.year}</p>`;
  partList.appendChild(mini);
});

function openReader(c) {
  current = c; page = 0;
  readerTitle.textContent = `Part ${c.part} — ${c.title} (${c.year})`;
  reader.hidden = false;
  document.body.style.overflow = 'hidden';
  showPage();
}
function showPage() {
  if (!current.pages.length) {
    readerBody.innerHTML = `<div class="empty"><p style="font-size:52px">${current.emoji}</p>
      <p><b>Ye comic jald aa rahi hai!</b></p>
      <p>Jaadugar comic bana raha hai. Tab tak Instagram par reel dekho 👇</p>
      <p style="margin-top:16px"><a class="btn gold" href="https://instagram.com/jaadugar_41" target="_blank" rel="noopener">📸 @jaadugar_41</a></p></div>`;
    pageNo.textContent = '';
    return;
  }
  readerBody.innerHTML = `<img src="${current.pages[page]}" alt="Page ${page + 1}">`;
  pageNo.textContent = `${page + 1} / ${current.pages.length}`;
  reader.scrollTop = 0;
}
document.getElementById('closeReader').onclick = () => { reader.hidden = true; document.body.style.overflow = ''; };
document.getElementById('nextPage').onclick = () => { if (current && page < current.pages.length - 1) { page++; showPage(); } };
document.getElementById('prevPage').onclick = () => { if (page > 0) { page--; showPage(); } };
document.addEventListener('keydown', e => {
  if (reader.hidden) return;
  if (e.key === 'Escape') document.getElementById('closeReader').click();
  if (e.key === 'ArrowRight') document.getElementById('nextPage').click();
  if (e.key === 'ArrowLeft') document.getElementById('prevPage').click();
});
