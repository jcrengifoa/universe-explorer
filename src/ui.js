import { BODY_DATA, PLANET_ORDER } from './data.js';

export const settings = {
  orbits: true,
  labels: true,
  starfield: true,
  galaxy: true,
  nebula: true,
  bloom: true,
  speed: 1,
  bloomStrength: 1,
  starBrightness: 1,
};

const $ = s => document.querySelector(s);

export function showInfo(key) {
  const card = $('#info-card');
  const d = BODY_DATA[key];
  if (!d) {
    card.classList.remove('show');
    return;
  }
  $('#info-type').textContent = d.type;
  $('#info-name').textContent = d.name;
  $('#info-desc').textContent = d.desc;
  const dl = $('#info-facts');
  dl.innerHTML = '';
  for (const [k, v] of Object.entries(d.facts)) {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = v;
    dl.appendChild(dt);
    dl.appendChild(dd);
  }
  card.classList.add('show');
}

export function hideInfo() {
  $('#info-card').classList.remove('show');
}

export function showTour() {
  $('#tour').classList.add('show');
}

export function hideTour() {
  $('#tour').classList.remove('show');
}

export function setTourText({ title, text, progress }) {
  $('#tour-title').textContent = title;
  $('#tour-text').textContent = text;
  $('#tour-progress').style.width = Math.max(0, Math.min(1, progress)) * 100 + '%';
}

export function setTourCount(cur, total) {
  $('#tour-count').textContent = (cur + 1) + ' / ' + total;
}

export function hideIntro() {
  $('#intro').classList.remove('show');
}

export function initUI(handlers) {
  const { onFocus, onJourney, onReset } = handlers;

  const sel = $('#focus-select');
  const add = (v, label) => {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = label;
    sel.appendChild(o);
  };
  add('free', 'Free view');
  add('sun', 'The Sun');
  for (const k of PLANET_ORDER) add(k, BODY_DATA[k].name);
  add('kuiper', 'Kuiper Belt');
  add('oort', 'Oort Cloud');
  add('galaxy', 'Milky Way');
  add('cosmic', 'Cosmic Scale');
  sel.addEventListener('change', () => onFocus(sel.value));

  const bindToggle = (id, cb) => {
    const el = $(id);
    el.addEventListener('change', () => cb(el.checked));
  };

  bindToggle('#t-orbits', v => { settings.orbits = v; });
  bindToggle('#t-labels', v => { settings.labels = v; });
  bindToggle('#t-stars', v => { settings.starfield = v; });
  bindToggle('#t-galaxy', v => { settings.galaxy = v; });
  bindToggle('#t-nebula', v => { settings.nebula = v; });
  bindToggle('#t-bloom', v => { settings.bloom = v; });

  $('#speed-range').addEventListener('input', e => {
    settings.speed = parseFloat(e.target.value);
    $('#speed-out').textContent = settings.speed.toFixed(1) + '×';
  });
  $('#bloom-range').addEventListener('input', e => {
    settings.bloomStrength = parseFloat(e.target.value);
    $('#bloom-out').textContent = settings.bloomStrength.toFixed(2);
  });
  $('#star-range').addEventListener('input', e => {
    settings.starBrightness = parseFloat(e.target.value);
    $('#star-out').textContent = settings.starBrightness.toFixed(2);
  });

  $('#btn-reset').addEventListener('click', onReset);
  $('#btn-journey').addEventListener('click', onJourney);

  $('#panel-toggle').addEventListener('click', () => {
    $('#panel').classList.toggle('collapsed');
  });
}
