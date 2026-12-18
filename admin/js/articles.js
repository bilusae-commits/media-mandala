import "./cms-service.js?v=20261218.4";
const CMS=window.MandalaCMS,$=id=>document.getElementById(id);
const container=$("articles-container"),message=$("page-message"),newButton=$("new-article-button"),logoutButton=$("logout-button"),refreshButton=$("refresh"),searchInput=$("search"),statusFilter=$("status-filter"),categoryFilter=$("category-filter"),resultCount=$("result-count");
let profile=null,allArticles=[],activeStatus="all";
const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;");
const date=v=>{if(!v)return"-";const d=new Date(v);return Number.isNaN(d.getTime())?"-":d.toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"})};
const label=s=>({draft:"Draf",review:"Peninjauan",published:"Terbit",archived:"Diarsipkan"}[s]||s||"-");
const badge=s=>{const v=String(s||"draft").toLowerCase();return `<span class="badge badge-${["draft","review","published","archived"].includes(v)?v:"draft"}">${esc(label(v))}</span>`};
function msg(t,type=""){if(!message)return;message.textContent=t;message.className=`message ${type}`.trim()}
function stats(data){const c=s=>data.filter(a=>String(a.status||"draft").toLowerCase()===s).length;$("stat-total").textContent=data.length;$("stat-draft").textContent=c("draft");$("stat-review").textContent=c("review");$("stat-published").textContent=c("published");$("stat-archived").textContent=c("archived");$("stat-featured").textContent=data.filter(a=>a.featured).length}
function cats(data){const list=[...new Map(data.filter(a=>a.category_id).map(a=>[a.category_id,a.categories?.name||"Tanpa nama"])).entries()];categoryFilter.innerHTML='<option value="all">Semua kategori</option>'+list.sort((a,b)=>a[1].localeCompare(b[1],"id")).map(([id,n])=>`<option value="${esc(id)}">${esc(n)}</option>`).join("")}
function filtered(){const q=(searchInput?.value||"").trim().toLowerCase(),st=statusFilter?.value||"all",cat=categoryFilter?.value||"all";return allArticles.filter(a=>{const s=String(a.status||"draft").toLowerCase();if(activeStatus!=="all"&&(activeStatus==="featured"?!a.featured:s!==activeStatus))return false;if(st!=="all"&&s!==st)return false;if(cat!=="all"&&String(a.category_id)!==cat)return false;return!q||[a.title,a.slug,a.excerpt,a.content,a.categories?.name].some(v=>String(v||"").toLowerCase().includes(q))})}
function row(a){const id=esc(a.id),s=String(a.status||"draft").toLowerCase(),title=esc(a.title||"Tanpa judul"),cat=esc(a.categories?.name||"-"),ex=esc(a.excerpt||a.slug||"");let actions=(s!=="published"||profile?.role==="admin")?`<a class="action" href="article-edit.html?id=${encodeURIComponent(a.id)}">Ubah</a>`:"";if(s!=="published"&&profile?.role==="admin")actions+=`<button class="action" data-action="publish" data-id="${id}">Terbitkan</button>`;if(s==="published"&&profile?.role==="admin")actions+=`<button class="action" data-action="archive" data-id="${id}">Arsipkan</button>`;if(s==="draft")actions+=`<button class="action" data-action="review" data-id="${id}">Kirim Review</button>`;if(s==="review")actions+=`<button class="action" data-action="archive" data-id="${id}">Arsipkan</button>`;if(s!=="published")actions+=`<button class="action danger" data-action="delete" data-id="${id}">Hapus</button>`;return `<tr><td><div class="article-cell">${a.cover_image_url?`<img class="article-thumb" src="${esc(a.cover_image_url)}" alt="">`:'<div class="article-thumb-fallback">ARTIKEL</div>'}<div><div class="article-name">${title}${a.featured?'<span class="featured-mark">★</span>':''}</div><div class="article-sub">${ex}</div></div></div></td><td>${badge(s)}</td><td>${cat}</td><td>${date(a.created_at)}</td><td><div class="actions">${actions}</div></td></tr>`}
function render(data){resultCount.textContent=`${data.length} artikel ditampilkan dari ${allArticles.length}`;if(!data.length){container.innerHTML='<div class="empty"><strong>Tidak ada artikel</strong>Coba ubah filter atau buat artikel baru.</div>';return}container.innerHTML=`<table class="table"><thead><tr><th>Artikel</th><th>Status</th><th>Kategori</th><th>Dibuat</th><th>Aksi</th></tr></thead><tbody>${data.map(row).join("")}</tbody></table>`}
function apply(){render(filtered())}
async function load(){try{msg("Memuat artikel...");allArticles=await CMS.articles();stats(allArticles);cats(allArticles);apply();msg(`${allArticles.length} artikel tersedia.`)}catch(e){console.error(e);container.innerHTML='<div class="empty"><strong>Gagal memuat artikel</strong>Periksa koneksi Supabase dan Console.</div>';msg(e?.message||"Gagal memuat artikel.","error")}}
function isSafeArticleMediaPath(path){const p=String(path||"").trim(),uuid="[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}",ext="[a-z0-9]{1,8}";return new RegExp("^(?:covers/[a-z0-9-]+/"+uuid+"\\."+ext+"|"+uuid+"/"+uuid+"\\."+ext+")$","i").test(p)}
async function articleMediaStillReferenced(db,asset){
 const path=String(asset.storage_path||"").trim(),url=String(asset.file_url||asset.image_url||"").trim(),needles=[path,url].filter(Boolean);
 const checks=[
  ["articles",["cover_image_url","content"]],
  ["article_media",["file_url","image_url","storage_path"]],
  ["media",["file_url","storage_path"]],
  ["categories",["image_url"]],
  ["videos",["thumbnail_url"]],
  ["podcasts",["cover_image_url","audio_url"]],
  ["playlists",["cover_image_url"]],
  ["homepage_banners",["image_url","image_key"]],
  ["homepage_settings",["hero_image_main","hero_image_secondary","hero_image_tertiary","hero_overlay_image","hero_image_main_key","hero_image_secondary_key","hero_image_tertiary_key","hero_overlay_image_key"]]
 ];
 for(const[table,columns]of checks){
  const filters=columns.flatMap(column=>needles.map(needle=>column+".ilike.%"+needle+"%"));
  const{data,error}=await db.from(table).select("id").or(filters.join(",")).limit(1).maybeSingle();
  if(error)throw new Error("Referensi foto pada "+table+" tidak dapat diperiksa; file dipertahankan.");
  if(data)return true;
 }
 return false
}
async function deleteArticleAndCleanupMedia(id){
 const db=await MandalaSupabase.getClient();
 const{data:assets,error}=await db.from("article_media").select("storage_path,file_url,image_url").eq("article_id",id);
 if(error)throw error;
 await CMS.deleteArticle(id);
 let warning=false,kept=0;
 for(const asset of assets||[]){const path=String(asset.storage_path||"").trim();if(!path)continue;if(!isSafeArticleMediaPath(path)){warning=true;continue}try{if(await articleMediaStillReferenced(db,asset)){kept++;continue}const{error:removeError}=await db.storage.from("article-media").remove([path]);if(removeError)warning=true}catch(e){console.warn("File foto artikel belum berhasil dibersihkan:",e);warning=true}}
 return{warning,kept,files:(assets||[]).filter(x=>x.storage_path).length}
}

async function action(type,id){try{if(type==="publish"&&profile?.role!=="admin")throw new Error("Hanya Admin yang dapat menerbitkan artikel.");let successMessage="Aksi berhasil.",successType="success";if(type==="delete"){if(!confirm("Yakin ingin menghapus artikel ini?"))return;const cleanup=await deleteArticleAndCleanupMedia(id);if(cleanup.warning||cleanup.kept){successType="warning";successMessage="Artikel dihapus. Sebagian file foto dipertahankan atau belum berhasil dibersihkan karena masih dipakai konten lain atau pemeriksaan gagal."}else successMessage="Artikel dan foto pendukung yang tidak lagi digunakan berhasil dihapus."}else if(type==="publish"){await CMS.changeStatus("articles",id,"published")}else if(type==="review"){await CMS.changeStatus("articles",id,"review")}else if(type==="archive"){await CMS.changeStatus("articles",id,"archived")}else return;await load();msg(successMessage,successType)}catch(e){console.error(e);msg(e?.message||"Aksi gagal.","error")}}
container?.addEventListener("click",e=>{const b=e.target.closest("[data-action]");if(b)action(b.dataset.action,b.dataset.id)});
document.querySelectorAll(".status-tab,[data-status-card]").forEach(b=>b.addEventListener("click",()=>{activeStatus=b.dataset.status||b.dataset.statusCard||"all";document.querySelectorAll(".status-tab").forEach(x=>x.classList.toggle("active",x.dataset.status===activeStatus));if(statusFilter)statusFilter.value="all";apply()}));
searchInput?.addEventListener("input",apply);statusFilter?.addEventListener("change",()=>{activeStatus="all";document.querySelectorAll(".status-tab").forEach(x=>x.classList.toggle("active",x.dataset.status==="all"));apply()});categoryFilter?.addEventListener("change",apply);refreshButton?.addEventListener("click",load);$("clear-filters")?.addEventListener("click",()=>{searchInput.value="";statusFilter.value="all";categoryFilter.value="all";activeStatus="all";document.querySelectorAll(".status-tab").forEach(x=>x.classList.toggle("active",x.dataset.status==="all"));apply()});newButton?.addEventListener("click",()=>location.href="article-edit.html");logoutButton?.addEventListener("click",()=>CMS.logout());
async function init(){try{profile=await CMS.requireStaff();if(!profile)return;$("side-name").textContent=profile.full_name||profile.user?.email||"Pengguna";$("side-role").textContent=profile.role||"-";$("top-user").textContent=profile.full_name||profile.user?.email||"";await load()}catch(e){console.error(e);msg(e?.message||"Gagal membuka halaman artikel.","error")}}init();