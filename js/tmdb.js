/* ============ TMDB API ============ */
const TMDB_KEY = 'f7c75328521193991177ba5b86f6e988';
const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

async function tmdbSearch(query, type='multi'){
  try{
    const url = `${TMDB_BASE}/search/${type}?api_key=${TMDB_KEY}&query=${encodeURIComponent(query)}&language=es-MX`;
    const res = await fetch(url);
    const data = await res.json();
    return data.results || [];
  }catch(e){
    console.error('TMDB Error:', e);
    return [];
  }
}

async function tmdbDetails(id, type){
  try{
    const url = `${TMDB_BASE}/${type}/${id}?api_key=${TMDB_KEY}&language=es-MX`;
    const res = await fetch(url);
    return await res.json();
  }catch(e){
    console.error('TMDB Details Error:', e);
    return null;
  }
}

async function tmdbTrailers(id, type){
  try{
    const url = `${TMDB_BASE}/${type}/${id}/videos?api_key=${TMDB_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    const yt = (data.results||[]).find(v=>v.site==='YouTube' && v.type==='Trailer');
    return yt ? `https://www.youtube.com/embed/${yt.key}` : null;
  }catch(e){
    return null;
  }
}

function tmdbPosterUrl(path){
  return path ? TMDB_IMG + path : '';
}

/* ============ BUSCADOR TMDB EN ADMIN ============ */
let tmdbTimer = null;

function setupTmdbSearch(inputId, resultsId, type){
  const input = document.getElementById(inputId);
  const results = document.getElementById(resultsId);
  if(!input || !results) return;
  
  input.addEventListener('input', ()=>{
    clearTimeout(tmdbTimer);
    const q = input.value.trim();
    if(q.length < 3){ results.classList.remove('active'); return; }
    tmdbTimer = setTimeout(()=>searchTmdb(q, results, type), 500);
  });
}

async function searchTmdb(query, resultsBox, type){
  resultsBox.innerHTML = '<div style="padding:20px;text-align:center"><span class="spinner"></span><div style="margin-top:10px;font-size:13px;color:var(--text-secondary)">Buscando en TMDB...</div></div>';
  resultsBox.classList.add('active');
  
  const results = await tmdbSearch(query, type);
  
  if(results.length === 0){
    resultsBox.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-secondary)"><i class="fas fa-search" style="font-size:24px;margin-bottom:10px;display:block;opacity:0.4"></i>No se encontraron resultados</div>';
    return;
  }
  
  resultsBox.innerHTML = results.slice(0,6).map(item=>{
    const title = item.title || item.name || 'Sin título';
    const year = (item.release_date || item.first_air_date || '').substring(0,4);
    const poster = item.poster_path ? tmdbPosterUrl(item.poster_path) : '';
    const mediaType = item.media_type || type;
    const id = item.id;
    return `<div class="tmdb-result" onclick="selectTmdbResult(${id},'${mediaType}',this)">
      ${poster ? `<img src="${poster}" style="width:50px;height:75px;object-fit:cover;border-radius:6px">` : '<div style="width:50px;height:75px;background:var(--surface);border-radius:6px;display:flex;align-items:center;justify-content:center">🎬</div>'}
      <div class="tmdb-result-info">
        <div class="tmdb-result-title">${title}</div>
        <div class="tmdb-result-year">${year} · <span style="color:var(--accent)">${mediaType==='movie'?'Película':'Serie'}</span></div>
      </div>
      <i class="fas fa-plus-circle" style="color:var(--accent);font-size:20px"></i>
    </div>`;
  }).join('');
}

async function selectTmdbResult(id, type, element){
  // Marcar seleccionado
  document.querySelectorAll('.tmdb-result').forEach(r=>r.style.background='');
  element.style.background = 'var(--grad-soft)';
  
  const details = await tmdbDetails(id, type);
  if(!details){ alert('Error al obtener detalles'); return; }
  
  const title = details.title || details.name || '';
  const year = (details.release_date || details.first_air_date || '').substring(0,4);
  const synopsis = details.overview || '';
  const poster = details.poster_path ? tmdbPosterUrl(details.poster_path) : '';
  const backdrop = details.backdrop_path ? tmdbPosterUrl(details.backdrop_path) : '';
  
  // Autocompletar campos del formulario
  const fTitle = document.getElementById('fTitle');
  const fYear = document.getElementById('fYear');
  const fSyn = document.getElementById('fSyn');
  const fPoster = document.getElementById('fPoster');
  const fBackdrop = document.getElementById('fBackdrop');
  const fTrailer = document.getElementById('fTrailer');
  
  if(fTitle) fTitle.value = title;
  if(fYear) fYear.value = year;
  if(fSyn) fSyn.value = synopsis;
  if(fPoster){
    fPoster.value = poster;
    fPoster.dispatchEvent(new Event('input'));
  }
  if(fBackdrop && backdrop){
    fBackdrop.value = backdrop;
  }
  
  // Buscar trailer
  const trailer = await tmdbTrailers(id, type);
  if(fTrailer && trailer) fTrailer.value = trailer;
  
  // Cerrar sugerencias después de 1 segundo
  setTimeout(()=>{
    const resultsBox = document.getElementById('tmdbResults');
    if(resultsBox) resultsBox.classList.remove('active');
  }, 1000);
}

/* ============ CSS PARA RESULTADOS TMDB ============ */
const tmdbStyle = document.createElement('style');
tmdbStyle.textContent = `
  .tmdb-search-container{position:relative}
  .tmdb-results{position:absolute;top:100%;left:0;right:0;margin-top:8px;background:var(--bg-card);backdrop-filter:blur(20px);border:1px solid var(--border);border-radius:var(--radius-sm);max-height:400px;overflow-y:auto;z-index:100;display:none;box-shadow:var(--shadow-lg)}
  .tmdb-results.active{display:block}
  .tmdb-result{padding:12px 16px;display:flex;align-items:center;gap:12px;cursor:pointer;transition:all .2s;border-bottom:1px solid var(--border)}
  .tmdb-result:last-child{border-bottom:none}
  .tmdb-result:hover{background:var(--gradient-subtle);transform:translateX(4px)}
  .tmdb-result-info{flex:1;min-width:0}
  .tmdb-result-title{font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-bottom:4px}
  .tmdb-result-year{font-size:11px;color:var(--text-muted)}
`;
document.head.appendChild(tmdbStyle);
