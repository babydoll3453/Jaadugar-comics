# Security Notes

## Sabse bada rule
**Token, password ya secret kabhi code mein, chat mein, ya screenshot
mein mat daalo. Kisi ko mat bhejo — Muse ko bhi nahi.**
Jo cheez chat/code mein gayi, use leak samjho aur turant badal do.

## Admin dashboard (`admin/index.html`)
- Dashboard bina login ke khulta hai, kyunki ye sirf data **padhta** hai
  (`content/posts.json` aadi) — aur woh data website par pehle se public hai.
- Dashboard se kuch publish/delete nahi hota. Editor ka draft sirf
  tumhare browser ke localStorage mein rehta hai.
- Shared/kisi aur ke phone-computer par draft mat chhodo —
  kaam ho jaye to "Draft saaf karo" daba do.
- `noindex` sirf Google ko rokta hai, ye koi taala nahi hai.
  Asli suraksha yahi hai ki dashboard kuch badal hi nahi sakta.

## CMS login (`admin/cms.html`)
- GitHub Pages static hosting hai — server, database ya private login
  yahan nahi hota. Isliye koi fake password login nahi banaya gaya.
- CMS (Decap/Sveltia) GitHub account se login karta hai. Setup abhi
  pending hai — steps [SETUP.md](SETUP.md) mein hain.
- **Sveltia + token wala tareeka:** token sirf **apne browser** mein
  daalo, wahi rehta hai. Token banao to fine-grained banao:
  sirf `Jaadugar-comics` repo, sirf Contents read/write permission,
  chhoti expiry ke saath. Token leak lage to GitHub se turant
  revoke karke naya banao.
- **Decap + OAuth proxy wala tareeka:** OAuth Client Secret sirf proxy
  ki environment settings mein rehta hai, repo/code mein kabhi nahi.

## Website aur repo
- Repo public hai: jo file repo mein hai, woh sab dekh sakte hain.
  Private cheez (number, password, personal photo) repo mein mat rakho.
- Website par phone number / WhatsApp number publish nahi hai.
  Contact sirf Instagram @jaadugar_41 se hai.
- Temporary Email tool ke email lagbhag 1 ghante mein expire ho jate
  hain — use bank/Instagram/Gmail jaise important account ke liye
  kabhi use mat karo.
- Comments/likes/newsletter/accounts nahi jode gaye, kyunki unke liye
  asli backend (Supabase) chahiye jo abhi approve nahi hua hai —
  fake counters nahi dikhaye jate.

## Agar kuch galat ho jaye
- Token/secret kahin bhej diya → pehle GitHub se revoke karo, phir naya banao.
- Galat post live ho gaya → Muse ko bolo, status `draft` karke hata dega
  (git history mein purana version rehta hai, kuch khoya nahi jaata).
