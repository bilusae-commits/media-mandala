(function(){
  "use strict";
  const cfg=window.MANDALA_CONFIG||{},api=(cfg.SUPABASE_URL||"").replace(/\/$/,""),key=cfg.SUPABASE_ANON_KEY||cfg.SUPABASE_PUBLISHABLE_KEY;
  const root=document.getElementById("mandalaPromoStrip"),track=document.getElementById("mandalaPromoTrack"),proxy=api+"/functions/v1/homepage-cover-image";
  if(!root||!track||!api||!key)return;
  
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let slides=[],index=0,timer=null;
  const imageUrl=url=>proxy+"?url="+encodeURIComponent(String(url||"").trim());
  const stop=()=>{if(timer){clearInterval(timer);timer=null}};
  const start=()=>{stop();if(slides.length>1&&!document.hidden&&!matchMedia("(prefers-reduced-motion: reduce)").matches)timer=setInterval(()=>go(index+1),5000)};
  function go(next){index=(next+slides.length)%slides.length;track.querySelectorAll(".mandala-promo-slide").forEach((slide,i)=>slide.classList.toggle("is-active",i===index));root.querySelectorAll("[data-banner-dot]").forEach((dot,i)=>dot.setAttribute("aria-current",String(i===index)))}
  function render(){
    if(!slides.length){track.innerHTML="";root.querySelector(".homepage-banner-controls")?.remove();return}
    track.innerHTML=slides.map((item,i)=>{const img='<img src="'+esc(imageUrl(item.image_url))+'" alt="Banner Mandala '+(i+1)+'" '+(i===0?'fetchpriority="high"':'loading="lazy")+'>';const href=String(item.target_url||"").trim();if(href&&!/^\s*javascript:/i.test(href)&&!/^\s*data:/i.test(href))return '<a class="mandala-promo-slide'+(i===0?' is-active':'')+'" href="'+esc(href)+'" '+(/^https?:\/\//i.test(href)?'target="_blank" rel="noopener noreferrer"':'')+'>'+img+'</a>';return '<div class="mandala-promo-slide'+(i===0?' is-active':'')+'">'+img+'</div>'}).join("");
    let controls=root.querySelector(".homepage-banner-controls");
    if(slides.length>1){if(!controls){controls=document.createElement("div");controls.className="homepage-banner-controls";controls.innerHTML='<button type="button" class="mandala-promo-arrow is-prev" data-banner-prev aria-label="Banner sebelumnya">‹</button><div class="homepage-banner-dots"></div><button type="button" class="mandala-promo-arrow is-next" data-banner-next aria-label="Banner berikutnya">›</button>';root.appendChild(controls);controls.querySelector("[data-banner-prev]").addEventListener("click",()=>{go(index-1);start()});controls.querySelector("[data-banner-next]").addEventListener("click",()=>{go(index+1);start()})}controls.querySelector(".homepage-banner-dots").innerHTML=slides.map((_,i)=>'<button type="button" data-banner-dot="'+i+'" aria-label="Tampilkan banner '+(i+1)+'"></button>').join("");controls.querySelectorAll("[data-banner-dot]").forEach(dot=>dot.addEventListener("click",()=>{go(Number(dot.dataset.bannerDot));start()}))}else controls?.remove();
    go(0);start();
  }
  root.addEventListener("mouseenter",stop);root.addEventListener("mouseleave",start);root.addEventListener("focusin",stop);root.addEventListener("focusout",start);document.addEventListener("visibilitychange",()=>document.hidden?stop():start());
  async function init(){try{const r=await fetch(api+"/rest/v1/homepage_banners?select=id,image_url,target_url,sort_order&is_active=eq.true&order=sort_order.asc,created_at.asc",{headers:{apikey:key,Authorization:"Bearer "+key,Accept:"application/json"}});if(!r.ok)throw Error("Banner HTTP "+r.status);const rows=await r.json();slides=rows.filter(item=>/^https:\/\//i.test(String(item.image_url||"")));render()}catch(e){console.warn("Banner Beranda belum dapat dimuat:",e)}}
  init();
})();