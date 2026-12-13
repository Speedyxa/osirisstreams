/* ============ DB ============ */
const DB={
  users:JSON.parse(localStorage.getItem('np_users')||'null')||[{id:1,user:'admin',pass:'1r9o7k1u',credits:999}],
  platforms:JSON.parse(localStorage.getItem('np_platforms')||'null')||[
    {id:1,name:'Netflix',color:'#e50914',letter:'N'},
    {id:2,name:'Prime Video',color:'#00a8e1',letter:'P'},
    {id:3,name:'Disney+',color:'#113ccf',letter:'D+'},
    {id:4,name:'HBO Max',color:'#b535f6',letter:'H'},
    {id:5,name:'Apple TV+',color:'#555',letter:'A'},
    {id:6,name:'Max',color:'#002be7',letter:'M'}
  ],
  movies:JSON.parse(localStorage.getItem('np_movies')||'[]'),
  series:JSON.parse(localStorage.getItem('np_series')||'[]'),
  channels:JSON.parse(localStorage.getItem('np_channels')||'[]'),
  tvCodes:JSON.parse(localStorage.getItem('np_tvcodes')||'[]')
};

function saveDB(){
  localStorage.setItem('np_users',JSON.stringify(DB.users));
  localStorage.setItem('np_platforms',JSON.stringify(DB.platforms));
  localStorage.setItem('np_movies',JSON.stringify(DB.movies));
  localStorage.setItem('np_series',JSON.stringify(DB.series));
  localStorage.setItem('np_channels',JSON.stringify(DB.channels));
  localStorage.setItem('np_tvcodes',JSON.stringify(DB.tvCodes));
  updateCloudStatus();
}

/* ============ FIREBASE ============ */
function saveItemToCloud(collection, item){
  if(window.OSIRIS_READY){
    cloudSave(collection, item).then(ok=>{
      if(ok) flashCloud('✅ Guardado en la nube');
    });
  }
}
function deleteItemFromCloud(collection, id){
  if(window.OSIRIS_READY) cloudDelete(collection, id);
}

function flashCloud(msg){
  let t=document.getElementById('cloudToast');
  if(!t){
    t=document.createElement('div');
    t.id='cloudToast';
    t.style.cssText='position:fixed;top:20px;right:20px;padding:12px 20px;background:linear-gradient(135deg,#10b981,#22d3ee);color:#fff;border-radius:12px;font-weight:600;font-size:13px;z-index:9999;box-shadow:0 10px 30px rgba(16,185,129,0.4);transition:opacity .3s';
    document.body.appendChild(t);
  }
  t.textContent=msg;t.style.opacity='1';
  setTimeout(()=>{t.style.opacity='0';},2500);
}

function updateCloudStatus(){
  const el=document.getElementById('cloudStatus');
  if(!el)return;
  if(window.OSIRIS_READY){
    el.innerHTML='<span style="color:#10b981">●</span> Conectado a Firebase';
  }else{
    el.innerHTML='<span style="color:#f59e0b">●</span> Solo local (esperando Firebase...)';
  }
}

function waitForFirebase(){
  return new Promise(resolve=>{
    if(window.OSIRIS_READY) return resolve(true);
    window.addEventListener('firebaseReady',()=>resolve(true),{once:true});
    setTimeout(()=>resolve(false), 5000);
  });
}

(async function(){
  const ready = await waitForFirebase();
  updateCloudStatus();
  if(ready){
    const ok = await cloudSyncDown();
    if(ok){
      DB.users = JSON.parse(localStorage.getItem('np_users')||'null')||DB.users;
      DB.platforms = JSON.parse(localStorage.getItem('np_platforms')||'null')||DB.platforms;
      DB.movies = JSON.parse(localStorage.getItem('np_movies')||'[]');
      DB.series = JSON.parse(localStorage.getItem('np_series')||'[]');
      DB.channels = JSON.parse(localStorage.getItem('np_channels')||'[]');
      DB.tvCodes = JSON.parse(localStorage.getItem('np_tvcodes')||'[]');
      console.log('☁️ Admin sincronizado desde Firebase');
      renderAll();
    }
  }
})();

/* ============ LOGIN ============ */
function checkAdminSession(){
  const s=sessionStorage.getItem('np_admin_session');
  if(!s){
    if(!document.getElementById('adminLogin')){window.location.href='index.html';}
    return false;
  }
  return true;
}
function adminLogin(e){
  e.preventDefault();
  const u=document.getElementById('au').value.trim();
  const p=document.getElementById('ap').value;
  if(u==='admin'&&p==='1r9o7k1u'){
    sessionStorage.setItem('np_admin_session','1');
    window.location.href='index.html';
  }else alert('Credenciales incorrectas');
}
function adminLogout(){sessionStorage.removeItem('np_admin_session');window.location.href='index.html';}

/* ============ TIME ============ */
function updateTime(){
  const el=document.getElementById('mxTime');
  if(!el)return;
  el.textContent='🇲🇽 '+new Date().toLocaleString('es-MX',{timeZone:'America/Mexico_City',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
}
setInterval(updateTime,1000);updateTime();

/* ============ DASHBOARD ============ */
function renderDashboard(){
  const el=(id)=>document.getElementById(id);
  if(el('sUsers'))el('sUsers').textContent=DB.users.length;
  if(el('sMovies'))el('sMovies').textContent=DB.movies.length;
  if(el('sSeries'))el('sSeries').textContent=DB.series.length;
  if(el('sChannels'))el('sChannels').textContent=DB.channels.length;
}

/* ============ PELICULAS CON TMDB ============ */
function renderMovies(){
  const tbody=document.getElementById('moviesTable');
  if(!tbody)return;
  tbody.innerHTML=DB.movies.length===0
    ?'<tr><td colspan="5"><div class="empty-state"><i class="fas fa-film"></i><p>Sin películas</p></div></td></tr>'
    :DB.movies.map(m=>{const pl=DB.platforms.find(p=>p.name===m.platform);return`<tr>
      <td>${m.poster&&m.poster.startsWith('http')?`<img src="${m.poster}" style="width:40px;height:60px;object-fit:cover;border-radius:8px">`:`<div style="width:40px;height:60px;border-radius:8px;background:${pl?pl.color:'#333'};display:flex;align-items:center;justify-content:center;font-size:20px">${m.poster||'🎬'}</div>`}</td>
      <td><strong>${m.title}</strong><br><small style="color:var(--text-secondary)">${(m.synopsis||'').substring(0,50)}...</small></td>
      <td>${m.year||'-'}</td>
      <td><span class="badge-platform" style="background:${pl?pl.color:'#333'}">${m.platform||'-'}</span></td>
      <td><div class="table-actions"><button class="btn btn-secondary btn-sm" onclick="editMovie(${m.id})"><i class="fas fa-edit"></i></button><button class="btn btn-danger btn-sm" onclick="delItem('movies',${m.id})"><i class="fas fa-trash"></i></button></div></td>
    </tr>`}).join('');
}

function movieFormHTML(m){
  return`<div class="form-group">
    <label class="form-label">🔍 Buscar en TMDB</label>
    <div class="tmdb-search-container">
      <input id="tmdbSearchMovie" class="form-input" placeholder="Escribe el nombre de la película..." style="padding-left:40px">
      <i class="fas fa-search" style="position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--text-muted)"></i>
      <div class="tmdb-results" id="tmdbResults"></div>
    </div>
    <div class="form-hint">Busca películas reales. Al seleccionar, se autocompletan los campos.</div>
  </div>
  <div class="form-group"><label class="form-label">Título *</label><input id="fTitle" class="form-input" value="${m?m.title:''}" placeholder="Ej: Dune Parte 3"></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
    <div class="form-group"><label class="form-label">Año</label><input id="fYear" class="form-input" type="number" value="${m?m.year:2026}"></div>
    <div class="form-group"><label class="form-label">Plataforma</label><select id="fPlatform" class="form-select">${DB.platforms.map(p=>`<option ${m&&p.name===m.platform?'selected':''}>${p.name}</option>`).join('')}</select></div>
  </div>
  <div class="form-group"><label class="form-label">URL del Poster</label><input id="fPoster" class="form-input" value="${m&&m.poster?m.poster:''}" placeholder="https://image.tmdb.org/..."></div>
  <div class="form-group"><label class="form-label">Sinopsis</label><textarea id="fSyn" class="form-textarea">${m?m.synopsis:''}</textarea></div>
  <div class="form-group"><label class="form-label">URL de Reproducción *</label><input id="fUrl" class="form-input" value="${m?m.url:''}" placeholder="https://..."></div>
  <div class="form-group"><label class="form-label">URL Trailer</label><input id="fTrailer" class="form-input" value="${m?m.trailer:''}" placeholder="https://www.youtube.com/embed/..."></div>`;
}

function openMovieForm(){
  document.getElementById('modalTitle').innerHTML='<i class="fas fa-film"></i> Nueva Película';
  document.getElementById('formContent').innerHTML=movieFormHTML()+`<div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px"><button class="btn btn-secondary" onclick="closeForm()">Cancelar</button><button class="btn btn-primary" onclick="saveMovie()"><i class="fas fa-save"></i> Guardar</button></div>`;
  document.getElementById('formModal').classList.add('active');
  setTimeout(()=>setupTmdbSearch('tmdbSearchMovie','tmdbResults','movie'),100);
}

function editMovie(id){
  const m=DB.movies.find(x=>x.id===id);
  document.getElementById('modalTitle').innerHTML='<i class="fas fa-edit"></i> Editar Película';
  document.getElementById('formContent').innerHTML=movieFormHTML(m)+`<div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px"><button class="btn btn-secondary" onclick="closeForm()">Cancelar</button><button class="btn btn-primary" onclick="updateMovie(${id})"><i class="fas fa-save"></i> Actualizar</button></div>`;
  document.getElementById('formModal').classList.add('active');
  setTimeout(()=>setupTmdbSearch('tmdbSearchMovie','tmdbResults','movie'),100);
}

function collectMovie(){return{title:fTitle.value.trim(),year:fYear.value,platform:fPlatform.value,poster:fPoster.value.trim(),synopsis:fSyn.value,url:fUrl.value.trim(),trailer:fTrailer.value.trim()};}
function saveMovie(){const d=collectMovie();if(!d.title||!d.url){alert('Título y URL obligatorios');return;}d.id=Date.now();DB.movies.push(d);saveDB();saveItemToCloud('movies',d);renderMovies();renderDashboard();closeForm();}
function updateMovie(id){const m=DB.movies.find(x=>x.id===id);Object.assign(m,collectMovie());saveDB();saveItemToCloud('movies',m);renderMovies();closeForm();}

/* ============ SERIES CON TMDB ============ */
function renderSeries(){
  const tbody=document.getElementById('seriesTable');
  if(!tbody)return;
  tbody.innerHTML=DB.series.length===0
    ?'<tr><td colspan="5"><div class="empty-state"><i class="fas fa-tv"></i><p>Sin series</p></div></td></tr>'
    :DB.series.map(s=>{const pl=DB.platforms.find(p=>p.name===s.platform);return`<tr>
      <td>${s.poster&&s.poster.startsWith('http')?`<img src="${s.poster}" style="width:40px;height:60px;object-fit:cover;border-radius:8px">`:`<div style="width:40px;height:60px;border-radius:8px;background:${pl?pl.color:'#333'};display:flex;align-items:center;justify-content:center;font-size:20px">${s.poster||'📺'}</div>`}</td>
      <td><strong>${s.title}</strong><br><small style="color:var(--text-secondary)">${(s.synopsis||'').substring(0,50)}...</small></td>
      <td>${s.seasons||1}</td>
      <td><span class="badge-platform" style="background:${pl?pl.color:'#333'}">${s.platform||'-'}</span></td>
      <td><div class="table-actions"><button class="btn btn-secondary btn-sm" onclick="editSerie(${s.id})"><i class="fas fa-edit"></i></button><button class="btn btn-danger btn-sm" onclick="delItem('series',${s.id})"><i class="fas fa-trash"></i></button></div></td>
    </tr>`}).join('');
}

function serieFormHTML(s){
  return`<div class="form-group">
    <label class="form-label">🔍 Buscar en TMDB</label>
    <div class="tmdb-search-container">
      <input id="tmdbSearchSerie" class="form-input" placeholder="Escribe el nombre de la serie..." style="padding-left:40px">
      <i class="fas fa-search" style="position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--text-muted)"></i>
      <div class="tmdb-results" id="tmdbResults"></div>
    </div>
    <div class="form-hint">Busca series reales. Al seleccionar, se autocompletan los campos.</div>
  </div>
  <div class="form-group"><label class="form-label">Título *</label><input id="fTitle" class="form-input" value="${s?s.title:''}"></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
    <div class="form-group"><label class="form-label">Temporadas</label><input id="fSeasons" class="form-input" type="number" value="${s?s.seasons:1}"></div>
    <div class="form-group"><label class="form-label">Plataforma</label><select id="fPlatform" class="form-select">${DB.platforms.map(p=>`<option ${s&&p.name===s.platform?'selected':''}>${p.name}</option>`).join('')}</select></div>
  </div>
  <div class="form-group"><label class="form-label">URL del Poster</label><input id="fPoster" class="form-input" value="${s&&s.poster?s.poster:''}" placeholder="https://image.tmdb.org/..."></div>
  <div class="form-group"><label class="form-label">Sinopsis</label><textarea id="fSyn" class="form-textarea">${s?s.synopsis:''}</textarea></div>
  <div class="form-group"><label class="form-label">URL Reproducción *</label><input id="fUrl" class="form-input" value="${s?s.url:''}"></div>
  <div class="form-group"><label class="form-label">URL Trailer</label><input id="fTrailer" class="form-input" value="${s?s.trailer:''}"></div>`;
}

function openSerieForm(){
  document.getElementById('modalTitle').innerHTML='<i class="fas fa-tv"></i> Nueva Serie';
  document.getElementById('formContent').innerHTML=serieFormHTML()+`<div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px"><button class="btn btn-secondary" onclick="closeForm()">Cancelar</button><button class="btn btn-primary" onclick="saveSerie()"><i class="fas fa-save"></i> Guardar</button></div>`;
  document.getElementById('formModal').classList.add('active');
  setTimeout(()=>setupTmdbSearch('tmdbSearchSerie','tmdbResults','tv'),100);
}

function editSerie(id){
  const s=DB.series.find(x=>x.id===id);
  document.getElementById('modalTitle').innerHTML='<i class="fas fa-edit"></i> Editar Serie';
  document.getElementById('formContent').innerHTML=serieFormHTML(s)+`<div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px"><button class="btn btn-secondary" onclick="closeForm()">Cancelar</button><button class="btn btn-primary" onclick="updateSerie(${id})"><i class="fas fa-save"></i> Actualizar</button></div>`;
  document.getElementById('formModal').classList.add('active');
  setTimeout(()=>setupTmdbSearch('tmdbSearchSerie','tmdbResults','tv'),100);
}

function collectSerie(){return{title:fTitle.value.trim(),seasons:fSeasons.value,platform:fPlatform.value,poster:fPoster.value.trim(),synopsis:fSyn.value,url:fUrl.value.trim(),trailer:fTrailer.value.trim()};}
function saveSerie(){const d=collectSerie();if(!d.title||!d.url){alert('Título y URL obligatorios');return;}d.id=Date.now();DB.series.push(d);saveDB();saveItemToCloud('series',d);renderSeries();renderDashboard();closeForm();}
function updateSerie(id){const s=DB.series.find(x=>x.id===id);Object.assign(s,collectSerie());saveDB();saveItemToCloud('series',s);renderSeries();closeForm();}

/* ============ CANALES ============ */
function renderChannels(){
  const tbody=document.getElementById('channelsTable');
  if(!tbody)return;
  tbody.innerHTML=DB.channels.length===0
    ?'<tr><td colspan="5"><div class="empty-state"><i class="fas fa-broadcast-tower"></i><p>Sin canales</p></div></td></tr>'
    :DB.channels.map(c=>`<tr>
      <td>${c.logoUrl?`<img src="${c.logoUrl}" style="width:48px;height:48px;object-fit:contain;border-radius:8px;background:rgba(255,255,255,0.05);padding:4px">`:`<div style="width:40px;height:40px;border-radius:8px;background:rgba(255,255,255,0.05);display:flex;align-items:center;justify-content:center;font-size:20px">${c.logo||'📺'}</div>`}</td>
      <td><strong>${c.name}</strong></td>
      <td><span class="badge badge-${c.type}"><i class="fas fa-${c.type==='embed'?'code':'broadcast-tower'}"></i> ${c.type.toUpperCase()}</span></td>
      <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:var(--text-secondary)" title="${c.url}">${c.url}</td>
      <td><div class="table-actions"><button class="btn btn-secondary btn-sm" onclick="editChannel(${c.id})"><i class="fas fa-edit"></i></button><button class="btn btn-danger btn-sm" onclick="delItem('channels',${c.id})"><i class="fas fa-trash"></i></button></div></td>
    </tr>`).join('');
}

function channelFormHTML(c){
  return`<div class="form-group"><label class="form-label">Nombre del Canal *</label><input id="fName" class="form-input" value="${c?c.name:''}" placeholder="Ej: ESPN, Canal 5..." oninput="onChannelNameInput(this.value)"></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
    <div class="form-group"><label class="form-label">Tipo</label><select id="fType" class="form-select"><option value="embed" ${c&&c.type==='embed'?'selected':''}>Embed (iframe)</option><option value="m3u8" ${c&&c.type==='m3u8'?'selected':''}>M3U8 (HLS)</option></select></div>
    <div class="form-group"><label class="form-label">Emoji</label><input id="fLogo" class="form-input" value="${c?c.logo:'📺'}"></div>
  </div>
  <div class="form-group">
    <label class="form-label"><i class="fas fa-globe" style="color:var(--accent)"></i> Buscar Logo Transparente</label>
    <div class="logo-search-container">
      <i class="fas fa-search logo-search-icon"></i>
      <input id="logoSearch" class="logo-search-input" placeholder="Escribe el nombre..." value="${c?c.name:''}" onkeydown="if(event.key==='Enter'){event.preventDefault();searchLogosOnline(this.value)}">
      <button type="button" class="btn btn-primary btn-sm logo-search-btn" onclick="searchLogosOnline(document.getElementById('logoSearch').value)"><i class="fas fa-search"></i> Buscar</button>
    </div>
    <div class="logo-suggestions" id="logoSuggestions"></div>
  </div>
  <div class="form-group">
    <label class="form-label">URL del Logo</label>
    <input id="fLogoUrl" class="form-input" value="${c&&c.logoUrl?c.logoUrl:''}" placeholder="https://...png" oninput="previewLogo(this.value)">
    <div class="image-preview ${c&&c.logoUrl?'has-image':''}" id="logoPreview">
      ${c&&c.logoUrl?`<img src="${c.logoUrl}" alt="Logo">`:'<div class="placeholder"><i class="fas fa-image" style="font-size:24px;margin-bottom:8px;display:block"></i>Vista previa</div>'}
    </div>
  </div>
  <div class="form-group"><label class="form-label">URL del Canal *</label><input id="fUrl" class="form-input" value="${c?c.url:''}" placeholder="https://..."></div>`;
}

let logoSearchTimer=null;
function onChannelNameInput(val){clearTimeout(logoSearchTimer);if(val.length>=3)logoSearchTimer=setTimeout(()=>searchLogosOnline(val),700);}
async function searchLogosOnline(query){
  if(!query||query.trim().length<2){closeLogoSuggestions();return;}
  const box=document.getElementById('logoSuggestions');
  if(!box)return;
  box.innerHTML=`<div style="padding:24px;text-align:center;color:var(--text-secondary)"><span class="spinner"></span><div style="margin-top:12px;font-size:13px">Buscando...</div></div>`;
  box.classList.add('active');
  try{
    const q=encodeURIComponent(query+' logo');
    const api=`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${q}&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=120&format=json&origin=*`;
    const res=await fetch(api);
    const data=await res.json();
    const pages=data.query&&data.query.pages?Object.values(data.query.pages):[];
    const logos=pages.filter(p=>{if(!p.imageinfo||!p.imageinfo[0])return false;const mime=p.imageinfo[0].mime||'';return mime.includes('png')||mime.includes('svg')||mime.includes('webp');}).slice(0,8);
    if(logos.length===0){box.innerHTML=`<div style="padding:24px;text-align:center;color:var(--text-secondary)"><i class="fas fa-search" style="font-size:28px;margin-bottom:12px;display:block;opacity:0.4"></i>No se encontraron logos para "${query}"</div>`;return;}
    box.innerHTML=`<div style="padding:10px 16px;border-bottom:1px solid var(--border);font-size:11px;color:var(--success);font-weight:600"><i class="fas fa-check-circle"></i> ${logos.length} logos encontrados</div>`+logos.map(img=>{const info=img.imageinfo[0];const thumb=info.thumburl||info.url;const full=info.url;const name=img.title.replace('File:','').replace(/\.(png|svg|jpg|jpeg|webp|gif)$/i,'').replace(/_/g,' ').substring(0,50);const type=(info.mime.includes('svg')?'SVG':info.mime.includes('png')?'PNG':'WEBP');const safeUrl=full.replace(/'/g,"\\'");const safeName=name.replace(/'/g,"\\'");return`<div class="logo-suggestion" onclick="selectLogoFromSearch('${safeName}','${safeUrl}')"><img src="${thumb}" alt="${name}" onerror="this.style.opacity=0.3"><div class="logo-suggestion-info"><div class="logo-suggestion-name">${name}</div><div style="font-size:10px;color:var(--text-muted)"><span class="badge badge-embed" style="padding:2px 8px;font-size:9px">${type}</span></div></div><i class="fas fa-download" style="color:var(--accent)"></i></div>`}).join('');
  }catch(e){box.innerHTML=`<div style="padding:24px;text-align:center;color:var(--danger)"><i class="fas fa-exclamation-triangle" style="font-size:24px;margin-bottom:8px;display:block"></i>Error de conexión</div>`;}
}
function selectLogoFromSearch(name,url){const f=document.getElementById('fLogoUrl');if(f){f.value=url;f.dispatchEvent(new Event('input'));}closeLogoSuggestions();const n=document.getElementById('fName');if(n&&!n.value.trim())n.value=name.replace(/[_-]/g,' ').trim();}
function closeLogoSuggestions(){const b=document.getElementById('logoSuggestions');if(b)b.classList.remove('active');}
function previewLogo(url){const p=document.getElementById('logoPreview');if(!p)return;if(url){p.innerHTML=`<img src="${url}" alt="Logo" onerror="this.parentElement.innerHTML='<div class=\\'placeholder\\'><i class=\\'fas fa-exclamation-triangle\\' style=\\'color:var(--warning)\\'></i>Error</div>'">`;p.classList.add('has-image');}else{p.innerHTML='<div class="placeholder"><i class="fas fa-image" style="font-size:24px;margin-bottom:8px;display:block"></i>Vista previa</div>';p.classList.remove('has-image');}}
function openChannelForm(){document.getElementById('modalTitle').innerHTML='<i class="fas fa-broadcast-tower"></i> Nuevo Canal';document.getElementById('formContent').innerHTML=channelFormHTML()+`<div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px"><button class="btn btn-secondary" onclick="closeForm()">Cancelar</button><button class="btn btn-primary" onclick="saveChannel()"><i class="fas fa-save"></i> Guardar</button></div>`;document.getElementById('formModal').classList.add('active');}
function editChannel(id){const c=DB.channels.find(x=>x.id===id);document.getElementById('modalTitle').innerHTML='<i class="fas fa-edit"></i> Editar Canal';document.getElementById('formContent').innerHTML=channelFormHTML(c)+`<div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px"><button class="btn btn-secondary" onclick="closeForm()">Cancelar</button><button class="btn btn-primary" onclick="updateChannel(${id})"><i class="fas fa-save"></i> Actualizar</button></div>`;document.getElementById('formModal').classList.add('active');}
function collectChannel(){return{name:fName.value.trim(),type:fType.value,logo:fLogo.value,logoUrl:fLogoUrl.value.trim(),url:fUrl.value.trim()};}
function saveChannel(){const d=collectChannel();if(!d.name||!d.url){alert('Nombre y URL obligatorios');return;}d.id=Date.now();DB.channels.push(d);saveDB();saveItemToCloud('channels',d);renderChannels();renderDashboard();closeForm();}
function updateChannel(id){const c=DB.channels.find(x=>x.id===id);Object.assign(c,collectChannel());saveDB();saveItemToCloud('channels',c);renderChannels();closeForm();}

/* ============ USUARIOS ============ */
function generatePassword(){const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let p='';for(let i=0;i<6;i++)p+=chars[Math.floor(Math.random()*chars.length)];return p;}

function renderUsers(){
  const tbody=document.getElementById('usersTable');
  if(!tbody)return;
  tbody.innerHTML=DB.users.map(u=>`<tr>
    <td><strong>${u.user}</strong></td>
    <td><code style="background:rgba(255,255,255,0.05);padding:4px 8px;border-radius:6px;font-family:'JetBrains Mono',monospace;font-size:12px;color:var(--accent)">${u.pass}</code></td>
    <td><input type="number" value="${u.credits}" min="0" style="width:80px;padding:8px;border-radius:8px;background:rgba(255,255,255,0.03);border:1px solid var(--border);color:var(--text)" onchange="updCredits(${u.id},this.value)"></td>
    <td><div class="table-actions"><button class="btn btn-secondary btn-sm" onclick="editUser(${u.id})"><i class="fas fa-edit"></i></button>${u.user!=='admin'?`<button class="btn btn-danger btn-sm" onclick="delItem('users',${u.id})"><i class="fas fa-trash"></i></button>`:''}</div></td>
  </tr>`).join('');
}
function updCredits(id,v){const u=DB.users.find(x=>x.id===id);if(u){u.credits=parseInt(v)||0;saveDB();saveItemToCloud('users',u);}}

function openUserForm(){
  const autoPass=generatePassword();
  document.getElementById('modalTitle').innerHTML='<i class="fas fa-user-plus"></i> Nuevo Usuario';
  document.getElementById('formContent').innerHTML=`
    <div class="form-group"><label class="form-label">Usuario</label><input id="fUser" class="form-input" placeholder="Nombre del usuario"></div>
    <div class="form-group">
      <label class="form-label">Contraseña (generada automáticamente)</label>
      <div style="display:flex;gap:10px">
        <input id="fPass" class="form-input" value="${autoPass}" style="font-family:'JetBrains Mono',monospace;font-size:18px;letter-spacing:3px;text-align:center;font-weight:700;color:var(--accent)" readonly>
        <button type="button" class="btn btn-secondary" onclick="document.getElementById('fPass').value=generatePassword()" style="white-space:nowrap"><i class="fas fa-sync-alt"></i> Nueva</button>
      </div>
      <div class="form-hint">Se genera sola. Puedes regenerarla con el botón.</div>
    </div>
    <div class="form-group"><label class="form-label">Créditos (1 = 1 mes)</label><input id="fCredits" class="form-input" type="number" value="1"></div>
    <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px">
      <button class="btn btn-secondary" onclick="closeForm()">Cancelar</button>
      <button class="btn btn-primary" onclick="saveUser()"><i class="fas fa-save"></i> Guardar</button>
    </div>`;
  document.getElementById('formModal').classList.add('active');
}
function saveUser(){const u=fUser.value.trim(),p=fPass.value,c=parseInt(fCredits.value)||1;if(!u||!p){alert('Completa todos los campos');return;}if(DB.users.find(x=>x.user===u)){alert('Usuario ya existe');return;}const newUser={id:Date.now(),user:u,pass:p,credits:c};DB.users.push(newUser);saveDB();saveItemToCloud('users',newUser);renderUsers();renderDashboard();closeForm();}
function editUser(id){const u=DB.users.find(x=>x.id===id);document.getElementById('modalTitle').innerHTML='<i class="fas fa-user-edit"></i> Editar Usuario';document.getElementById('formContent').innerHTML=`<div class="form-group"><label class="form-label">Usuario</label><input id="fUser" class="form-input" value="${u.user}"></div><div class="form-group"><label class="form-label">Contraseña</label><input id="fPass" class="form-input" value="${u.pass}"></div><div class="form-group"><label class="form-label">Créditos</label><input id="fCredits" class="form-input" type="number" value="${u.credits}"></div><div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px"><button class="btn btn-secondary" onclick="closeForm()">Cancelar</button><button class="btn btn-primary" onclick="updateUser(${id})"><i class="fas fa-save"></i> Actualizar</button></div>`;document.getElementById('formModal').classList.add('active');}
function updateUser(id){const u=DB.users.find(x=>x.id===id);u.user=fUser.value.trim();u.pass=fPass.value;u.credits=parseInt(fCredits.value)||0;saveDB();saveItemToCloud('users',u);renderUsers();closeForm();}

/* ============ PLATAFORMAS ============ */
function renderPlatforms(){
  const grid=document.getElementById('platformsGrid');
  if(!grid)return;
  grid.innerHTML=DB.platforms.map(p=>`<div class="grid-item"><div class="grid-item-image" style="background:${p.color}">${p.letter}</div><div class="grid-item-content"><div class="grid-item-title">${p.name}</div><div class="grid-item-actions"><button class="btn btn-secondary btn-sm" onclick="editPlatform(${p.id})"><i class="fas fa-edit"></i></button><button class="btn btn-danger btn-sm" onclick="delItem('platforms',${p.id})"><i class="fas fa-trash"></i></button></div></div></div>`).join('');
}
function openPlatformForm(){document.getElementById('modalTitle').innerHTML='<i class="fas fa-star"></i> Nueva Plataforma';document.getElementById('formContent').innerHTML=`<div class="form-group"><label class="form-label">Nombre *</label><input id="fName" class="form-input"></div><div class="form-group"><label class="form-label">Letra (1-3)</label><input id="fLetter" class="form-input" maxlength="3"></div><div class="form-group"><label class="form-label">Color</label><input id="fColor" class="form-input" type="color" value="#8b5cf6" style="height:50px;cursor:pointer"></div><div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px"><button class="btn btn-secondary" onclick="closeForm()">Cancelar</button><button class="btn btn-primary" onclick="savePlatform()"><i class="fas fa-save"></i> Guardar</button></div>`;document.getElementById('formModal').classList.add('active');}
function savePlatform(){const n=fName.value.trim(),l=fLetter.value.trim(),c=fColor.value;if(!n||!l){alert('Nombre y letra obligatorios');return;}const np={id:Date.now(),name:n,letter:l,color:c};DB.platforms.push(np);saveDB();saveItemToCloud('platforms',np);renderPlatforms();closeForm();}
function editPlatform(id){const p=DB.platforms.find(x=>x.id===id);document.getElementById('modalTitle').innerHTML='<i class="fas fa-edit"></i> Editar Plataforma';document.getElementById('formContent').innerHTML=`<div class="form-group"><label class="form-label">Nombre</label><input id="fName" class="form-input" value="${p.name}"></div><div class="form-group"><label class="form-label">Letra</label><input id="fLetter" class="form-input" value="${p.letter}"></div><div class="form-group"><label class="form-label">Color</label><input id="fColor" class="form-input" type="color" value="${p.color}" style="height:50px;cursor:pointer"></div><div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px"><button class="btn btn-secondary" onclick="closeForm()">Cancelar</button><button class="btn btn-primary" onclick="updatePlatform(${id})"><i class="fas fa-save"></i> Actualizar</button></div>`;document.getElementById('formModal').classList.add('active');}
function updatePlatform(id){const p=DB.platforms.find(x=>x.id===id);p.name=fName.value.trim();p.letter=fLetter.value.trim();p.color=fColor.value;saveDB();saveItemToCloud('platforms',p);renderPlatforms();closeForm();}

/* ============ CODIGOS ============ */
function generateTVCode(){const ch='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let c='';for(let i=0;i<4;i++)c+=ch[Math.floor(Math.random()*ch.length)];const nc={code:c,created:Date.now()};DB.tvCodes.push(nc);saveDB();saveItemToCloud('tvCodes',nc);renderCodes();}
function renderCodes(){const el=document.getElementById('codesList');if(!el)return;el.innerHTML=DB.tvCodes.length===0?'<p style="color:var(--text-secondary);text-align:center">Sin códigos</p>':DB.tvCodes.map(c=>`<div class="code-card"><span class="code-value">${c.code}</span><button class="btn btn-danger btn-sm" onclick="delCode('${c.code}')"><i class="fas fa-trash"></i></button></div>`).join('');}
function delCode(code){DB.tvCodes=DB.tvCodes.filter(c=>c.code!==code);saveDB();renderCodes();}

/* ============ MIGRAR ============ */
async function migrateAll(){
  if(!confirm('¿Migrar TODOS los datos locales a Firebase?'))return;
  const btn=document.getElementById('btnMigrate');
  if(btn){btn.innerHTML='<i class="fas fa-spinner fa-spin"></i> Migrando...';btn.disabled=true;}
  const ok=await cloudMigrateAll();
  if(btn){btn.innerHTML='<i class="fas fa-cloud-upload-alt"></i> 🚀 Migrar todo a la nube';btn.disabled=false;}
  if(ok){flashCloud('✅ Migración completa. Todo está en Firebase.');}
  else{alert('❌ Error al migrar.');}
}

/* ============ UTIL ============ */
function delItem(col,id){
  if(!confirm('¿Eliminar?'))return;
  DB[col]=DB[col].filter(x=>x.id!==id);
  saveDB();
  deleteItemFromCloud(col,id);
  if(col==='movies')renderMovies();
  if(col==='series')renderSeries();
  if(col==='channels')renderChannels();
  if(col==='platforms')renderPlatforms();
  if(col==='users')renderUsers();
  renderDashboard();
}
function closeForm(){document.getElementById('formModal').classList.remove('active');}
function renderAll(){renderDashboard();renderMovies();renderSeries();renderChannels();renderUsers();renderPlatforms();renderCodes();}

document.addEventListener('click',e=>{
  if(!e.target.closest('.logo-search-container'))closeLogoSuggestions();
  if(!e.target.closest('.tmdb-search-container')){
    const r=document.getElementById('tmdbResults');
    if(r)r.classList.remove('active');
  }
});
