# Security Notes

- GitHub Pages static hosting hai — server, database ya private login
  yahan nahi hota. Isliye koi fake password login nahi banaya gaya.
- Admin (Decap/Sveltia CMS) GitHub account se login karta hai.
  OAuth Client Secret sirf OAuth proxy ki settings mein rehta hai,
  repo/code mein kabhi nahi.
- Personal access token, password ya secret kabhi:
  - code ya config file mein mat daalo
  - chat/screenshot mein mat bhejo
  - kisi ke saath share mat karo
- Token banao to fine-grained banao: sirf `Jaadugar-comics` repo,
  sirf Contents read/write permission, expiry ke saath.
- Website par phone number / WhatsApp number publish nahi hai.
  Contact sirf Instagram @jaadugar_41 se hai.
- Comments/likes/newsletter nahi jode gaye, kyunki unke liye asli
  backend chahiye — fake counters nahi dikhaye jate.
- Repo public hai: jo file repo mein hai, woh sab dekh sakte hain.
  Private cheez repo mein mat rakho.
