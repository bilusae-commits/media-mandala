(function(){
  "use strict";
  const API=(window.MANDALA_CONFIG?.SUPABASE_URL||"https://roeckoabffhyctfkvbhw.supabase.co").replace(/\/$/,"");
  const ENDPOINT=API+"/functions/v1/homepage-cover-upload";
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const $=id=>document.getElementById(id);
  async function token(){const db=await MandalaSupabase.getClient();const {data,error}=await db.auth.getSession();if(error)throw error;if(!data.session?.access_token)throw Error("Sesi Admin berakhir. Silakan masuk kembali.");return data.session.access_token}
  async function upload(file,action="upload",key=""){
    if(action==="upload"&&file){if(file.size>10*1024*1024)throw Error("Gambar maksimal 10 MB.");if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type))throw Error("Gambar harus JPG, PNG, WebP, atau GIF.");}
    const auth=await MandalaCMS.getCurrentAuth();if(auth?.role!=="admin")throw Error("Hanya Admin yang dapat mengelola banner.");
    const fd=new FormData();fd.append("action",action);if(file)fd.append("file",file);if(action==="upload")fd.append("slot","banner");if(key)fd.append("key",key);
    const response=await fetch(ENDPOINT,{method:"POST",headers:{Authorization:"Bearer "+await token()},body:fd});
    const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw Error(data.error||"Permintaan penyimpanan gambar gagal.");return data;
  }
  function notice(root,msg,error=false){const el=root.querySelector("[data-banner-notice]");if(el){el.textContent=msg;el.className="banner-notice"+(error?" error":"")}}
  function renderRows(root,items){
    const list=root.querySelector("[data-banner-list]");
    if(!items.length){list.innerHTML='<div class="banner-empty">Belum ada banner. Unggah gambar pertama untuk ditampilkan di Beranda.</div>';return}
    list.innerHTML=items.map((item,i)=>'<article class="banner-admin-row" data-id="'+esc(item.id)+'"><div class="banner-admin-thumb"><img src="'+esc(API+'/functions/v1/homepage-cover-image?url='+encodeURIComponent(item.image_url))+'" alt="Pratinjau banner '+(i+1)+'"></div><div class="banner-admin-fields"><label>Urutan tampil<input type="number" min="1" step="1" data-order value="'+(Number(item.sort_order)||i+1)+'"></label><label>Tautan saat gambar diklik<input type="url" data-target placeholder="https:// atau /halaman.html" value="'+esc(item.target_url||"")+'"></label><label class="banner-admin-active"><input type="checkbox" data-active '+(item.is_active?"checked":"")+'> Tampilkan di Beranda</label><div class="banner-admin-actions"><button type="button" class="btn btn-primary" data-save>Simpan</button><button type="button" class="btn btn-ghost" data-delete>Hapus</button></div></div></article>').join("");
    list.querySelectorAll(".banner-admin-row").forEach(row=>{
      const id=row.dataset.id;
      row.querySelector("[data-save]").addEventListener("click",async()=>{const button=row.querySelector("[data-save]");button.disabled=true;try{await MandalaCMS.update("homepage_banners",id,{sort_order:Math.max(1,Number(row.querySelector("[data-order]").value)||1),target_url:row.querySelector("[data-target]").value.trim()||null,is_active:row.querySelector("[data-active]").checked,updated_at:new Date().toISOString()});notice(root,"Pengaturan banner berhasil disimpan.");await load(root)}catch(e){notice(root,e.message,true)}finally{button.disabled=false}});
      row.querySelector("[data-delete]").addEventListener("click",async()=>{if(!confirm("Hapus banner ini dari Beranda?"))return;try{const item=items.find(x=>String(x.id)===id);await MandalaCMS.remove("homepage_banners",id);let cleanupWarning=false;try{if(item?.image_key)await upload(null,"delete",item.image_key)}catch(cleanupError){cleanupWarning=true;console.warn("Banner file cleanup failed:",cleanupError)}await load(root);notice(root,cleanupWarning?"Banner dihapus dari Beranda, tetapi berkas lama belum berhasil dibersihkan.":"Banner berhasil dihapus.",cleanupWarning)}catch(e){notice(root,e.message,true)}});
    });
  }
  async function load(root){const items=await MandalaCMS.select("homepage_banners","id,image_url,image_key,target_url,sort_order,is_active,created_at");items.sort((a,b)=>(Number(a.sort_order)||0)-(Number(b.sort_order)||0)||new Date(a.created_at)-new Date(b.created_at));renderRows(root,items)}
  window.initHomepageBanners=async function(root){
    const auth=await MandalaCMS.getCurrentAuth();if(auth?.role!=="admin"){root.innerHTML='<div class="banner-notice error">Pengelolaan banner hanya tersedia untuk Admin.</div>';return}
    root.innerHTML='<div class="banner-admin"><div class="banner-upload-line"><label class="btn btn-primary">Pilih gambar banner<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden data-banner-file></label><span>JPG, PNG, WebP, GIF · maksimal 10 MB per gambar</span></div><div class="banner-notice" data-banner-notice>Banner ini berdiri sendiri dan tidak mengambil gambar dari Artikel.</div><div data-banner-list></div></div>';
    const input=root.querySelector("[data-banner-file]");
    input.addEventListener("change",async()=>{const file=input.files?.[0];if(!file)return;notice(root,"Mengunggah gambar banner…");let uploadedKey=null;try{const data=await upload(file);uploadedKey=data.key;const current=await MandalaCMS.select("homepage_banners","sort_order");const next=Math.max(0,...current.map(x=>Number(x.sort_order)||0))+1;await MandalaCMS.insert("homepage_banners",{image_url:data.url,image_key:data.key,sort_order:next,is_active:true});uploadedKey=null;notice(root,"Banner berhasil diunggah dan disimpan.");await load(root)}catch(e){if(uploadedKey){try{await upload(null,"delete",uploadedKey)}catch(cleanupError){console.warn("Unlinked banner upload cleanup failed:",cleanupError)}}notice(root,e.message,true)}finally{input.value=""}});
    try{await load(root)}catch(e){notice(root,e.message,true)}
  };
})();