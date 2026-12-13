/* ============ CATEGORIZADOR DE CANALES ============ */
const CHANNEL_CATEGORIES = {
  'deportes': {
    icon: '⚽',
    label: 'Deportes',
    color: '#ff6b35',
    keywords: ['espn','fox sports','bein','sky sports','nba','nfl','mlb','tennis','golf','motor','tyc','win sports','ligue','premier','la liga','champions','uefa','liga mx','formula','f1','ufc','ppv','dazn','tudn','deporte','futbol','fútbol']
  },
  'noticias': {
    icon: '📰',
    label: 'Noticias',
    color: '#ef4444',
    keywords: ['cnn','bbc','france 24','al jazeera','dw','rt','milenio','televisa noticias','azteca noticias','foro','once','canal 11','news','noticias','reporte','informacion']
  },
  'entretenimiento': {
    icon: '🎬',
    label: 'Entretenimiento',
    color: '#8b5cf6',
    keywords: ['hbo','starz','showtime','amc','fx','tnt','warner','universal','paramount','a&e','history','discovery','animal planet','nat geo','national geographic','tlc','investigation','food network','travel','golden','multipremier','de pelicula','cine','movie','pelicula']
  },
  'infantil': {
    icon: '🧸',
    label: 'Infantil',
    color: '#f59e0b',
    keywords: ['cartoon','cn','nickelodeon','nick','disney','baby','paka','pocoyo','kids','niños','infantil','junior','xd']
  },
  'musica': {
    icon: '🎵',
    label: 'Música',
    color: '#ec4899',
    keywords: ['mtv','vh1','htv','telehit','bandamax','banda tv','musica','música','hits','rock','pop']
  },
  'mexico': {
    icon: '🇲🇽',
    label: 'México',
    color: '#10b981',
    keywords: ['canal 5','canal 2','las estrellas','azteca 7','azteca uno','imagen tv','once tv','tv azteca','televisa','mexico','méxico']
  },
  'streaming': {
    icon: '📱',
    label: 'Streaming',
    color: '#22d3ee',
    keywords: ['netflix','prime','disney+','apple tv','paramount+','pluto','roku','tubi','crunchyroll','anime','vix','viX']
  },
  'internacional': {
    icon: '🌍',
    label: 'Internacional',
    color: '#6366f1',
    keywords: ['france','bbc','cnn international','al jazeera','dw','rt','euronews','tv5','trt','arirang','cgtn']
  },
  'otros': {
    icon: '📺',
    label: 'Otros Canales',
    color: '#9aa3b2',
    keywords: []
  }
};

function categorizeChannel(channel) {
  const name = (channel.name || '').toLowerCase();
  for (const [key, cat] of Object.entries(CHANNEL_CATEGORIES)) {
    if (key === 'otros') continue;
    if (cat.keywords.some(kw => name.includes(kw))) {
      return key;
    }
  }
  return 'otros';
}

function groupChannelsByCategory(channels) {
  const groups = {};
  channels.forEach(ch => {
    const cat = categorizeChannel(ch);
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(ch);
  });
  return groups;
}

/* ============ RENDERIZAR GRID DE CANALES ============ */
function renderChannelsGrid(containerId, channels) {
  const container = document.getElementById(containerId);
  if (!container) return;
  
  if (!channels || channels.length === 0) {
    container.innerHTML = '<p class="empty-msg">Sin canales disponibles</p>';
    return;
  }
  
  const groups = groupChannelsByCategory(channels);
  let html = '';
  
  for (const [key, cat] of Object.entries(CHANNEL_CATEGORIES)) {
    const catChannels = groups[key];
    if (!catChannels || catChannels.length === 0) continue;
    
    html += `
      <div class="channel-category">
        <div class="channel-category-header">
          <span class="channel-cat-icon" style="background:${cat.color}22;color:${cat.color}">${cat.icon}</span>
          <h3 style="color:${cat.color}">${cat.label}</h3>
          <span class="channel-cat-count">${catChannels.length}</span>
        </div>
        <div class="channel-grid">
          ${catChannels.map(ch => channelTileHTML(ch, cat.color)).join('')}
        </div>
      </div>
    `;
  }
  
  container.innerHTML = html;
}

function channelTileHTML(ch, color) {
  const key = 'channel_' + ch.id;
  const isFav = window.isFav ? isFav(key) : false;
  const hasLogo = ch.logoUrl && (ch.logoUrl.startsWith('http'));
  const logoContent = hasLogo
    ? `<img src="${ch.logoUrl}" alt="${ch.name}" onerror="this.outerHTML='<span class=\\'channel-emoji\\'>${ch.logo||'📺'}</span>'">`
    : `<span class="channel-emoji">${ch.logo || '📺'}</span>`;
  
  return `
    <div class="channel-tile" onclick='playChannel(${JSON.stringify(ch).replace(/'/g,"&#39;")})'>
      <button class="channel-fav ${isFav?'active':''}" onclick="event.stopPropagation();toggleFav('${key}')" title="Favorito">
        <i class="fas fa-heart"></i>
      </button>
      <div class="channel-logo-wrap" style="--cat-color:${color}">
        ${logoContent}
      </div>
      <div class="channel-name">${ch.name}</div>
      <div class="channel-type-badge">${ch.type === 'm3u8' ? 'HLS' : 'EMBED'}</div>
      <div class="channel-live-dot"></div>
    </div>
  `;
}

/* ============ ACTUALIZAR HOME ============ */
const _origRenderHome = window.renderHome;
window.renderHome = function() {
  if (_origRenderHome) _origRenderHome();
  
  // Grid de canales en sección canales
  const fca = document.getElementById('fullCanales');
  if (fca) renderChannelsGrid('fullCanales', DB.channels);
  
  // Grid compacto en inicio (solo 12 canales)
  const gca = document.getElementById('gridCanales');
  if (gca && DB.channels.length > 0) {
    gca.innerHTML = DB.channels.slice(0, 12).map(c => channelTileHTML(c, '#8b5cf6')).join('');
    gca.classList.add('channel-grid-compact');
  }
};

console.log('✅ Channels Grid cargado');
