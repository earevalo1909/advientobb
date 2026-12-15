import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CFG = window.APP_CONFIG || {};
const SUPABASE_READY = Boolean(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
const supabase = SUPABASE_READY ? createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;

const $ = (id) => document.getElementById(id);
const state = {
  demo: false, demoRole: null, session: null, profile: null, campaignYear: Number(CFG.CAMPAIGN_YEAR) || new Date().getFullYear(),
  days: [], selectedDay: 1, selectedDayId: null, openedDays: new Set(), currentTrack: null, toastTimer: null,
  memoriesLoaded: false, musicLibraryLoaded: false, adminResponsesLoaded: false
};

const MUSIC_SESSION_KEY_PREFIX = 'udpt-login-music:';
function getMusicAssignmentKey({ newLogin = false } = {}) {
  const keyName = MUSIC_SESSION_KEY_PREFIX + userId();
  if (newLogin) sessionStorage.removeItem(keyName);
  let assignmentKey = sessionStorage.getItem(keyName);
  if (!assignmentKey) {
    if (globalThis.crypto?.randomUUID) assignmentKey = globalThis.crypto.randomUUID();
    else if (globalThis.crypto?.getRandomValues) {
      const bytes = new Uint8Array(16); globalThis.crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40; bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = [...bytes].map(value => value.toString(16).padStart(2, '0')).join('');
      assignmentKey = `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
    } else throw new Error('Tu navegador no permite generar una clave segura de sesión.');
    sessionStorage.setItem(keyName, assignmentKey);
  }
  return assignmentKey;
}

const DEFAULT_DAYS = [
  'Una carta que nace del corazón','El recuerdo al que siempre vuelvo','La melodía que me lleva a ti','Un secreto escrito para nosotros','Lo que esconden nuestras fotografías','Un regalo que no necesita envoltura','Ese instante que nunca olvido','Una voz que quiero guardar','¿Cuánto conoces mi corazón?','La banda sonora de lo nuestro','Cinco razones para sonreír contigo','Cada pieza nos acerca','Una pregunta que quiero hacerte','Un mensaje bajo las estrellas','Todos los caminos que soñamos','La historia que todavía nos hace reír','Unas palabras para nuestro futuro','Un detalle para consentirte','El tesoro de nuestros recuerdos','Todo lo bonito que aún nos espera','Los detalles que guarda el corazón','Una canción con un secreto','Las últimas piezas de nuestra historia','La película de nosotros',
  'La magia permanece en nosotros','Nuestro año en fotografías','Todo lo que agradezco de ti','Los sueños que nos esperan','Promesas que nos cuidan','Doce deseos, un mismo camino','Por todo lo que aún nos espera'
];
const DEFAULT_INTROS = [
  'Preparé este pequeño detalle pensando en ti. Ojalá al descubrirlo sientas, aunque sea un poquito, todo el cariño que puse aquí.',
  'Hay instantes que el tiempo no se lleva. Hoy quiero volver contigo a uno de esos momentos que hacen sonreír al corazón.',
  'A veces una melodía dice lo que las palabras no alcanzan. Escúchala despacito y deja que te encuentre.'
];

function esc(value='') { return String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function notify(message) {
  const toast = $('toast'); toast.textContent = message; toast.classList.add('show');
  clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}
function setFeedback(id, message, isError=false) {
  const node = $(id); if (!node) return; node.textContent = message; node.style.color = isError ? '#f1a7a7' : '';
}
function showScreen(id) { document.querySelectorAll('.screen').forEach(s => s.classList.remove('active')); $(id).classList.add('active'); }
function isAdmin() { return state.demo ? state.demoRole === 'admin' : state.profile?.role === 'admin'; }
function userId() { return state.demo ? (state.demoRole === 'admin' ? 'demo-admin' : 'demo-participant') : state.session?.user?.id; }
function displayName() { return state.profile?.display_name || (isAdmin() ? 'Eduardo' : 'Consuelo'); }
function makeDemoDays() { return DEFAULT_DAYS.map((title, index) => ({ id:`demo-day-${index+1}`, day_number:index+1, title, subtitle:index<24?'El misterio de los 24 recuerdos':'Nuestra historia continúa', intro:index===30?'No es una despedida: es otra página que todavía nos queda por escribir.':(DEFAULT_INTROS[index%DEFAULT_INTROS.length]), day_theme:index<24?'christmas':'new-year', is_published:true })); }

// Entrada interactiva: encontrar la estrella correcta antes de mostrar el acceso.
document.querySelectorAll('.star-choice').forEach((button) => button.addEventListener('click', () => {
  if (button.dataset.star === '3') {
    button.classList.add('found'); $('star-feedback').textContent = 'La encontraste. Una pequeña historia de amor te está esperando.';
    $('enter-portal-btn').classList.remove('hidden');
    document.querySelectorAll('.star-choice').forEach(b => b.disabled = true);
  } else {
    button.animate([{transform:'translateX(0)'},{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],{duration:260});
    $('star-feedback').textContent = 'Casi... la estrella que buscamos sigue brillando por ahí. Inténtalo una vez más.';
  }
}));
$('enter-portal-btn').addEventListener('click', () => showScreen('login-screen'));
$('back-to-welcome').addEventListener('click', () => showScreen('welcome-screen'));
$('demo-participant').addEventListener('click', () => startDemo('participant'));
$('demo-admin').addEventListener('click', () => startDemo('admin'));
$('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!supabase) { setFeedback('login-feedback', 'Esta puerta necesita un pequeño ajuste. Vuelve a intentarlo más tarde.', true); return; }
  setFeedback('login-feedback', 'Abriendo tu rincón…');
  const email = $('login-email').value.trim(); const password = $('login-password').value;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) { setFeedback('login-feedback', 'El correo o la contraseña no coinciden. Revísalos con calma e inténtalo otra vez.', true); return; }
  await loadAuthenticatedUser(data.session, { newLogin: true });
});
$('logout-btn').addEventListener('click', async () => {
  const oldUserId = userId();
  if (!state.demo && supabase) await supabase.auth.signOut();
  if (oldUserId) sessionStorage.removeItem(MUSIC_SESSION_KEY_PREFIX + oldUserId);
  state.session = null; state.profile = null; state.demo = false; state.demoRole = null; stopPlayer(); showScreen('welcome-screen'); notify('Has guardado este momento. Hasta pronto.');
});

document.querySelectorAll('.nav-item').forEach(button => button.addEventListener('click', () => activateView(button.dataset.view)));
document.querySelectorAll('.admin-tab').forEach(button => button.addEventListener('click', () => activateAdminPanel(button.dataset.adminPanel)));
$('close-day-modal').addEventListener('click', closeDayModal);
$('day-modal').addEventListener('click', (event) => { if (event.target === $('day-modal')) closeDayModal(); });
$('dock-close').addEventListener('click', () => $('audio-dock').classList.add('hidden'));
$('dock-previous').addEventListener('click', () => { void playAdjacentLoginTrack(-1); });
$('dock-next').addEventListener('click', () => { void playAdjacentLoginTrack(1); });
$('save-day-btn').addEventListener('click', saveDay);
$('save-campaign-year-btn').addEventListener('click', saveCampaignYear);
$('add-content-btn').addEventListener('click', addDayContent);
$('add-challenge-btn').addEventListener('click', addChallenge);
$('upload-track-btn').addEventListener('click', uploadTrack);
$('add-activity-btn').addEventListener('click', addActivity);
$('refresh-responses-btn').addEventListener('click', loadAdminResponses);
$('memory-form').addEventListener('submit', addMemory);
$('admin-day-select').addEventListener('change', async (event) => { state.selectedDay = Number(event.target.value); await fillAdminDay(); });

async function startDemo(role) {
  stopPlayer();
  state.demo = true; state.demoRole = role; state.session = null;
  state.profile = { id:userId(), display_name:role==='admin'?'Eduardo':'Consuelo', role };
  state.days = makeDemoDays(); state.openedDays = new Set();
  await enterApp();
}
async function loadAuthenticatedUser(session, { newLogin = false } = {}) {
  state.demo = false; state.session = session;
  const { data: profile, error } = await supabase.from('profiles').select('id, display_name, role').eq('id', session.user.id).single();
  if (error || !profile) { console.error('No se pudo cargar el perfil:', error); setFeedback('login-feedback', 'No pudimos abrir tu espacio esta vez. Avísame para revisar la invitación.', true); await supabase.auth.signOut(); return; }
  state.profile = profile;
  await enterApp({ newLogin });
}
async function enterApp({ newLogin = false } = {}) {
  state.memoriesLoaded = false;
  state.musicLibraryLoaded = false;
  state.adminResponsesLoaded = false;
  showScreen('app-screen');
  $('demo-banner').classList.toggle('hidden', !state.demo);
  $('user-role-label').textContent = displayName();
  $('welcome-name').innerHTML = isAdmin() ? 'Tu rincón para preparar <em>cada detalle</em>' : `Qué alegría tenerte aquí, <em>${esc(displayName())}</em>`;
  document.querySelectorAll('.admin-only').forEach(el => el.classList.toggle('hidden', !isAdmin()));
  if (!state.demo) await loadSettings();
  $('year-label').textContent = String(state.campaignYear);
  if ($('campaign-year-field')) $('campaign-year-field').value = String(state.campaignYear);
  $('today-label').textContent = 'UN DICIEMBRE PARA RECORDAR';
  if (isAdmin()) activateView('admin-view'); else activateView('home-view');
  // El calendario aparece primero; la música se prepara sin bloquear la navegación.
  void startLoginMusic({ newLogin });
  await loadCalendar();
  if (isAdmin()) { populateAdminDaySelect(); await fillAdminDay(); }
}
async function loadSettings() {
  const { data } = await supabase.from('app_settings').select('campaign_year').eq('id', true).maybeSingle();
  if (data?.campaign_year) state.campaignYear = data.campaign_year;
}
function activateView(id) {
  // La zona de preparación nunca se abre desde una cuenta participante.
  if (id === 'admin-view' && !isAdmin()) {
    notify('Sigamos descubriendo las pequeñas sorpresas que esperan por ti. ♡');
    id = 'home-view';
  }
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active-view'));
  $(id)?.classList.add('active-view');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.view === id));
  if (id === 'memories-view' && !state.memoriesLoaded) void loadMemories();
  if (id === 'music-view' && !state.musicLibraryLoaded) void loadMusicLibrary();
  if (id === 'responses-view' && isAdmin() && !state.adminResponsesLoaded) void loadAdminResponses();
}
function activateAdminPanel(id) {
  document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active-admin-panel'));
  document.querySelectorAll('.admin-tab').forEach(t => t.classList.toggle('active', t.dataset.adminPanel === id));
  $(id).classList.add('active-admin-panel');
  if (id === 'music-admin-panel') void loadAdminTrackList();
  if (id === 'responses-admin-panel' && !state.adminResponsesLoaded) void loadAdminResponses();
}

async function loadCalendar() {
  if (state.demo) { state.days = makeDemoDays(); renderCalendar(); return; }
  const [{ data, error }, { data: progress, error: progressError }] = await Promise.all([
    supabase.from('calendar_days').select('*').order('day_number'),
    supabase.from('day_progress').select('day_id, opened_at, completed_at').eq('user_id', userId())
  ]);
  if (error) { console.error('Error cargando el calendario:', error); notify('No pudimos abrir el calendario ahora. Inténtalo de nuevo en un momento.'); return; }
  if (progressError) console.error('Error cargando el progreso:', progressError);
  state.days = data || [];
  state.openedDays = new Set((progress || []).map(row => row.day_id));
  renderCalendar();
}
async function loadDayProgress() {
  if (state.demo) return;
  const { data } = await supabase.from('day_progress').select('day_id, opened_at, completed_at').eq('user_id', userId());
  state.openedDays = new Set((data || []).map(row => row.day_id));
}
function canOpenDay(day) {
  if (state.demo || isAdmin()) return true;
  const now = new Date(); const dayDate = new Date(state.campaignYear, 11, day.day_number, 0, 0, 0);
  return now >= dayDate && day.is_published !== false;
}
function renderCalendar() {
  const grid = $('calendar-grid'); grid.innerHTML = '';
  const weekdays = ['LUNES','MARTES','MIÉRCOLES','JUEVES','VIERNES','SÁBADO','DOMINGO'];
  weekdays.forEach(label => {
    const heading = document.createElement('div');
    heading.className = 'calendar-weekday';
    heading.textContent = label;
    grid.appendChild(heading);
  });
  // La experiencia comienza el 7 de diciembre. Se alinea según el día real
  // de la semana del año configurado (en 2026, el 7 cae lunes).
  const firstWeekday = (new Date(state.campaignYear, 11, 7).getDay() + 6) % 7;
  for (let i = 0; i < firstWeekday; i++) {
    const spacer = document.createElement('div');
    spacer.className = 'calendar-empty';
    spacer.setAttribute('aria-hidden', 'true');
    grid.appendChild(spacer);
  }
  state.days.filter(day => day.day_number >= 7).forEach(day => {
    const open = canOpenDay(day);
    const done = state.openedDays.has(day.id);
    const button = document.createElement('button');
    const chapter = day.day_number <= 24 ? 'christmas-door' : 'newyear-door';
    const statusClass = done ? 'completed' : open ? 'unlocked-tile' : 'locked-tile';
    const specialClass = day.day_number === 24 ? 'holiday-door' : day.day_number === 31 ? 'final-door' : '';
    const holidaySymbols = ['❄','🎄','🎁','🔔','⭐','🕯','🍬','❅','🌟','🧦','🎀','❄','🦌','🎄','🎁','🔔','⭐','🕯','🍬','❅','🌟','🎀','🦌','🎄'];
    const newYearSymbols = ['✨','❄','🌙','⭐','🎆','🥂','🌟'];
    const symbol = day.day_number <= 24 ? holidaySymbols[(day.day_number - 1) % holidaySymbols.length] : newYearSymbols[(day.day_number - 25) % newYearSymbols.length];
    button.className = `day-tile ${chapter} ${statusClass} ${day.day_number > 24 ? 'new-year-tile' : ''} ${specialClass}`;
    button.disabled = !open;
    button.setAttribute('aria-label', `Día ${day.day_number}. ${done ? 'Recuerdo guardado' : open ? 'Sorpresa disponible' : 'Aún no disponible'}.`);
    button.innerHTML = `
      <span class="door-hinge" aria-hidden="true"></span>
      <span class="door-surface">
        <span class="door-panel door-panel-top"></span>
        <span class="door-panel door-panel-bottom"></span>
        <span class="door-wreath">${done ? '♡' : symbol}</span>
        <span class="tile-number">${String(day.day_number).padStart(2, '0')}</span>
        <span class="tile-label">${day.day_number <= 24 ? 'Navidad' : 'Año nuevo'}</span>
        <span class="door-knob"></span>
      </span>
      <span class="door-status">${done ? 'Un recuerdo' : open ? 'Toca para abrir' : 'A su tiempo'}</span>`;
    button.title = open ? day.title : 'Esta sorpresa te espera cuando llegue su día.';
    button.addEventListener('click', () => openDay(day.day_number));
    grid.appendChild(button);
  });
  const visibleDayIds = new Set(state.days.filter(day => day.day_number >= 7).map(day => day.id));
  const doneCount = [...state.openedDays].filter(id => visibleDayIds.has(id)).length;
  $('progress-count').textContent = `${doneCount} / 25`;
  $('progress-bar').style.width = `${Math.min(100, doneCount / 25 * 100)}%`;
  $('progress-caption').textContent = doneCount
    ? `Ya guardamos ${doneCount} pequeños momentos en nuestra historia.`
    : 'Cada puertecita guarda un detalle que preparé pensando en ti.';
}

async function openDay(dayNumber) {
  const day = state.days.find(d => d.day_number === dayNumber); if (!day) return;
  if (!canOpenDay(day)) { notify('Esta sorpresa está guardadita para ti. Vuelve cuando llegue su día. ✨'); return; }
  state.selectedDay = dayNumber; state.selectedDayId = day.id;
  if (!state.demo) {
    await supabase.from('day_progress').upsert({ user_id:userId(), day_id:day.id, opened_at:new Date().toISOString() }, { onConflict:'user_id,day_id', ignoreDuplicates:false });
    state.openedDays.add(day.id);
  } else state.openedDays.add(day.id);
  renderCalendar();
  let content = [], challenges = [], activities = [];
  if (state.demo) {
    content = demoContentForDay(dayNumber); challenges = [demoChallenge(dayNumber)]; activities = dayNumber===30?[demoActivity()]:[];
  } else {
    const [{data:c},{data:q},{data:a}] = await Promise.all([
      supabase.from('day_content').select('*').eq('day_id', day.id).order('sort_order'),
      supabase.from('challenges').select('*').eq('day_id', day.id).order('sort_order'),
      supabase.from('day_activities').select('*').eq('day_id', day.id).order('sort_order')
    ]);
    content = c || []; challenges = q || []; activities = a || [];
  }
  $('modal-kicker').textContent = `DÍA ${String(dayNumber).padStart(2,'0')} · ${dayNumber<=24?'UN DETALLE DE NAVIDAD':'UN SUEÑO PARA EL AÑO NUEVO'}`;
  $('modal-day-title').textContent = day.title;
  $('modal-day-intro').textContent = day.intro || day.subtitle || 'Preparé este momento con mucho cariño. Descúbrelo a tu ritmo.';
  // Los cupones se mantienen ocultos hasta responder correctamente su pregunta.
  const couponChallenge = challenges.find(item => item.title?.startsWith('Quiz del cupón'));
  let couponUnlocked = isAdmin();
  if (couponChallenge && !isAdmin() && !state.demo) {
    const { data: solved, error: solvedError } = await supabase.from('challenge_submissions')
      .select('id').eq('challenge_id', couponChallenge.id).eq('user_id', userId()).eq('is_correct', true).limit(1);
    if (solvedError) console.warn('No se pudo consultar el desbloqueo del cupón:', solvedError);
    couponUnlocked = Boolean(solved?.length);
  }
  const couponContent = couponChallenge ? content.filter(item => item.content_type === 'reward') : [];
  const visibleContent = couponChallenge && !couponUnlocked ? content.filter(item => item.content_type !== 'reward') : content;
  // La música ambiental pertenece a la sesión de acceso y continúa entre fechas.
  await renderDayContent(visibleContent, challenges.length > 0 || activities.length > 0);
  await renderChallenges(challenges, { couponContent, couponUnlocked });
  await renderActivities(activities);
  $('day-modal').classList.remove('hidden');
}
function demoContentForDay(dayNumber) {
  const rows = [{id:'d-letter',content_type:'letter',title:'Una nota para este día',body:'Hay detalles pequeños que pueden iluminar un día entero. Gracias por estar en esta historia y por descubrir cada capítulo conmigo.'}];
  if (dayNumber===24) rows.push({id:'d-video',content_type:'video',title:'La película de nuestros recuerdos',body:'Aquí podrás cargar tu video final o una recopilación de fotografías con música.'});
  if (dayNumber===31) rows.push({id:'d-time',content_type:'note',title:'Nuestra cápsula del tiempo',body:'Guarda aquí los deseos y recuerdos que quieran volver a abrir el próximo 31 de diciembre.'});
  return rows;
}
function demoChallenge(dayNumber) { return { id:`demo-challenge-${dayNumber}`, title:'La pista de hoy', prompt:dayNumber===3?'Tengo notas, pero no soy un cuaderno. Puedo acompañar un recuerdo sin decir una palabra. ¿Qué soy?':'No se puede tocar, pero puede volver a sentirse al mirar una fotografía. ¿Qué es?', hints:['Piensa en algo que guarda momentos.','Está relacionado con lo que vivimos juntos.'], difficulty:'Intermedia', demoAnswer:dayNumber===3?'una canción':'un recuerdo' }; }
function demoActivity() { return { id:'demo-activity-12', title:'Nuestros 12 deseos', prompt:'Yo ya dejé mis doce deseos para ti y para nosotros. Léelos con calma; después será tu turno de compartir los tuyos, uno por cada mes que viene.', demoAdminAnswer:'Quiero que tengamos salud, paciencia, aventuras nuevas y muchos momentos sencillos que se conviertan en recuerdos.' }; }

async function startLoginMusic({ newLogin = false } = {}) {
  if (!supabase || state.demo || !userId()) return;

  if (newLogin) sessionStorage.removeItem(playedPathsKey());
  stopPlayer();
  $('music-current-title').textContent = 'Buscando una melodía para ti…';
  $('music-current-artist').textContent = 'Déjame encontrar una canción que acompañe este momento.';

  let assignmentKey;
  try {
    assignmentKey = getMusicAssignmentKey({ newLogin });
  } catch (error) {
    console.error('No se pudo preparar la música:', error); notify('Nuestra melodía está tardando un poquito en llegar. Puedes volver a intentarlo.');
    return;
  }

  const { data, error } = await supabase.rpc('assign_login_track', { p_assignment_key: assignmentKey });
  if (error) {
    $('music-current-title').textContent = 'Pronto tendremos una melodía para este momento';
    $('music-current-artist').textContent = 'Por ahora, sigue descubriendo las pequeñas sorpresas que preparé para ti.';
    console.error('Error al asignar música de inicio:', error);
    return;
  }

  const track = Array.isArray(data) ? data[0] : data;
  if (!track?.track_id) {
    $('music-current-title').textContent = 'Una melodía está por llegar';
    $('music-current-artist').textContent = 'Muy pronto habrá más canciones para acompañar nuestros recuerdos.';
    return;
  }

  const { data: audioUrl, error: storageError } = await supabase.storage
    .from('advent-audio')
    .createSignedUrl(track.storage_path, 86400);
  if (storageError || !audioUrl?.signedUrl) {
    $('music-current-title').textContent = 'La melodía no pudo llegar esta vez';
    $('music-current-artist').textContent = 'Prueba a volver a entrar o disfruta por ahora de las demás sorpresas.'; console.error('Error al cargar audio:', storageError);
    return;
  }

  const audio = $('global-audio');
  audio.loop = false;
  audio.removeAttribute('loop');
  audio.onended = () => { void playNextLoginTrack(); };
  rememberPlayedPath(track.storage_path);
  audio.src = audioUrl.signedUrl;
  audio.load();
  $('dock-title').textContent = track.title;
  $('dock-artist').textContent = track.artist || 'Una melodía para acompañarte';
  $('music-current-title').textContent = track.title;
  $('music-current-artist').textContent = `${track.artist || 'Una canción especial'} · Quédate un ratito con esta melodía`; 
  $('audio-dock').classList.remove('hidden');
  state.currentTrack = track;

  // Intentamos iniciar al terminar el acceso. Algunos navegadores requieren
  // una interacción adicional: los controles quedan visibles para reproducir.
  try {
    await audio.play();
  } catch {
    $('dock-artist').textContent = `${track.artist || 'Nuestra música'} · Toca reproducir y déjala acompañarte`;
    notify('Tu canción está lista. Toca reproducir y deja que nos acompañe. ♡');
  }
}

const MUSIC_PLAYED_PATHS_KEY_PREFIX = 'udpt-played-paths:';
let isAdvancingMusic = false;
function playedPathsKey() { return MUSIC_PLAYED_PATHS_KEY_PREFIX + userId(); }
function getPlayedPaths() {
  try { return JSON.parse(sessionStorage.getItem(playedPathsKey()) || '[]'); }
  catch { return []; }
}
function rememberPlayedPath(path) {
  if (!path) return;
  const played = getPlayedPaths();
  if (!played.includes(path)) played.push(path);
  sessionStorage.setItem(playedPathsKey(), JSON.stringify(played));
}
async function playAdjacentLoginTrack(direction) {
  if (!supabase || state.demo || !userId() || isAdvancingMusic) return;
  isAdvancingMusic = true;
  const audio = $('global-audio');
  try {
    const { data, error } = await supabase.from('music_tracks')
      .select('id,title,artist,storage_path,active').eq('active', true).order('title');
    if (error) throw error;
    const unique = [...new Map((data || []).filter(t => t.storage_path).map(t => [t.storage_path, t])).values()];
    if (!unique.length) return;
    const currentPath = state.currentTrack?.storage_path || '';
    let index = unique.findIndex(t => t.storage_path === currentPath);
    if (index < 0) index = direction > 0 ? -1 : 0;
    const next = unique[(index + direction + unique.length) % unique.length];
    const { data: signed, error: signError } = await supabase.storage
      .from('advent-audio').createSignedUrl(next.storage_path, 86400);
    if (signError || !signed?.signedUrl) throw signError || new Error('No se pudo preparar la canción.');
    audio.pause();
    audio.onended = () => { void playNextLoginTrack(); };
    state.currentTrack = { ...next, track_id: next.id };
    rememberPlayedPath(next.storage_path);
    audio.src = signed.signedUrl;
    audio.load();
    $('dock-title').textContent = next.title;
    $('dock-artist').textContent = next.artist || 'Una melodía para acompañarte';
    $('music-current-title').textContent = next.title;
    $('music-current-artist').textContent = next.artist || 'Una canción especial';
    $('audio-dock').classList.remove('hidden');
    await audio.play();
  } catch (error) {
    console.error('No se pudo cambiar de canción:', error);
    notify('No pudimos cambiar de canción. Inténtalo nuevamente. ♡');
  } finally {
    isAdvancingMusic = false;
  }
}

async function playNextLoginTrack() {
  if (!supabase || state.demo || !userId() || isAdvancingMusic) return;
  isAdvancingMusic = true;
  const audio = $('global-audio');
  const previousPath = state.currentTrack?.storage_path || '';
  try {
    const { data, error } = await supabase.from('music_tracks')
      .select('id,title,artist,storage_path,active')
      .eq('active', true);
    if (error) throw error;

    // Archivos duplicados en la biblioteca cuentan como una sola canción.
    const byPath = new Map();
    for (const track of (data || [])) {
      if (track.storage_path && !byPath.has(track.storage_path)) byPath.set(track.storage_path, track);
    }
    const available = [...byPath.values()];
    if (!available.length) {
      $('dock-title').textContent = 'Nuestra próxima melodía está por llegar';
      $('dock-artist').textContent = 'No hay canciones activas en la biblioteca.';
      audio.pause();
      return;
    }

    let played = getPlayedPaths();
    let candidates = available.filter(track =>
      !played.includes(track.storage_path) && track.storage_path !== previousPath
    );
    if (!candidates.length) {
      // Nueva vuelta, evitando repetir inmediatamente el último archivo.
      played = previousPath ? [previousPath] : [];
      sessionStorage.setItem(playedPathsKey(), JSON.stringify(played));
      candidates = available.filter(track => track.storage_path !== previousPath);
    }
    if (!candidates.length) {
      audio.pause();
      $('dock-title').textContent = 'Has escuchado todas nuestras melodías ♡';
      $('dock-artist').textContent = 'Agrega otra canción a la biblioteca y la música continuará.';
      return;
    }

    const next = candidates[Math.floor(Math.random() * candidates.length)];
    const { data: signed, error: signedError } = await supabase.storage
      .from('advent-audio').createSignedUrl(next.storage_path, 86400);
    if (signedError || !signed?.signedUrl) throw signedError || new Error('No se pudo preparar la siguiente canción.');

    state.currentTrack = { ...next, track_id: next.id };
    rememberPlayedPath(next.storage_path);
    audio.loop = false;
    audio.removeAttribute('loop');
    audio.onended = () => { void playNextLoginTrack(); };
    audio.src = signed.signedUrl;
    audio.load();
    $('dock-title').textContent = next.title;
    $('dock-artist').textContent = next.artist || 'Una melodía para acompañarte';
    $('music-current-title').textContent = next.title;
    $('music-current-artist').textContent = `${next.artist || 'Una canción especial'} · La música continúa para nosotros ♡`;
    try { await audio.play(); }
    catch {
      $('dock-artist').textContent = `${next.artist || 'Nuestra música'} · Toca reproducir para continuar`;
      notify('La siguiente canción está lista. Toca reproducir para continuar. ♡');
    }
  } catch (error) {
    console.error('No se pudo reproducir la siguiente canción:', error);
    $('dock-artist').textContent = 'No pudimos cargar la siguiente canción. Revisa que la biblioteca tenga canciones activas.';
    notify('No pudimos cargar la siguiente canción. ♡');
  } finally {
    isAdvancingMusic = false;
  }
}

function stopPlayer() { const audio=$('global-audio'); audio.pause(); audio.onended = null; audio.loop = false; audio.removeAttribute('loop'); audio.removeAttribute('src'); audio.load(); $('audio-dock').classList.add('hidden'); state.currentTrack=null; }

async function renderDayContent(content, hasOtherContent = false) {
  const container = $('modal-day-content'); container.innerHTML='';
  if (!content.length && !hasOtherContent && !isAdmin()) {
    container.innerHTML = '<article class="content-card"><h4>Un detalle que estoy preparando para ti</h4><p>Quiero que cada sorpresa tenga algo especial. Esta todavía está tomando forma; vuelve pronto y la encontrarás esperándote. ♡</p></article>';
    return;
  }
  const signedMedia = new Map();
  if (!state.demo) {
    await Promise.all(['advent-media', 'advent-audio'].map(async bucket => {
      const paths = [...new Set(content.filter(item => item.media_path && (item.content_type === 'audio' ? 'advent-audio' : 'advent-media') === bucket).map(item => item.media_path))];
      if (!paths.length) return;
      const { data, error } = await supabase.storage.from(bucket).createSignedUrls(paths, 3600);
      if (error) console.warn(`No se pudieron preparar algunos archivos de ${bucket}:`, error);
      (data || []).forEach(file => { if (file.path && file.signedUrl) signedMedia.set(`${bucket}:${file.path}`, file.signedUrl); });
    }));
  }
  container.innerHTML = content.map(item => {
    let media = '';
    if (item.media_path && !state.demo) {
      const bucket = item.content_type === 'audio' ? 'advent-audio' : 'advent-media';
      const signedUrl = signedMedia.get(`${bucket}:${item.media_path}`);
      if (signedUrl) {
        const url = esc(signedUrl);
        if (item.content_type === 'video') media = `<video controls preload="metadata" src="${url}"></video>`;
        else if (item.content_type === 'audio') media = `<audio controls preload="none" src="${url}"></audio>`;
        else media = `<img src="${url}" alt="${esc(item.title)}" loading="lazy" decoding="async">`;
      }
    }
    const parchmentClass = item.content_type === 'letter' ? ' parchment-card' : '';
    return `<article class="content-card${parchmentClass}"><h4>${esc(item.title || 'Un detalle para ti')}</h4><p>${esc(item.body || '')}</p>${media}</article>`;
  }).join('');
}
const COUPON_QUIZ_OPTIONS = {
  8: ['9 de marzo', '11 de marzo', '11 de abril', '14 de febrero'],
  11: ['Una pulsera', 'Un libro', 'Un ramo de flores', 'Una carta'],
  14: ['Ica, Churín, Matucana', 'Matucana, Ica, Churín', 'Churín, Matucana, Ica', 'Churín, Ica, Matucana'],
  16: ['1 hijo', '2 hijos', '3 hijos', '4 hijos'],
  19: ['Your Name', 'El viaje de Chihiro', 'Demon Slayer', 'Naruto'],
  21: ['Consueduardadas', 'Eduarduras', 'Consueaventuras', 'Locuras de amor'],
  23: ['14 de febrero', '9 de marzo', '11 de marzo', '25 de diciembre']
};
async function renderChallenges(challenges, { couponContent = [], couponUnlocked = false } = {}) {
  const container = $('modal-challenges'); container.innerHTML='';
  if (!challenges.length) return;
  for (const challenge of challenges) {
    const hints = Array.isArray(challenge.hints) ? challenge.hints : [];
    const couponDay = state.selectedDay;
    const quizOptions = challenge.title?.startsWith('Quiz del cupón') ? COUPON_QUIZ_OPTIONS[couponDay] : null;
    const article = document.createElement('article'); article.className='challenge-card';
    if (quizOptions) {
      article.classList.add('coupon-quiz-card');
      article.innerHTML = `<p class="eyebrow">UNA PREGUNTA PARA GANAR TU CUPÓN</p><h4>${esc(challenge.title)}</h4><p>${esc(challenge.prompt)}</p><div class="coupon-quiz-options">${quizOptions.map((option,index)=>`<button type="button" class="coupon-quiz-option" data-answer="${esc(option)}" ${isAdmin() || couponUnlocked ? 'disabled' : ''}><span>${String.fromCharCode(65+index)}</span>${esc(option)}</button>`).join('')}</div><p class="result-text" aria-live="polite">${couponUnlocked ? '¡Este cupón ya está desbloqueado! ❤️' : isAdmin() ? 'Vista de administrador: la pregunta está lista para Consuelo.' : 'Elige una respuesta para descubrir tu sorpresa. ♡'}</p>`;
      let selectedAnswer = '';
      article.querySelectorAll('.coupon-quiz-option').forEach(button => button.addEventListener('click', () => {
        if (button.disabled) return;
        selectedAnswer = button.dataset.answer;
        article.querySelectorAll('.coupon-quiz-option').forEach(option => option.classList.toggle('selected', option === button));
      }));
      if (!isAdmin() && !couponUnlocked) {
        const submit = document.createElement('button');
        submit.type='button'; submit.className='btn btn-gold coupon-quiz-submit'; submit.textContent='Comprobar respuesta';
        article.appendChild(submit);
        submit.addEventListener('click', async () => {
          const output=article.querySelector('.result-text');
          if (!selectedAnswer) { output.textContent='Primero elige una de las cuatro opciones. ♡'; return; }
          submit.disabled=true;
          const {data,error}=await supabase.rpc('submit_challenge_answer',{p_challenge_id:challenge.id,p_answer:selectedAnswer});
          submit.disabled=false;
          if(error){console.error('Error al comprobar el cupón:',error);output.textContent='No pudimos comprobar tu respuesta. Inténtalo otra vez, cariño.';return;}
          if(data?.is_correct){
            output.textContent='¡Respuesta correcta! Tu cupón acaba de desbloquearse. ❤️';
            article.querySelectorAll('.coupon-quiz-option').forEach(option=>{option.disabled=true;option.classList.toggle('correct',option.dataset.answer===selectedAnswer);});
            submit.remove();
            if(couponContent.length) await renderDayContent(couponContent,true);
          } else {
            output.textContent='Esa no era… prueba otra opción. ¡Tú puedes! ♡';
            article.querySelectorAll('.coupon-quiz-option').forEach(option=>option.classList.remove('selected'));
            selectedAnswer='';
          }
        });
      }
      container.appendChild(article);
      continue;
    }
    article.innerHTML = `<p class="eyebrow">UNA PISTA PARA DESCUBRIR</p><h4>${esc(challenge.title)}</h4><p>${esc(challenge.prompt)}</p><input class="challenge-answer" placeholder="Escribe lo que imaginas..." maxlength="300" ${isAdmin()?'disabled':''}><div class="challenge-actions"><button class="btn btn-gold challenge-submit" ${isAdmin()?'disabled':''}>Enviar mi respuesta</button><button class="btn btn-outline hint-button" ${isAdmin() || hints.length===0?'disabled':''}>Dame una pista</button></div><p class="hint-text"></p><p class="result-text" aria-live="polite"></p>`;
    let hintIndex=0;
    const hintButton=article.querySelector('.hint-button');
    hintButton.addEventListener('click',()=>{ if(hintIndex<hints.length){article.querySelector('.hint-text').textContent=`Una ayudita ${hintIndex+1}: ${hints[hintIndex]}`;hintIndex++;if(hintIndex>=hints.length)hintButton.disabled=true;} });
    article.querySelector('.challenge-submit').addEventListener('click',async()=>{
      const answer=article.querySelector('.challenge-answer').value.trim(); const output=article.querySelector('.result-text');
      if(!answer){output.textContent='Cuéntame qué crees que puede ser. ♡';return;}
      if(state.demo){const normalized=answer.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');const expected=String(challenge.demoAnswer||'recuerdo').normalize('NFD').replace(/[\u0300-\u036f]/g,'');const ok=normalized.includes(expected)||expected.includes(normalized);output.textContent=ok?'¡Lo descubriste! Me encanta cómo piensas. ✨':'Todavía no es esa… vuelve a mirar las pistas o pide una ayudita.';return;}
      const {data,error}=await supabase.rpc('submit_challenge_answer',{p_challenge_id:challenge.id,p_answer:answer});
      if(error){console.error('Error al comprobar acertijo:',error);output.textContent='No pudimos comprobarlo en este momento. Inténtalo otra vez, cariño.';return;}
      output.textContent=data?.is_correct?'¡Lo encontraste! '+(data.explanation||'Una pieza más de nuestra historia acaba de aparecer. ✨'):'Todavía no es la respuesta… puedes intentarlo otra vez o pedirme una ayudita.';
    });
    container.appendChild(article);
  }
}
async function renderActivities(activities) {
  const container=$('modal-activities');container.innerHTML='';
  if(!activities.length)return;
  for(const activity of activities){
    let responses=[];
    if(state.demo){responses=[{id:'demo-ar',user_id:'demo-admin',answer:activity.demoAdminAnswer||'Quiero que este año nos regale salud, paciencia, aventuras y muchos momentos sencillos que se conviertan en recuerdos.',published_at:new Date().toISOString()}];}
    else {const {data}=await supabase.from('activity_responses').select('id,user_id,answer,published_at,profiles(display_name,role)').eq('activity_id',activity.id);responses=data||[];}
    const otherAnswer=responses.find(r=>r.user_id!==userId() && (isAdmin() || r.published_at));
    const ownAnswer=responses.find(r=>r.user_id===userId());
    const isBranchStory = activity.title.toLowerCase().includes('una historia que tú decides');
    const isWordSearch = activity.title.toLowerCase().includes('sopa de letras');
    const otherLabel=isWordSearch&&isAdmin()?'El vale libre que Consuelo te dejó':(isAdmin()?'Las palabras de Consuelo para ti':'Lo que Eduardo quiere compartir contigo');
    const voucherMarkup=(answer,label)=>'<section class="love-voucher"><div class="voucher-ornament">✦ ❦ ✦</div><p class="voucher-kicker">UN VALE ESPECIAL</p><h5>Vale libre para Eduardo</h5><p class="voucher-for">Con cariño, para cumplir un deseo de Consuelo</p><div class="voucher-request">'+esc(answer.slice('VALE LIBRE PARA EDUARDO'.length).trim())+'</div><p class="voucher-signature">Válido por mucho amor y una promesa cumplida ♡</p><small class="voucher-from">'+esc(label)+'</small></section>';
    const otherIsVoucher=isWordSearch&&otherAnswer?.answer?.startsWith('VALE LIBRE PARA EDUARDO');
    const ownIsVoucher=isWordSearch&&ownAnswer?.answer?.startsWith('VALE LIBRE PARA EDUARDO');

    const wordSearchWords = ['MUSEOS','MORAT','OFERTAS','HOTEL','ROCK','OREO','MEDICAL','AMOR','RULITOS','CAPIBARA','PLAYA','HELADO','PELICULAS'];
    const wordSearchMarkup = isWordSearch
      ? '<section class="wordsearch-card"><p class="wordsearch-instructions">Toca las letras en orden, en horizontal o vertical. Si encuentras una palabra, quedará marcada.</p><div class="wordsearch-words">' + wordSearchWords.map(word => '<span class="wordsearch-word" data-word="' + word + '">' + word + '</span>').join('') + '</div><div class="wordsearch-grid" aria-label="Sopa de letras interactiva"></div><p class="wordsearch-feedback" aria-live="polite">Encuentra las siete palabras escondidas.</p></section>'
      : '';
    const storyOptions = [
      {code:'A',label:'Una escapada improvisada',outcome:'La mañana empieza sin demasiados planes. Preparamos una pequeña mochila, elegimos un destino y dejamos que el camino nos sorprenda. Durante el viaje hacemos una parada para tomar algo rico, fotografiamos un paisaje y terminamos el día con la sensación de haber vivido una aventura solo nuestra.'},
      {code:'B',label:'Una tarde acogedora en casa',outcome:'Afuera puede hacer frío, pero nuestro refugio está listo. Elegimos una película, preparamos algo delicioso y nos acomodamos sin mirar el reloj. Entre bromas, abrazos y una conversación que se alarga, descubrimos que un día sencillo también puede convertirse en uno de nuestros favoritos.'},
      {code:'C',label:'Descubrir un lugar nuevo',outcome:'Salimos a caminar por un rincón que todavía no conocemos. Curioseamos, probamos algo diferente y encontramos un sitio que merece volver a visitar. No importa tanto el destino: lo bonito es descubrirlo juntos y sumar una nueva historia a nuestros recuerdos.'}
    ];
    const branchMarkup = isBranchStory
      ? '<div class="story-branch-picker"><p class="story-branch-title">Elige el camino de nuestra historia</p><div class="story-branch-options">' + storyOptions.map(option => '<button type="button" class="story-choice" data-choice="' + option.code + '"' + (isAdmin() ? ' disabled' : '') + '><strong>' + option.code + '</strong><span>' + esc(option.label) + '</span></button>').join('') + '</div><div class="story-outcome" aria-live="polite">Cuando elijas una opción, aquí aparecerá el siguiente capítulo.</div></div>'
      : '';
    const card=document.createElement('article');card.className='activity-card';
    card.innerHTML='<p class="eyebrow">UN MOMENTO PARA COMPARTIR</p><h4>'+esc(activity.title)+'</h4><p>'+esc(activity.prompt||'Hay cosas bonitas que se disfrutan más cuando las compartimos.')+'</p>'+branchMarkup+wordSearchMarkup+(otherAnswer?(otherIsVoucher?voucherMarkup(otherAnswer.answer,otherLabel):'<div class="shared-answer"><small>'+otherLabel+'</small><p>'+esc(otherAnswer.answer)+'</p></div>'):isAdmin()?'<p class="hint-text">Consuelo todavía no ha compartido sus palabras. Aquí aparecerán cuando responda.</p>':'<p class="hint-text">Eduardo está preparando sus palabras para compartirlas contigo. Vuelve a este rincón pronto. ♡</p>')+(ownAnswer?(ownIsVoucher?voucherMarkup(ownAnswer.answer,'Tu vale sorpresa'):'<div class="shared-answer"><small>Lo que compartiste</small><p>'+esc(ownAnswer.answer)+'</p></div>'):'')+'<label class="activity-response-label">Ahora te toca a ti<textarea rows="4" placeholder="Escribe lo que te nace decir..." '+(ownAnswer?'':'required')+'>'+esc(ownAnswer?.answer||'')+'</textarea></label><button class="btn btn-outline save-activity-response">'+(ownAnswer?'Editar mis palabras':'Compartir mi respuesta')+'</button><p class="result-text" aria-live="polite"></p>';
    if (isWordSearch) {
      const size=13;
      const matrix=Array.from({length:size},()=>Array(size).fill(''));
      const placements=[
        {word:'MUSEOS',row:0,col:0,dr:0,dc:1},{word:'MORAT',row:0,col:9,dr:1,dc:0},
        {word:'OFERTAS',row:2,col:0,dr:0,dc:1},{word:'HOTEL',row:4,col:10,dr:1,dc:0},
        {word:'ROCK',row:6,col:0,dr:0,dc:1},{word:'OREO',row:6,col:9,dr:1,dc:0},
        {word:'MEDICAL',row:8,col:0,dr:0,dc:1},{word:'AMOR',row:10,col:0,dr:0,dc:1},
        {word:'RULITOS',row:0,col:12,dr:1,dc:0},{word:'CAPIBARA',row:2,col:11,dr:1,dc:0},
        {word:'PLAYA',row:11,col:4,dr:0,dc:1},{word:'HELADO',row:12,col:0,dr:0,dc:1},
        {word:'PELICULAS',row:4,col:0,dr:0,dc:1}
      ];
      placements.forEach(item=>[...item.word].forEach((letter,index)=>{
        const r=item.row+item.dr*index,c=item.col+item.dc*index;
        if(matrix[r][c]&&matrix[r][c]!==letter)throw new Error('Cruce inválido: '+item.word);
        matrix[r][c]=letter;
      }));
      const alphabet='ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';
      matrix.forEach(row=>row.forEach((letter,index)=>{if(!letter)row[index]=alphabet[Math.floor(Math.random()*alphabet.length)];}));
      const grid=card.querySelector('.wordsearch-grid');
      grid.style.setProperty('--wordsearch-size',size);
      grid.innerHTML=matrix.map((row,r)=>row.map((letter,c)=>'<button type="button" class="wordsearch-cell" data-row="'+r+'" data-col="'+c+'" aria-label="Fila '+(r+1)+', columna '+(c+1)+', letra '+letter+'">'+letter+'</button>').join('')).join('');
      const selected=[],found=new Set(),feedback=card.querySelector('.wordsearch-feedback');
      const responseLabel=card.querySelector('.activity-response-label'),saveButton=card.querySelector('.save-activity-response');
      const resultText=card.querySelector('.result-text'),textarea=responseLabel.querySelector('textarea');
      const savedVoucher=ownAnswer?.answer?.startsWith('VALE LIBRE PARA EDUARDO\n');
      responseLabel.classList.add('hidden');
      saveButton.classList.toggle('hidden',!savedVoucher);
      if(savedVoucher){
        textarea.value=ownAnswer.answer.replace(/^VALE LIBRE PARA EDUARDO\n?/,'');
        textarea.readOnly=true;textarea.placeholder='Tu vale guardado';
        saveButton.classList.add('hidden');
        resultText.textContent='Este vale ya quedó guardado. ¡Una petición especial para Eduardo! ♡';
        feedback.textContent='¡Sorpresa desbloqueada! Tu vale está guardado aquí. ♡';
      }
      const resetSelection=()=>{selected.forEach(cell=>cell.button.classList.remove('wordsearch-selected'));selected.length=0;};
      grid.querySelectorAll('.wordsearch-cell').forEach(button=>button.addEventListener('click',()=>{
        if(button.classList.contains('wordsearch-found')||found.size===wordSearchWords.length)return;
        const cell={row:Number(button.dataset.row),col:Number(button.dataset.col),letter:button.textContent,button};
        if(selected.some(item=>item.button===button))return;
        if(selected.length){
          const first=selected[0],dr=cell.row-first.row,dc=cell.col-first.col;
          const valid=(dr===0&&dc!==0)||(dc===0&&dr!==0),sr=dr===0?0:Math.sign(dr),sc=dc===0?0:Math.sign(dc);
          if(!valid||cell.row!==first.row+sr*selected.length||cell.col!==first.col+sc*selected.length)resetSelection();
        }
        selected.push(cell);button.classList.add('wordsearch-selected');
        const sequence=selected.map(item=>item.letter).join(''),reverse=sequence.split('').reverse().join('');
        const completed=wordSearchWords.find(word=>word===sequence||word===reverse);
        if(completed){
          found.add(completed);selected.forEach(item=>{item.button.classList.remove('wordsearch-selected');item.button.classList.add('wordsearch-found');});
          card.querySelector('[data-word="'+completed+'"]')?.classList.add('word-found');selected.length=0;
          feedback.textContent=found.size===13?'¡Encontraste las 13 palabras! Tu vale sorpresa ya está listo. ♡':'¡Encontraste '+completed+'! Ya llevas '+found.size+' de 13 palabras.';
          if(found.size===13&&!savedVoucher){
            responseLabel.classList.remove('hidden');saveButton.classList.remove('hidden');
            textarea.readOnly=false;textarea.value='';textarea.placeholder='Escribe qué te gustaría que Eduardo hiciera por ti…';textarea.rows=3;
            responseLabel.scrollIntoView({behavior:'smooth',block:'nearest'});textarea.focus();
            saveButton.textContent='Guardar mi vale sorpresa';
          }
        }else{
          const possible=wordSearchWords.some(word=>word.startsWith(sequence)||word.endsWith(sequence));
          if(!possible){
            const last=selected[selected.length-1];resetSelection();
            if(wordSearchWords.some(word=>word.startsWith(last.letter)||word.endsWith(last.letter))){selected.push(last);last.button.classList.add('wordsearch-selected');}
            feedback.textContent='Esa combinación no forma una palabra. Sigue buscando; puedes volver a intentarlo.';
          }else feedback.textContent='Vas bien… continúa seleccionando las letras de esa palabra.';
        }
      }));
      if(savedVoucher)wordSearchWords.forEach(word=>card.querySelector('[data-word="'+word+'"]')?.classList.add('word-found'));
    }
    if (isBranchStory) {
      const savedChoice = ownAnswer?.answer.match(/Elegí la opción ([ABC])/i)?.[1]?.toUpperCase();
      const showOutcome = (code) => {
        const option = storyOptions.find(item => item.code === code);
        if (!option) return;
        card.querySelectorAll('.story-choice').forEach(button => button.classList.toggle('selected', button.dataset.choice === code));
        card.querySelector('.story-outcome').textContent = option.outcome;
      };
      card.querySelectorAll('.story-choice').forEach(button => button.addEventListener('click', () => {
        if (isAdmin()) return;
        const option = storyOptions.find(item => item.code === button.dataset.choice);
        if (!option) return;
        showOutcome(option.code);
        const textarea = card.querySelector('textarea');
        textarea.value = 'Elegí la opción ' + option.code + ': ' + option.label + '.\n\n' + option.outcome + '\n\nLo que más me gustaría de este plan es: ';
        textarea.focus();
      }));
      if (savedChoice) showOutcome(savedChoice);
    }
    card.querySelector('.save-activity-response').addEventListener('click',async()=>{
      const output=card.querySelector('.result-text'),isWordSearchActivity=activity.title.toLowerCase().includes('sopa de letras'),textarea=card.querySelector('textarea'),rawAnswer=textarea.value.trim();
      if(isWordSearchActivity&&!rawAnswer.startsWith('VALE LIBRE PARA EDUARDO')){
        if(card.querySelectorAll('.wordsearch-word.word-found').length!==13){output.textContent='Primero encuentra las 13 palabras para desbloquear tu vale. ♡';return;}
        if(!rawAnswer){output.textContent='Escribe qué te gustaría que Eduardo hiciera por ti. ♡';textarea.focus();return;}
      }else if(!rawAnswer){output.textContent='Escribe lo que sientes antes de compartirlo. ♡';return;}
      if(state.demo){output.textContent='Tu vale sorpresa quedó guardado en esta demostración. ♡';return;}
      const answer=isWordSearchActivity&&!rawAnswer.startsWith('VALE LIBRE PARA EDUARDO')?'VALE LIBRE PARA EDUARDO\n'+rawAnswer:rawAnswer;
      const {error}=await supabase.from('activity_responses').upsert({activity_id:activity.id,user_id:userId(),answer,published_at:isAdmin()?new Date().toISOString():null,updated_at:new Date().toISOString()},{onConflict:'activity_id,user_id'});
      if(error){console.error('Error al guardar respuesta compartida:',error);output.textContent='No pudimos guardar tus palabras esta vez. Inténtalo nuevamente.';}else{
        output.textContent=isWordSearchActivity?'¡Tu vale sorpresa quedó guardado! Eduardo podrá leer lo que te gustaría que hiciera por ti. ♡':'Tus palabras quedaron guardadas con cariño. '+(isAdmin()?'Ya están listas para que ella las descubra.':'Podrás volver a leerlas cuando quieras. ♡');
        if(isWordSearchActivity){textarea.value=rawAnswer;textarea.readOnly=true;textarea.placeholder='Tu vale guardado';card.querySelector('.save-activity-response').classList.add('hidden');}
      }
    });
    container.appendChild(card);
  }
}
function closeDayModal(){ $('day-modal').classList.add('hidden'); }

// Admin: calendar editor and content
function populateAdminDaySelect(){ $('admin-day-select').innerHTML=state.days.map(d=>`<option value="${d.day_number}">Día ${String(d.day_number).padStart(2,'0')} · ${esc(d.title)}</option>`).join(''); $('admin-day-select').value=String(state.selectedDay||1); }
async function fillAdminDay(){
  const day=state.days.find(d=>d.day_number===state.selectedDay);if(!day)return;
  $('admin-day-select').value=String(day.day_number);$('admin-day-title').value=day.title||'';$('admin-day-subtitle').value=day.subtitle||'';$('admin-day-intro').value=day.intro||'';$('admin-day-theme').value=day.day_theme|| (day.day_number>24?'new-year':'christmas');$('admin-day-published').checked=day.is_published!==false;
  await loadAdminContentList();
}
async function saveCampaignYear(){
  if(state.demo){notify('Modo demostración: conecta Supabase para guardar cambios.');return;}
  const year=Number($('campaign-year-field').value);
  if(!Number.isInteger(year)||year<2024||year>2100){setFeedback('campaign-year-feedback','Introduce un año válido entre 2024 y 2100.',true);return;}
  const {error}=await supabase.from('app_settings').update({campaign_year:year,updated_at:new Date().toISOString()}).eq('id',true);
  if(error){setFeedback('campaign-year-feedback',error.message,true);return;}
  state.campaignYear=year;$('year-label').textContent=String(year);setFeedback('campaign-year-feedback','Año actualizado. Las puertas seguirán ese calendario.');await loadCalendar();
}

async function saveDay(){
  if(state.demo){notify('Modo demostración: conecta Supabase para guardar cambios.');return;}
  const row={day_number:state.selectedDay,title:$('admin-day-title').value.trim(),subtitle:$('admin-day-subtitle').value.trim(),intro:$('admin-day-intro').value.trim(),day_theme:$('admin-day-theme').value,is_published:$('admin-day-published').checked};
  const {data,error}=await supabase.from('calendar_days').upsert(row,{onConflict:'day_number'}).select().single();
  if(error){setFeedback('admin-day-feedback',error.message,true);return;}
  state.days=state.days.map(d=>d.day_number===data.day_number?data:d);setFeedback('admin-day-feedback','Fecha guardada correctamente.');populateAdminDaySelect();renderCalendar();
}
async function uploadFile(bucket,file,folder){
  if(!file)return null;
  const safeName=file.name.toLowerCase().replace(/[^a-z0-9._-]/g,'-');const path=`${folder}/${crypto.randomUUID()}-${safeName}`;
  const {error}=await supabase.storage.from(bucket).upload(path,file,{upsert:false,contentType:file.type||undefined});if(error)throw error;return path;
}
async function addDayContent(){
  if(state.demo){notify('Modo demostración: el contenido se guardará cuando conectes Supabase.');return;}
  const day=state.days.find(d=>d.day_number===state.selectedDay);if(!day?.id){setFeedback('content-feedback','Guarda primero la fecha.',true);return;}
  const file=$('content-file').files[0];let media_path=null;
  try{if(file)media_path=await uploadFile(file,file.type.startsWith('audio/')?'advent-audio':'advent-media',`days/${state.selectedDay}`);}catch(e){setFeedback('content-feedback',e.message,true);return;}
  const payload={day_id:day.id,content_type:$('content-type').value,title:$('content-title').value.trim(),body:$('content-body').value.trim(),media_path,sort_order:Date.now()};
  const {error}=await supabase.from('day_content').insert(payload);if(error){setFeedback('content-feedback',error.message,true);return;}
  $('content-title').value='';$('content-body').value='';$('content-file').value='';setFeedback('content-feedback','Contenido agregado a la fecha.');await loadAdminContentList();
}
async function loadAdminContentList(){
  const day=state.days.find(d=>d.day_number===state.selectedDay);if(!day)return;
  if(state.demo){$('admin-content-list').innerHTML='<p class="admin-list-item">Los archivos y cartas se administrarán al conectar Supabase.</p>';return;}
  const {data}=await supabase.from('day_content').select('id,title,content_type').eq('day_id',day.id).order('sort_order');
  $('admin-content-list').innerHTML=(data||[]).map(item=>`<div class="admin-list-item"><strong>${esc(item.content_type)}</strong> · ${esc(item.title||'Sin título')}</div>`).join('')||'<p class="admin-list-item">Todavía no hay contenido en esta fecha.</p>';
}
async function addChallenge(){
  if(state.demo){notify('Conecta Supabase para guardar acertijos.');return;}
  const day=state.days.find(d=>d.day_number===state.selectedDay);if(!day?.id)return;
  const accepted=$('challenge-answers').value.split('|').map(x=>x.trim()).filter(Boolean);
  if(!accepted.length){setFeedback('challenge-feedback','Añade al menos una respuesta aceptada.',true);return;}
  const hints=[$('challenge-hint1').value.trim(),$('challenge-hint2').value.trim()].filter(Boolean);
  const {data:challenge,error}=await supabase.from('challenges').insert({day_id:day.id,title:$('challenge-title').value.trim(),prompt:$('challenge-prompt').value.trim(),hints,difficulty:$('challenge-difficulty').value,sort_order:Date.now()}).select().single();
  if(error){setFeedback('challenge-feedback',error.message,true);return;}
  const {error:solutionError}=await supabase.from('challenge_solutions').insert({challenge_id:challenge.id,accepted_answers:accepted,explanation:$('challenge-explanation').value.trim()});
  if(solutionError){setFeedback('challenge-feedback','El acertijo se creó, pero hubo un problema al guardar la solución: '+solutionError.message,true);return;}
  ['challenge-title','challenge-prompt','challenge-hint1','challenge-hint2','challenge-answers','challenge-explanation'].forEach(id=>$(id).value='');setFeedback('challenge-feedback','Acertijo y solución guardados. La solución solo podrá verla el administrador.');
}
async function uploadTrack(){
  if(state.demo){notify('Conecta Supabase para subir canciones reales.');return;}
  const file=$('track-file').files[0];if(!file){setFeedback('track-feedback','Selecciona un archivo de audio.',true);return;}
  try{
    const storage_path=await uploadFile('advent-audio',file,'library');let cover_path=null;const cover=$('track-cover').files[0];if(cover)cover_path=await uploadFile('advent-media',cover,'covers');
    const {error}=await supabase.from('music_tracks').insert({title:$('track-title').value.trim()||file.name,artist:$('track-artist').value.trim(),storage_path,cover_path,active:true});
    if(error){setFeedback('track-feedback',error.message,true);return;}
    $('track-title').value='';$('track-artist').value='';$('track-file').value='';$('track-cover').value='';setFeedback('track-feedback','Canción agregada a la biblioteca.');await loadAdminTrackList();
  }catch(error){setFeedback('track-feedback',error.message,true);}
}
async function loadAdminTrackList(){
  if(state.demo){$('admin-track-list').innerHTML='<p class="admin-list-item">En el modo real aquí aparecerán tus canciones cargadas.</p>';return;}
  const {data,error}=await supabase.from('music_tracks').select('id,title,artist,active').order('created_at',{ascending:false});
  $('admin-track-list').innerHTML=error?`<p class="admin-list-item">${esc(error.message)}</p>`:(data||[]).map(t=>`<div class="admin-list-item"><strong>${esc(t.title)}</strong> · ${esc(t.artist||'Artista no indicado')} · ${t.active?'Activa':'Inactiva'} <button class="track-toggle btn btn-outline" data-id="${t.id}" data-active="${t.active}">${t.active?'Desactivar':'Activar'}</button></div>`).join('')||'<p class="admin-list-item">Todavía no has agregado canciones.</p>';
  document.querySelectorAll('.track-toggle').forEach(b=>b.addEventListener('click',async()=>{const {error}=await supabase.from('music_tracks').update({active:b.dataset.active!=='true'}).eq('id',b.dataset.id);if(error)notify(error.message);else loadAdminTrackList();}));
}
async function addActivity(){
  if(state.demo){notify('Conecta Supabase para publicar actividades compartidas.');return;}
  const day=state.days.find(d=>d.day_number===state.selectedDay);if(!day?.id)return;
  const {data:activity,error}=await supabase.from('day_activities').insert({day_id:day.id,title:$('activity-title').value.trim(),prompt:$('activity-prompt').value.trim(),sort_order:Date.now()}).select().single();
  if(error){setFeedback('activity-feedback',error.message,true);return;}
  const answer=$('activity-admin-answer').value.trim();
  if(answer){const {error:answerError}=await supabase.from('activity_responses').upsert({activity_id:activity.id,user_id:userId(),answer,published_at:$('activity-publish').checked?new Date().toISOString():null,updated_at:new Date().toISOString()},{onConflict:'activity_id,user_id'});if(answerError){setFeedback('activity-feedback','Actividad creada, pero no se publicó tu respuesta: '+answerError.message,true);return;}}
  $('activity-title').value='';$('activity-prompt').value='';$('activity-admin-answer').value='';setFeedback('activity-feedback','Actividad compartida creada. Tu pareja verá tu respuesta cuando esté publicada.');
}
async function loadAdminResponses(){
  if(!isAdmin())return;
  if(state.adminResponsesLoaded)return;
  const box=$('admin-responses-list');if(state.demo){box.innerHTML='<div class="admin-list-item"><strong>Demostración</strong> · Cuando tu pareja responda actividades y acertijos, podrás revisar aquí sus respuestas e intentos.</div>';state.adminResponsesLoaded=true;return;}
  const [{data:answers},{data:attempts}]=await Promise.all([
    supabase.from('activity_responses').select('answer,published_at,updated_at,profiles(display_name,role),day_activities(title)').order('updated_at',{ascending:false}).limit(50),
    supabase.from('challenge_submissions').select('answer,is_correct,attempted_at,profiles(display_name),challenges(title)').order('attempted_at',{ascending:false}).limit(50)
  ]);
  let html='';(answers||[]).forEach(a=>{const who=a.profiles?.display_name||'Participante';html+=`<div class="admin-list-item"><strong>${esc(who)}</strong> · ${esc(a.day_activities?.title||'Actividad')}<p>${esc(a.answer)}</p></div>`;});
  (attempts||[]).forEach(a=>{html+=`<div class="admin-list-item"><strong>${a.is_correct?'✓ Correcto':'Intento'}</strong> · ${esc(a.profiles?.display_name||'Participante')} · ${esc(a.challenges?.title||'Acertijo')}<p>${esc(a.answer)}</p></div>`;});
  box.innerHTML=html||'<p class="admin-list-item">Todavía no hay respuestas registradas.</p>';
  state.adminResponsesLoaded=true;
}

// Álbum compartido
function memoryCardMarkup(item) {
  const dateLabel = item.created_at
    ? new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short' }).format(new Date(item.created_at))
    : 'Para siempre';
  const author = item.profiles?.display_name || item.author || 'Nosotros';
  return `<article class="memory-card ${item.media_path ? 'has-photo' : 'text-memory'}">
    <span class="memory-tape" aria-hidden="true"></span>
    <div class="memory-photo"><div class="memory-placeholder"><span>✧</span><small>Revelando nuestro recuerdo…</small></div></div>
    <div class="memory-caption">
      <p>${esc(item.caption)}</p>
      <div class="memory-meta"><span>♡ ${esc(author)}</span><time>${esc(dateLabel)}</time></div>
    </div>
    <span class="memory-seal" aria-hidden="true">✦</span>
  </article>`;
}

function showMemoryPhotoFallback(holder, message = 'Fotografía temporalmente no disponible') {
  const placeholder = document.createElement('div');
  placeholder.className = 'memory-placeholder';
  const symbol = document.createElement('span');
  symbol.textContent = '✧';
  const note = document.createElement('small');
  note.textContent = message;
  placeholder.append(symbol, note);
  holder.replaceChildren(placeholder);
}

async function refreshMemoryImage(image) {
  if (!image || image.dataset.retrying === 'true') return;
  const path = image.dataset.memoryPath;
  const holder = image.closest('.memory-photo');
  if (!path || !holder) return;
  const attempts = Number(image.dataset.retryCount || 0);
  if (attempts >= 2) {
    showMemoryPhotoFallback(holder);
    return;
  }
  image.dataset.retrying = 'true';
  try {
    const { data, error } = await supabase.storage.from('advent-media').createSignedUrl(path, 604800);
    if (error || !data?.signedUrl) throw error || new Error('No se recibió un enlace válido.');
    const replacement = document.createElement('img');
    replacement.alt = 'Fotografía de un recuerdo compartido';
    replacement.dataset.memoryPath = path;
    replacement.dataset.retryCount = String(attempts + 1);
    replacement.loading = 'eager';
    replacement.decoding = 'async';
    replacement.referrerPolicy = 'no-referrer';
    replacement.addEventListener('error', () => { void refreshMemoryImage(replacement); }, { once: true });
    replacement.src = data.signedUrl;
    holder.replaceChildren(replacement);
  } catch (error) {
    console.error('No se pudo recuperar la fotografía:', path, error);
    showMemoryPhotoFallback(holder);
  }
}

function attachMemoryImageRecovery(grid, items, imageUrls) {
  const cards = [...grid.querySelectorAll('.memory-card')];
  items.forEach((item, index) => {
    if (!item.media_path) return;
    const holder = cards[index]?.querySelector('.memory-photo');
    if (!holder) return;
    const url = imageUrls.get(item.media_path);
    if (!url) {
      showMemoryPhotoFallback(holder);
      return;
    }
    const image = document.createElement('img');
    image.alt = 'Fotografía de un recuerdo compartido';
    image.dataset.memoryPath = item.media_path;
    image.dataset.retryCount = '0';
    image.loading = 'eager';
    image.decoding = 'async';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => { void refreshMemoryImage(image); }, { once: true });
    // Asignar src como propiedad evita interpretar la URL firmada dentro de HTML.
    image.src = url;
    holder.replaceChildren(image);
  });
}

async function loadMemories({ force = false } = {}) {
  if (state.memoriesLoaded && !force) return;
  const grid = $('memories-grid'); grid.innerHTML = '';
  if (state.demo) {
    const examples = [
      { caption: '“Los momentos más sencillos también pueden convertirse en nuestros recuerdos favoritos.”', author: 'Eduardo y Consuelo' },
      { caption: 'Este álbum se llenará con esas fotografías que nos hacen volver a sonreír.', author: 'Nuestra historia' }
    ];
    grid.innerHTML = examples.map(item => memoryCardMarkup(item)).join('');
    state.memoriesLoaded = true; return;
  }
  const { data, error } = await supabase.from('shared_memories').select('id,caption,media_path,created_at,profiles(display_name)').order('created_at', { ascending: false });
  if (error) {
    console.error('Error cargando recuerdos:', error);
    grid.innerHTML = '<p class="memory-empty-note">Nuestro álbum está tomando aire un momento. Vuelve a abrirlo dentro de poquito. ♡</p>'; return;
  }
  const items = data || [];
  const imageUrls = new Map();
  // Firmar cada archivo individualmente evita que un fallo parcial en el lote
  // deje fotografías sin URL. Cada tarjeta conserva su propia ruta para reintentar.
  await Promise.all(items.filter(item => item.media_path).map(async item => {
    const { data: signed, error: signedError } = await supabase.storage
      .from('advent-media').createSignedUrl(item.media_path, 604800);
    if (signedError || !signed?.signedUrl) {
      console.warn('No se pudo preparar la fotografía:', item.media_path, signedError);
      return;
    }
    imageUrls.set(item.media_path, signed.signedUrl);
  }));
  grid.innerHTML = items.map(item => memoryCardMarkup(item)).join('');
  attachMemoryImageRecovery(grid, items, imageUrls);
  if (!items.length) grid.innerHTML = '<p class="memory-empty-note">Aún nos esperan muchas páginas bonitas. Empieza guardando una fotografía que te haga sonreír. ♡</p>';
  state.memoriesLoaded = true;
}
async function addMemory(event){
  event.preventDefault();const caption=$('memory-caption').value.trim();const file=$('memory-file').files[0];if(!caption){setFeedback('memory-feedback','Cuéntame unas palabras sobre este instante.',true);return;}
  if(state.demo){setFeedback('memory-feedback','Este recuerdo ya forma parte de nuestro pequeño álbum. ♡');return;}
  try{const media_path=file?await uploadFile('advent-media',file,'memories'):null;const {error}=await supabase.from('shared_memories').insert({user_id:userId(),caption,media_path});if(error){console.error('Error guardando recuerdo:',error);setFeedback('memory-feedback','No pudimos guardar la fotografía esta vez. Inténtalo nuevamente.',true);return;}$('memory-caption').value='';$('memory-file').value='';setFeedback('memory-feedback','Este instante ya tiene un lugar en nuestro álbum. ♡');await loadMemories({ force: true });}catch(error){console.error('Error guardando el recuerdo:',error);setFeedback('memory-feedback','No pudimos guardar este instante ahora. Inténtalo una vez más.',true);}
}
async function loadMusicLibrary() {
  if (state.musicLibraryLoaded) return;
  const box = $('music-library'); box.innerHTML = '';
  if (state.demo) {
    box.innerHTML = '<article class="music-item"><strong>Nuestras melodías</strong><span>Cada canción guarda un pedacito de nuestra historia.</span></article>';
    state.musicLibraryLoaded = true; return;
  }
  const { data, error } = await supabase.from('music_tracks').select('id,title,artist,cover_path,active').eq('active', true).order('title');
  if (error) { console.error('Error cargando biblioteca musical:', error); box.textContent = 'No pudimos abrir las canciones ahora. Vuelve a intentarlo más tarde.'; return; }
  box.innerHTML = (data || []).map(track => `<article class="music-item"><strong>${esc(track.title)}</strong><span>${esc(track.artist || 'Artista no indicado')}</span></article>`).join('') || '<p class="muted">Aún nos esperan melodías por compartir. Pronto habrá más canciones para acompañar nuestros recuerdos. ♡</p>';
  state.musicLibraryLoaded = true;
}

// Inicialización: restaurar sesión si ya existe.
(async function init(){
  if(SUPABASE_READY){
    document.querySelector('.login-divider')?.classList.add('hidden');
    document.querySelector('.demo-actions')?.classList.add('hidden');
    document.querySelector('.login-demo-note')?.classList.add('hidden');
  }
  if(!supabase) return;
  const {data:{session}}=await supabase.auth.getSession();
  if(session) await loadAuthenticatedUser(session, { newLogin: false });
  supabase.auth.onAuthStateChange(async(_event,sessionNow)=>{
    if(_event==='SIGNED_OUT' && !state.demo){state.session=null;state.profile=null;showScreen('welcome-screen');}
  });
})();
