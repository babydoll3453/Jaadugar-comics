/* JAADUGAR — content loader, feed, search, comic reader */
(function(){
"use strict";
var root=document.body.dataset.root||"./";
var state={posts:[],categories:[]};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
var typeDir={story:"stories",comic:"comics",video:"videos",article:"articles",announcement:"announcements",gallery:"gallery",quote:"posts",tool:"tools"};
function postUrl(p){return root+(typeDir[p.type]||"posts")+"/"+p.slug+"/"}
function catName(slug){var c=state.categories.find(function(x){return x.slug===slug});return c?c.emoji+" "+c.name:slug}
function fmtDate(d){try{return new Date(d+"T00:00:00").toLocaleDateString("hi-IN",{day:"numeric",month:"long",year:"numeric"})}catch(e){return d}}
function card(p){
 return '<article class="card"><a href="'+postUrl(p)+'" aria-label="'+esc(p.title)+'"><img class="cover" loading="lazy" src="'+root+esc(p.cover)+'" alt="'+esc(p.coverAlt||p.title)+'"></a>'+
 '<div class="card-body"><span class="chip">'+esc(catName(p.category))+'</span>'+
 '<h3><a href="'+postUrl(p)+'">'+esc(p.emoji||"")+" "+esc(p.title)+'</a></h3><p>'+esc(p.description)+'</p>'+
 '<div class="meta"><span>✍️ '+esc(p.author)+'</span><span>📅 '+esc(fmtDate(p.date))+'</span>'+(p.readingTime?'<span>⏱️ '+esc(p.readingTime)+'</span>':"")+'</div>'+
 '<a class="read" href="'+postUrl(p)+'">'+(p.type==="video"?"Video Dekho →":p.type==="comic"?"Comic Padho →":"Padho →")+'</a></div></article>';
}
function renderInto(id,posts,emptyMsg){
 var el=document.getElementById(id);if(!el)return;
 el.innerHTML=posts.length?posts.map(card).join(""):'<div class="empty">'+esc(emptyMsg||"Abhi yahan kuch nahi hai — jald aayega!")+"</div>";
}
function byDate(a,b){return b.date.localeCompare(a.date)}
function renderHome(){
 var pub=state.posts.filter(function(p){return p.status==="published"}).sort(byDate);
 var feat=pub.filter(function(p){return p.featured});
 var hero=document.getElementById("featured");
 if(hero&&feat.length){var f=feat[0];
  hero.innerHTML='<div class="featured-card"><img src="'+root+esc(f.cover)+'" alt="'+esc(f.coverAlt||f.title)+'"><div class="card-body"><span class="chip">⭐ Featured • '+esc(catName(f.category))+'</span><h3>'+esc(f.title)+'</h3><p>'+esc(f.subtitle||f.description)+'</p><div class="meta"><span>✍️ '+esc(f.author)+'</span><span>📅 '+esc(fmtDate(f.date))+'</span></div><p><a class="btn gold" href="'+postUrl(f)+'">Abhi Padho →</a></p></div></div>';
 }
 renderInto("feed",pub.slice(0,9));
 renderInto("editorPicks",feat.slice(1,4).length?feat.slice(1,4):feat);
 renderInto("comicsRow",pub.filter(function(p){return p.type==="comic"}));
 renderInto("storiesRow",pub.filter(function(p){return p.type==="story"||p.category==="kahani"}));
 renderInto("videosRow",pub.filter(function(p){return p.type==="video"}));
 renderInto("toolsRow",pub.filter(function(p){return p.type==="tool"||p.category==="tools"}),"🛠️ Tools jald aa rahe hain — Jaadugar ke banaye tools yahin milenge.");
 renderInto("galleryRow",pub.filter(function(p){return p.type==="gallery"||p.category==="gallery"}),"🖼️ Gallery jald aa rahi hai — photos yahin dikhengi.");
 var cg=document.getElementById("categoryGrid");
 if(cg)cg.innerHTML=state.categories.map(function(c){
   var n=pub.filter(function(p){return p.category===c.slug}).length;
   return '<a class="cat" href="'+root+'categories/?c='+encodeURIComponent(c.slug)+'"><div class="e" aria-hidden="true">'+esc(c.emoji)+'</div><h3>'+esc(c.name)+'</h3><p>'+n+" post"+(n===1?"":"s")+"</p></a>";
 }).join("");
}
function renderCategory(){
 var el=document.getElementById("categoryPosts");if(!el)return;
 var params=new URLSearchParams(location.search);var slug=params.get("c")||"";
 var pub=state.posts.filter(function(p){return p.status==="published"}).sort(byDate);
 var filters=document.getElementById("filters");
 if(filters){
  filters.innerHTML='<button class="filter'+(!slug?" active":"")+'" data-cat="">Sab</button>'+state.categories.map(function(c){
   return '<button class="filter'+(slug===c.slug?" active":"")+'" data-cat="'+esc(c.slug)+'">'+esc(c.emoji+" "+c.name)+"</button>"}).join("");
  filters.addEventListener("click",function(e){
   var b=e.target.closest("[data-cat]");if(!b)return;
   slug=b.dataset.cat;
   filters.querySelectorAll(".filter").forEach(function(x){x.classList.toggle("active",x===b)});
   draw();
  });
 }
 function draw(){
  var list=slug?pub.filter(function(p){return p.category===slug}):pub;
  var title=document.getElementById("categoryTitle");
  if(title)title.innerHTML=slug?esc(catName(slug)):"Sab <span>Categories</span>";
  renderInto("categoryPosts",list,"Is category mein abhi kuch nahi hai — jald aayega!");
 }
 draw();
}
/* Search */
function searchPosts(q){
 q=q.trim().toLowerCase();if(!q)return[];
 return state.posts.filter(function(p){return p.status==="published"}).filter(function(p){
  var hay=[p.title,p.subtitle,p.description,p.category,catName(p.category),(p.tags||[]).join(" "),(p.body||[]).join(" ")].join(" ").toLowerCase();
  return q.split(/\s+/).every(function(w){return hay.indexOf(w)>-1});
 });
}
function initSearch(){
 var overlay=document.getElementById("searchOverlay"),input=document.getElementById("searchInput"),results=document.getElementById("searchResults");
 if(!overlay||!input)return;
 function open(){overlay.hidden=false;input.focus()}
 function close(){overlay.hidden=true}
 document.querySelectorAll("[data-search-open]").forEach(function(b){b.addEventListener("click",open)});
 var closeBtn=document.getElementById("searchClose");if(closeBtn)closeBtn.addEventListener("click",close);
 overlay.addEventListener("click",function(e){if(e.target===overlay)close()});
 document.addEventListener("keydown",function(e){if(e.key==="Escape"){close();closeReader()}});
 input.addEventListener("input",function(){
  var q=input.value;
  if(!q.trim()){results.innerHTML="";return}
  var found=searchPosts(q);
  results.innerHTML=found.length?found.map(function(p){
   return '<a href="'+postUrl(p)+'"><small>'+esc(catName(p.category))+'</small><div><strong>'+esc(p.emoji||"")+" "+esc(p.title)+"</strong></div><div>"+esc(p.description)+"</div></a>";
  }).join(""):'<div class="empty">😕 “'+esc(q)+'” ke liye kuch nahi mila. Kuch aur try karo — jaise “kaala taala” ya “reel”.</div>';
 });
 var pageInput=document.getElementById("searchPageInput");
 if(pageInput){
  var q0=new URLSearchParams(location.search).get("q")||"";
  pageInput.value=q0;
  var drawPage=function(){
   var found=searchPosts(pageInput.value);
   renderInto("searchPageResults",found,pageInput.value.trim()?"Kuch nahi mila — doosra shabd try karo.":"Upar search box mein likho — title, category ya tag.");
  };
  pageInput.addEventListener("input",drawPage);drawPage();
 }
}
/* Comic reader */
var readerState={pages:[],index:0,zoom:1,title:""};
function openReader(title,pages){
 readerState={pages:pages||[],index:0,zoom:1,title:title};
 var r=document.getElementById("reader");if(!r)return;
 document.getElementById("readerTitle").textContent=title;
 r.hidden=false;document.body.style.overflow="hidden";drawReader();
}
function closeReader(){var r=document.getElementById("reader");if(r&&!r.hidden){r.hidden=true;document.body.style.overflow=""}}
function drawReader(){
 var body=document.getElementById("readerBody"),no=document.getElementById("pageNo");
 if(!body)return;
 if(!readerState.pages.length){
  body.innerHTML='<div class="empty">📚 Is part ki comic pages abhi taiyaar ho rahe hain.<br>Kahani padhni hai to story page dekho, aur nayi comic ke liye Instagram <a class="read" href="https://instagram.com/jaadugar_41" target="_blank" rel="noopener">@jaadugar_41</a> follow karo.</div>';
  if(no)no.textContent="";return;
 }
 var src=readerState.pages[readerState.index];
 if(src.indexOf("http")!==0&&src.charAt(0)!=="/")src=root+src;
 body.innerHTML='<img loading="lazy" src="'+esc(src)+'" alt="Comic page '+(readerState.index+1)+'" style="transform:scale('+readerState.zoom+')">';
 if(no)no.textContent="Page "+(readerState.index+1)+" / "+readerState.pages.length;
}
function initReader(){
 var prev=document.getElementById("prevPage"),next=document.getElementById("nextPage"),close=document.getElementById("closeReader"),
     zoomIn=document.getElementById("zoomIn"),zoomOut=document.getElementById("zoomOut"),full=document.getElementById("fullscreenBtn");
 if(prev)prev.addEventListener("click",function(){if(readerState.index>0){readerState.index--;readerState.zoom=1;drawReader()}});
 if(next)next.addEventListener("click",function(){if(readerState.index<readerState.pages.length-1){readerState.index++;readerState.zoom=1;drawReader()}});
 if(close)close.addEventListener("click",closeReader);
 if(zoomIn)zoomIn.addEventListener("click",function(){readerState.zoom=Math.min(3,readerState.zoom+0.25);drawReader()});
 if(zoomOut)zoomOut.addEventListener("click",function(){readerState.zoom=Math.max(0.5,readerState.zoom-0.25);drawReader()});
 if(full)full.addEventListener("click",function(){var r=document.getElementById("reader");if(r.requestFullscreen)r.requestFullscreen()});
 document.addEventListener("keydown",function(e){
  var r=document.getElementById("reader");if(!r||r.hidden)return;
  if(e.key==="ArrowRight"&&next)next.click();
  if(e.key==="ArrowLeft"&&prev)prev.click();
 });
 document.querySelectorAll("[data-comic-title]").forEach(function(btn){
  btn.addEventListener("click",function(){
   var pages=[];try{pages=JSON.parse(btn.dataset.comicPages||"[]")}catch(e){}
   openReader(btn.dataset.comicTitle,pages);
  });
 });
}
/* Share + reading progress */
function initShare(){
 document.querySelectorAll("[data-share]").forEach(function(b){
  b.addEventListener("click",function(){
   var url=location.href,title=document.title;
   if(navigator.share){navigator.share({title:title,url:url}).catch(function(){})}
   else if(navigator.clipboard){navigator.clipboard.writeText(url);b.textContent="✅ Link copy ho gaya!"}
  });
 });
 document.querySelectorAll("[data-copy-link]").forEach(function(b){
  b.addEventListener("click",function(){
   if(navigator.clipboard)navigator.clipboard.writeText(location.href);
   b.textContent="✅ Link copy ho gaya!";
  });
 });
 var bar=document.getElementById("progressBar");
 if(bar)addEventListener("scroll",function(){
  var h=document.documentElement;var max=h.scrollHeight-h.clientHeight;
  bar.style.width=(max>0?(h.scrollTop/max*100):0)+"%";
 },{passive:true});
}
function initNav(){
 var burger=document.getElementById("burger"),m=document.getElementById("mobileNav");
 if(burger&&m)burger.addEventListener("click",function(){
  var open=m.classList.toggle("open");burger.setAttribute("aria-expanded",open);
 });
 var year=document.getElementById("year");if(year)year.textContent=new Date().getFullYear();
}
function hideLoader(){var l=document.getElementById("loader");if(l){l.classList.add("done");setTimeout(function(){l.remove()},600)}}
Promise.all([
 fetch(root+"content/posts.json").then(function(r){return r.json()}),
 fetch(root+"content/categories.json").then(function(r){return r.json()})
]).then(function(data){
 state.posts=data[0].posts||[];state.categories=data[1].categories||[];
 renderHome();renderCategory();initSearch();
}).catch(function(){
 ["feed","categoryPosts"].forEach(function(id){
  var el=document.getElementById(id);
  if(el)el.innerHTML='<div class="empty">⚠️ Content load nahi ho paya. Internet check karke page refresh karo.</div>';
 });
}).finally(hideLoader);
initNav();initReader();initShare();
setTimeout(hideLoader,2500);
})();
