/* MANDALA CHANNEL — SUPABASE CONFIGURATION */
window.MANDALA_CONFIG={
  SUPABASE_URL:"https://roeckoabffhyctfkvbhw.supabase.co",
  SUPABASE_PUBLISHABLE_KEY:"sb_publishable_rtbdvp4WdU4xMjn9Hyz4SQ_zIWkzWAr",
  SUPABASE_ANON_KEY:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJvZWNrb2FiZmZoeWN0Zmt2Ymh3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY2MjEyOTAsImV4cCI6MjEwMjE5NzI5MH0.w0CnoI8rTk0B-Jw44Eq96h2sriVJFUI36JUA2UUryjU"
};

/* Homepage visual bootstrap. Legacy HTML is only a structural fallback.
   Do not let it paint and then get replaced by live Supabase content. */
if(location.pathname.endsWith("/index.html")||location.pathname.endsWith("/")){
  const bootstrap=document.createElement("style");
  bootstrap.id="mandala-home-bootstrap";
  bootstrap.textContent=`
    body[data-base="./"] main{opacity:0!important;visibility:hidden!important}
    body[data-base="./"].homepage-ready main{opacity:1!important;visibility:visible!important}
    body[data-base="./"] main .reveal,
    body[data-base="./"] main .revealItem,
    body[data-base="./"] main .reveal.is-visible,
    body[data-base="./"] main .reveal.visible,
    body[data-base="./"] main .revealItem.is-visible,
    body[data-base="./"] main .revealItem.visible{
      opacity:1!important;transform:none!important;transition:none!important
    }
  `;
  document.head.appendChild(bootstrap);

  /* One controlled hero background layer. */
  const style=document.createElement("style");
  style.id="mandala-home-hero-layer";
  style.textContent=`
    body[data-base="./"] .hero{
      position:relative!important;isolation:isolate!important;min-width:0!important;overflow:hidden!important;
      background-color:var(--hero-background-color,#082d56)!important;
      background-image:linear-gradient(90deg,var(--hero-background-color,#082d56) 0%,var(--hero-background-color,#082d56) 28%,transparent 87%)!important;
      background-position:center!important;background-size:cover!important;background-repeat:no-repeat!important;
    }
    body[data-base="./"] .hero::before{content:none!important;display:none!important}
    body[data-base="./"] .hero::after{
      content:""!important;display:block!important;position:absolute!important;inset:0!important;z-index:0!important;
      pointer-events:none!important;background-image:var(--hero-overlay-image,none)!important;
      background-position:center!important;background-size:cover!important;background-repeat:no-repeat!important;
      opacity:var(--hero-overlay-opacity,.18)!important;
    }
    body[data-base="./"] .heroGrid{position:relative!important;z-index:1!important;min-width:0!important}
    body[data-base="./"] .hero .heroCopy{position:relative!important;z-index:2!important;min-width:0!important;color:#fff!important}
    body[data-base="./"] .hero .visual{position:relative!important;z-index:3!important;isolation:isolate!important;min-width:0!important}
    body[data-base="./"] .hero .visual>div{z-index:4!important}
    body[data-base="./"] .hero .visual img{filter:none!important}
    body[data-base="./"] .hero .k{color:#e2bd68!important}
    body[data-base="./"] .hero h1{color:#fff!important;text-shadow:0 2px 20px rgba(0,0,0,.28)!important}
    body[data-base="./"] .hero p{color:#fff!important}
    body[data-base="./"] .hero .btn,body[data-base="./"] .hero .btn.primary{background:#fff!important;border-color:#fff!important;color:#082d56!important}
    body[data-base="./"] .hero .btn:hover{background:#f4f7fa!important;color:#082d56!important}
    @media(max-width:1100px){body[data-base="./"] .hero{background-image:linear-gradient(90deg,var(--hero-background-color,#082d56) 0%,var(--hero-background-color,#082d56) 30%,transparent 88%)!important}}
    @media(max-width:760px){body[data-base="./"] .hero{background-image:linear-gradient(180deg,var(--hero-background-color,#082d56) 0%,var(--hero-background-color,#082d56) 34%,transparent 84%)!important}}
  `;
  document.head.appendChild(style);
}
