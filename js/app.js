/* ============ BASE DE DATOS ============ */
const DB={
  users:JSON.parse(localStorage.getItem('np_users')||'null')||[{id:1,user:'admin',pass:'1r9o7k1u',credits:999,tvs:0}],
  platforms:JSON.parse(localStorage.getItem('np_platforms')||'null')||[
    {id:1,name:'Netflix',color:'#e50914',letter:'N'},{id:2,name:'Prime Video',color:'#00a8e1',letter:'P'},
    {id:3,name:'Disney+',color:'#113ccf',letter:'D+'},{id:4,name:'HBO Max',color:'#b535f6',letter:'H'},
    {id:5,name:'Apple TV+',color:'#555',letter:'A'},{id:6,name:'Max',color:'#002be7',letter:'M'}
  ],
  movies:JSON.parse(localStorage.getItem('np_movies')||'[]'),
  series:JSON.parse(localStorage.getItem('np_series')||'[]'),
  channels:JSON.parse(localStorage.getItem('np_channels')||'[]'),
  config:JSON.parse(localStorage.getItem('np_config')||'null')||{name:'OsirisStreams',timeout:60,maxTV:1},
  tvCodes:JSON.parse(localStorage.getItem('np_tvcodes')||'[]')
};

/* ============ HELPERS DE IMAGEN ============ */
function isUrl(str){return str && (str.startsWith('http://') || str.startsWith('https://'));}

function posterHTML(poster, fallback){
  if(isUrl(poster)){
    return `<img src="${poster}" alt="" style="width:100%;height:100%;object-fit:cover" onerror="this.outerHTML='<span style=\\'font-size:48px\\'>${fallback||'🎬'}</span>'">`;
  }
  return `<span style="font-size:48px">${poster||fallback||'🎬'}</span>`;
}

function logoHTML(logoUrl, emoji, fallback){
  if(isUrl(logoUrl)){
    return `<img src="${logoUrl}" alt="" style="width:100%;height:100%;object-fit:contain;padding:20px" onerror="this.outerHTML='<span style=\\'font-size:48px\\'>${emoji||fallback||'📺'}</span>'">`;
  }
  return `<span style="font-size:48px">${emoji||fallback||'📺'}</span>`;
}

/* ============ SINCRONIZAR DESDE NUBE ============ */
function waitForFirebase(){
  return new Promise(resolve=>{
    if(window.OSIRIS_READY) return resolve(true);
    window.addEventListener('firebaseReady',()=>resolve(true),{once:true});
    setTimeout(()=>resolve(false), 5000);
  });
}

(async function(){
  const ready = await waitForFirebase();
  if(ready){
    const ok = await cloudSyncDown();
    if(ok){
      DB.users = JSON.parse(localStorage.getItem('np_users')||'null')||DB.users;
      DB.platforms = JSON.parse(localStorage.getItem('np_platforms')||'null')||DB.platforms;
      DB.movies = JSON.parse(localStorage.getItem('np_movies')||'[]');
      DB.series = JSON.parse(localStorage.getItem('np_series')||'[]');
      DB.channels = JSON.parse(localStorage.getItem('np_channels')||'[]');
      console.log('☁️ Datos cargados desde Firebase');
      if(location.pathname.includes('home.html')) renderHome();
    }
  }
})();

/* ============ HORA CDMX ============ */
function updateMXTime(){const el=document.getElementById('mxTime');if(!el)return;el.textContent='🇲🇽 '+new Date().toLocaleString('es-MX',{timeZone:'America/Mexico_City',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});}
setInterval(updateMXTime,1000);updateMXTime();

/* ============ SESIÓN ============ */
const SESSION_KEY='np_session';
function checkSession(){const s=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null');if(!s){if(location.pathname.includes('home.html'))location.href='index.html';return null;}return s;}
function logout(){sessionStorage.removeItem(SESSION_KEY);location.href='index.html'}

/* ============ LOGIN ============ */
function openLogin(){const m=document.getElementById('loginModal');if(m)m.classList.add('active')}
function closeLogin(){const m=document.getElementById('loginModal');if(m)m.classList.remove('active')}
function scrollToContent(){const el=document.getElementById('content');if(el)el.scrollIntoView({behavior:'smooth'})}

function handleLogin(e){
  if(e)e.preventDefault();
  const u=document.getElementById('loginUser').value.trim();
  const p=document.getElementById('loginPass').value;
  const user=DB.users.find(x=>x.user===u&&x.pass===p);
  if(!user){alert('Credenciales incorrectas');return}
  sessionStorage.setItem(SESSION_KEY,JSON.stringify({id:user.id,user:user.user,ts:Date.now()}));
  location.href='home.html';
}

/* ============ HOME ============ */
if(location.pathname.includes('home.html')){
  const session=checkSession();
  if(session){
    const un=document.getElementById('userName');if(un)un.textContent=session.user;
    const ua=document.getElementById('userAvatar');if(ua)ua.textContent=session.user.charAt(0).toUpperCase();
    const uc=document.getElementById('userCredits');
    if(uc){const u=DB.users.find(x=>x.id===session.id);uc.textContent='Créditos: '+(u&&u.credits>=999?'∞':(u?u.credits:0)+' meses');}
  }
  renderHome();setupNav();
}

function renderHome(){
  // Showcase (landing)
  const grid=document.getElementById('showcaseGrid');
  if(grid){
    const all=[...DB.movies,...DB.series];
    grid.innerHTML=all.length===0
      ?'<p class="muted">Sin contenido</p>'
      :all.slice(0,8).map(m=>`<div class="showcase-card"><div class="showcase-poster">${posterHTML(m.poster,'🎬')}</div><div class="showcase-info"><h4>${m.title}</h4><p>${m.synopsis||''}</p></div></div>`).join('');
  }

  // Hero con imagen de fondo real
  const hero=DB.movies[0]||DB.series[0];
  const ht=document.getElementById('heroTitle');if(ht)ht.textContent=hero?hero.title:'Sin contenido';
  const hs=document.getElementById('heroSynopsis');if(hs)hs.textContent=hero?hero.synopsis||'':'';
  const hb=document.getElementById('heroBanner');
  if(hb){
    if(hero && isUrl(hero.poster)){
      hb.style.backgroundImage=`linear-gradient(110deg,rgba(5,6,10,.95) 0%,rgba(5,6,10,.7) 40%,rgba(5,6,10,.3) 70%,transparent 100%),linear-gradient(to top,rgba(5,6,10,.95),transparent 60%),url('${hero.poster}')`;
      hb.style.backgroundSize='cover';
      hb.style.backgroundPosition='center top';
    } else {
      hb.style.backgroundImage='';
    }
  }

  // Plataformas
  const gp=document.getElementById('gridPlataformas');
  if(gp)gp.innerHTML=DB.platforms.map(p=>`<div class="card" style="min-width:160px"><div class="card-poster" style="background:${p.color}"><span style="font-size:48px;font-weight:700;color:#fff">${p.letter}</span></div><div class="card-info"><h4>${p.name}</h4></div></div>`).join('');

  // Películas
  const gpe=document.getElementById('gridPeliculas');if(gpe)gpe.innerHTML=DB.movies.map(m=>cardHTML(m)).join('')||'<p class="muted">Sin películas</p>';
  const fpe=document.getElementById('fullPeliculas');if(fpe)fpe.innerHTML=DB.movies.map(m=>cardHTML(m)).join('')||'<p class="muted">Sin películas</p>';

  // Series
  const gse=document.getElementById('gridSeries');if(gse)gse.innerHTML=DB.series.map(s=>cardHTML(s)).join('')||'<p class="muted">Sin series</p>';
  const fse=document.getElementById('fullSeries');if(fse)fse.innerHTML=DB.series.map(s=>cardHTML(s)).join('')||'<p class="muted">Sin series</p>';

  // Canales
  const gca=document.getElementById('gridCanales');if(gca)gca.innerHTML=DB.channels.map(c=>cardChannelHTML(c)).join('')||'<p class="muted">Sin canales</p>';
  const fca=document.getElementById('fullCanales');if(fca)fca.innerHTML=DB.channels.map(c=>cardChannelHTML(c)).join('')||'<p class="muted">Sin canales</p>';

  // Plataformas full
  const fpl=document.getElementById('fullPlataformas');if(fpl)fpl.innerHTML=DB.platforms.map(p=>`<div class="card"><div class="card-poster" style="background:${p.color}"><span style="font-size:60px;font-weight:700;color:#fff">${p.letter}</span></div><div class="card-info"><h4>${p.name}</h4></div></div>`).join('');
}

/* ============ TARJETAS CON IMAGEN REAL ============ */
function cardHTML(m){
  const pl=DB.platforms.find(p=>p.name===m.platform);
  const bg = isUrl(m.poster) ? 'var(--bg-2)' : (pl?pl.color+'33':'var(--grad-soft)');
  return `<div class="card">
    <div class="card-poster" style="background:${bg}">${posterHTML(m.poster,'🎬')}<div class="play-overlay">▶</div></div>
    <div class="card-info"><h4>${m.title}</h4><p>${m.year||m.seasons+' T'} · ${m.platform||''}</p></div>
    <div class="card-actions">
      <button class="btn-ver" onclick='playItem(${JSON.stringify(m).replace(/'/g,"&#39;")})'>▶ Ver</button>
      <button class="btn-trailer" onclick='playTrailer(${JSON.stringify(m).replace(/'/g,"&#39;")})'>🎞 Trailer</button>
    </div>
  </div>`;
}

function cardChannelHTML(c){
  const bg = isUrl(c.logoUrl) ? 'var(--bg-2)' : 'var(--grad-soft)';
  return `<div class="card">
    <div class="card-poster" style="background:${bg}">${logoHTML(c.logoUrl,c.logo,'📺')}<div class="play-overlay">▶</div></div>
    <div class="card-info"><h4>${c.name}</h4><p>${c.type.toUpperCase()}</p></div>
    <div class="card-actions"><button class="btn-ver" onclick='playChannel(${JSON.stringify(c).replace(/'/g,"&#39;")})'>▶ Ver en vivo</button></div>
  </div>`;
}

/* ============ REPRODUCCIÓN ============ */
function playItem(m){openPlayer(m.title,m.url,m.url&&m.url.includes('.m3u8')?'m3u8':'embed')}
function playTrailer(m){if(m.trailer)openPlayer(m.title+' — Trailer',m.trailer,'embed');else alert('Trailer no disponible')}
function playChannel(c){openPlayer(c.name,c.url,c.type)}
function playHero(){const m=DB.movies[0]||DB.series[0];if(m)playItem(m)}
function trailerHero(){const m=DB.movies[0]||DB.series[0];if(m)playTrailer(m)}

function openPlayer(title,url,type){
  const te=document.getElementById('playerTitle');if(te)te.textContent=title;
  const co=document.getElementById('playerContainer');
  if(co){
    if(type==='m3u8'||(url&&url.includes('.m3u8'))){
      co.innerHTML=`<video id="hlsVideo" controls autoplay playsinline style="width:100%;height:100%"></video>`;
      const v=document.getElementById('hlsVideo');
      if(v){v.src=url;v.play().catch(e=>console.log(e));}
    } else {
      co.innerHTML=`<iframe src="${url}" allow="autoplay;fullscreen;encrypted-media" allowfullscreen style="width:100%;height:100%;border:0"></iframe>`;
    }
  }
  const mo=document.getElementById('playerModal');if(mo)mo.classList.add('active');
  document.body.style.overflow='hidden';
}
function closePlayer(){
  const c=document.getElementById('playerContainer');if(c)c.innerHTML='';
  const m=document.getElementById('playerModal');if(m)m.classList.remove('active');
  document.body.style.overflow='';
}

/* ============ BÚSQUEDA EN VIVO ============ */
function liveSearch(q){
  q=q.toLowerCase().trim();
  const filter=(arr)=>q?arr.filter(x=>(x.title||x.name||'').toLowerCase().includes(q)):arr;
  const mp=filter(DB.movies), ms=filter(DB.series), mc=filter(DB.channels);
  const gpe=document.getElementById('gridPeliculas');if(gpe)gpe.innerHTML=mp.map(m=>cardHTML(m)).join('')||'<p class="muted">Sin resultados</p>';
  const gse=document.getElementById('gridSeries');if(gse)gse.innerHTML=ms.map(s=>cardHTML(s)).join('')||'<p class="muted">Sin resultados</p>';
  const gca=document.getElementById('gridCanales');if(gca)gca.innerHTML=mc.map(c=>cardChannelHTML(c)).join('')||'<p class="muted">Sin resultados</p>';
  const fpe=document.getElementById('fullPeliculas');if(fpe)fpe.innerHTML=mp.map(m=>cardHTML(m)).join('')||'<p class="muted">Sin resultados</p>';
  const fse=document.getElementById('fullSeries');if(fse)fse.innerHTML=ms.map(s=>cardHTML(s)).join('')||'<p class="muted">Sin resultados</p>';
  const fca=document.getElementById('fullCanales');if(fca)fca.innerHTML=mc.map(c=>cardChannelHTML(c)).join('')||'<p class="muted">Sin resultados</p>';
}

/* ============ NAVEGACIÓN ============ */
function setupNav(){
  document.querySelectorAll('.sidebar .nav-item').forEach(n=>{
    n.addEventListener('click',()=>{
      document.querySelectorAll('.sidebar .nav-item').forEach(x=>x.classList.remove('active'));
      n.classList.add('active');
      document.querySelectorAll('.section').forEach(s=>s.classList.remove('active'));
      const t=document.getElementById('sec-'+n.dataset.section);
      if(t)t.classList.add('active');
      // Cerrar sidebar en móvil
      if(window.innerWidth<900){
        const sb=document.getElementById('sidebar');
        if(sb)sb.classList.remove('open');
      }
    });
  });
}
function toggleSidebar(){const s=document.getElementById('sidebar');if(s)s.classList.toggle('open')}
function closeDetail(){const m=document.getElementById('detailModal');if(m)m.classList.remove('active')}

/* ============ CERRAR PLAYER CON ESC ============ */
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    const pm=document.getElementById('playerModal');
    if(pm && pm.classList.contains('active')) closePlayer();
  }
});

console.log('✅ OsirisStreams cargado. Películas:',DB.movies.length,'Series:',DB.series.length,'Canales:',DB.channels.length);
