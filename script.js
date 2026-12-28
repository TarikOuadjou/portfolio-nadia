const $ = s => document.querySelector(s);
const nombre = (n, d) => n.toLocaleString('fr-FR', {minimumFractionDigits: d, maximumFractionDigits: d});
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Pendule : la période affichée et l'animation suivent T = 2π√(L/g) */
{
  const g = 9.81, curseur = $('#longueur'), pendule = $('#balancier');
  let T, phase = 0, avant = 0, visible = false;
  const regler = () => {
    const L = +curseur.value, y = 8 + 20 + L * 40;
    T = 2 * Math.PI * Math.sqrt(L / g);
    $('#longueur-val').textContent = nombre(L, 2) + ' m';
    $('#periode').textContent = nombre(T, 2) + ' s';
    $('#tige').setAttribute('d', `M50 8V${y}`);
    $('#masse').setAttribute('cy', y);
  };
  const incliner = a => pendule.setAttribute('transform', `rotate(${a} 50 8)`);
  const image = t => {
    if (!visible) return;
    phase += Math.min(t - avant, 100) / 1000 / T * 2 * Math.PI;
    avant = t;
    incliner(12 * Math.cos(phase));
    requestAnimationFrame(image);
  };
  curseur.oninput = regler;
  regler();
  incliner(12);
  if (!calme) new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !visible) { visible = true; avant = performance.now(); requestAnimationFrame(image); }
    else if (!e.isIntersecting) visible = false;
  }).observe($('.oval'));
}

/* Oscilloscope : signal carré, 5 ms à l'écran, de 220 à 1760 Hz par demi-tons */
{
  const curseur = $('#freq'), bouton = $('#son');
  let audio, osc, gain;
  const frequence = () => 220 * 2 ** (curseur.value / 12);
  const dessiner = () => {
    const f = frequence(), demi = 600 / (0.005 * f) / 2;
    let d = 'M0 45', haut = true;
    for (let x = demi; x < 600; x += demi) { haut = !haut; d += `H${x.toFixed(1)}V${haut ? 45 : 135}`; }
    $('#trace').setAttribute('d', d + 'H600');
    $('#freq-val').textContent = nombre(f, 0) + ' Hz';
    curseur.setAttribute('aria-valuetext', nombre(f, 0) + ' hertz');
    if (osc) osc.frequency.setValueAtTime(f, audio.currentTime);
  };
  const arreter = () => {
    if (!osc) return;
    gain.gain.setTargetAtTime(0, audio.currentTime, .015);
    osc.stop(audio.currentTime + .1);
    osc = null;
    bouton.textContent = 'Écouter le signal';
    bouton.setAttribute('aria-pressed', 'false');
  };
  bouton.onclick = () => {
    if (osc) return arreter();
    audio ??= new AudioContext();
    audio.resume();
    osc = audio.createOscillator();
    gain = audio.createGain();
    osc.type = 'square';
    osc.frequency.value = frequence();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(.04, audio.currentTime, .02); // volume volontairement faible
    osc.connect(gain).connect(audio.destination);
    osc.start();
    bouton.textContent = 'Couper le son';
    bouton.setAttribute('aria-pressed', 'true');
  };
  curseur.oninput = dessiner;
  dessiner();
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) arreter(); }).observe($('.scope'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) arreter(); });
}

/* Agrandissement des images */
{
  const d = $('dialog'), img = d.querySelector('img');
  document.querySelectorAll('figure button').forEach(b => b.onclick = () => {
    const source = b.querySelector('img');
    img.src = source.src;
    img.alt = source.alt;
    d.querySelector('p').textContent = b.closest('figure').querySelector('figcaption').textContent;
    d.showModal();
  });
  d.onclick = e => { if (e.target !== img) d.close(); };
}

/* Copie de l'adresse */
$('#copier').onclick = async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('nadiaouadjou@gmail.com'); b.textContent = 'Adresse copiée'; }
  catch { b.textContent = 'Copie impossible'; }
  setTimeout(() => b.textContent = 'Copier mon e-mail', 2500);
};

/* Pages : l'adresse (#projets, #loire...) choisit la page affichée.
   Une ancre située dans une page (#contact) ouvre cette page puis défile jusqu'à elle. */
{
  const pages = [...document.querySelectorAll('.page')], titre = document.title;
  const afficher = premier => {
    const id = location.hash.slice(1) || 'accueil';
    if (id === 'contenu') return;
    const cible = document.getElementById(id) || pages[0];
    const page = cible.closest('.page') || pages[0];
    pages.forEach(p => p.classList.toggle('active', p === page));
    const menu = page.dataset.menu || cible.id;
    document.querySelectorAll('.nav nav a').forEach(a => {
      if (a.hash === '#' + menu) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = page === pages[0] ? titre : page.querySelector('h1').textContent + ', Nadia Ouadjou';
    if (cible === page) scrollTo({top: 0, behavior: 'instant'}); else cible.scrollIntoView();
    if (!premier) $('#contenu').focus({preventScroll: true});
  };
  addEventListener('hashchange', () => afficher(false));
  // Recliquer sur le lien de la page courante ramène aussi au bon endroit
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && a.hash === location.hash) afficher(false);
  });
  afficher(true);
}

/* Mode clair / sombre : clair par défaut, le choix du visiteur est mémorisé */
{
  const racine = document.documentElement, bouton = $('#theme');
  const appliquer = sombre => {
    if (sombre) racine.dataset.theme = 'sombre'; else delete racine.dataset.theme;
    bouton.setAttribute('aria-pressed', sombre);
    $('meta[name="theme-color"]').content = sombre ? '#1d070c' : '#47000F';
  };
  appliquer(racine.dataset.theme === 'sombre');
  bouton.onclick = () => {
    const sombre = racine.dataset.theme !== 'sombre';
    appliquer(sombre);
    try { localStorage.setItem('theme', sombre ? 'sombre' : 'clair'); } catch (e) {}
  };
}
