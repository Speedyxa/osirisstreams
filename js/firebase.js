/* ============ FIREBASE - OSIRISSTREAMS ============ */
(function(){
  // Cargar SDKs de Firebase dinámicamente
  const urls = [
    'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js'
  ];
  
  function loadScript(src){
    return new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      s.src=src;s.onload=resolve;s.onerror=reject;
      document.head.appendChild(s);
    });
  }
  
  Promise.all(urls.map(loadScript)).then(()=>{
    const firebaseConfig = {
      apiKey: "AIzaSyC-fR0XTQfQa3FzfRY0fBz3nld5bPFcfw4",
      authDomain: "osirisstreams.firebaseapp.com",
      projectId: "osirisstreams",
      storageBucket: "osirisstreams.firebasestorage.app",
      messagingSenderId: "808795506822",
      appId: "1:808795506822:web:a77a33d37b9badb703a907"
    };
    
    firebase.initializeApp(firebaseConfig);
    window.OSIRIS_DB = firebase.firestore();
    window.OSIRIS_READY = true;
    console.log('✅ Firebase conectado a osirisstreams');
    
    // Disparar evento cuando esté listo
    window.dispatchEvent(new Event('firebaseReady'));
  }).catch(err=>{
    console.error('❌ Error cargando Firebase:', err);
    window.OSIRIS_READY = false;
  });
})();

/* ============ FUNCIONES DE NUBE ============ */
function cloudSave(collection, data){
  if(!window.OSIRIS_READY || !window.OSIRIS_DB) return Promise.resolve(false);
  return window.OSIRIS_DB.collection(collection).doc(String(data.id)).set(data)
    .then(()=>true).catch(e=>{console.error(e);return false;});
}

function cloudSaveAll(collection, list){
  if(!window.OSIRIS_READY || !window.OSIRIS_DB) return Promise.resolve(false);
  const batch = window.OSIRIS_DB.batch();
  list.forEach(item=>{
    batch.set(window.OSIRIS_DB.collection(collection).doc(String(item.id)), item);
  });
  return batch.commit().then(()=>true).catch(e=>{console.error(e);return false;});
}

function cloudDelete(collection, id){
  if(!window.OSIRIS_READY || !window.OSIRIS_DB) return Promise.resolve(false);
  return window.OSIRIS_DB.collection(collection).doc(String(id)).delete()
    .then(()=>true).catch(e=>{console.error(e);return false;});
}

function cloudLoad(collection){
  if(!window.OSIRIS_READY || !window.OSIRIS_DB) return Promise.resolve(null);
  return window.OSIRIS_DB.collection(collection).get()
    .then(snap=>snap.docs.map(d=>d.data()))
    .catch(e=>{console.error(e);return null;});
}

function cloudMigrateAll(){
  if(!window.OSIRIS_READY){alert('Firebase no está listo. Espera unos segundos.');return Promise.resolve(false);}
  const data = {
    movies: JSON.parse(localStorage.getItem('np_movies')||'[]'),
    series: JSON.parse(localStorage.getItem('np_series')||'[]'),
    channels: JSON.parse(localStorage.getItem('np_channels')||'[]'),
    users: JSON.parse(localStorage.getItem('np_users')||'[]'),
    platforms: JSON.parse(localStorage.getItem('np_platforms')||'[]'),
    tvCodes: JSON.parse(localStorage.getItem('np_tvcodes')||'[]')
  };
  return Promise.all([
    cloudSaveAll('movies', data.movies),
    cloudSaveAll('series', data.series),
    cloudSaveAll('channels', data.channels),
    cloudSaveAll('users', data.users),
    cloudSaveAll('platforms', data.platforms),
    cloudSaveAll('tvCodes', data.tvCodes)
  ]).then(()=>true).catch(e=>{alert('Error: '+e.message);return false;});
}

function cloudSyncDown(){
  if(!window.OSIRIS_READY) return Promise.resolve(false);
  return Promise.all([
    cloudLoad('movies'),
    cloudLoad('series'),
    cloudLoad('channels'),
    cloudLoad('users'),
    cloudLoad('platforms'),
    cloudLoad('tvCodes')
  ]).then(([movies,series,channels,users,platforms,tvCodes])=>{
    if(movies) localStorage.setItem('np_movies', JSON.stringify(movies));
    if(series) localStorage.setItem('np_series', JSON.stringify(series));
    if(channels) localStorage.setItem('np_channels', JSON.stringify(channels));
    if(users) localStorage.setItem('np_users', JSON.stringify(users));
    if(platforms) localStorage.setItem('np_platforms', JSON.stringify(platforms));
    if(tvCodes) localStorage.setItem('np_tvcodes', JSON.stringify(tvCodes));
    return true;
  }).catch(()=>false);
}
