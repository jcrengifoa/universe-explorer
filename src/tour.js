import * as THREE from 'three';
import { setTourText, setTourCount, showTour, hideTour } from './ui.js';

const STOPS = [
  {
    title: 'Our Solar System',
    text: 'Scroll to zoom in and out. Hold and drag to look around. Distances here are compressed — in reality the space between worlds is hundreds of millions of kilometres.',
    point: [0, 0, 0],
    radius: 64,
    hold: 7,
  },
  {
    title: 'The Sun',
    text: 'A G-type main-sequence star. Inside its core, nuclear fusion converts about 600 million tonnes of hydrogen into helium every second. It holds 99.86% of the Solar System’s mass.',
    key: 'sun',
    radius: 9,
    hold: 7,
  },
  {
    title: 'The Inner Planets',
    text: 'Four small rocky worlds — Mercury, Venus, Earth and Mars. Only Earth, with its liquid water, protective atmosphere and magnetic field, is known to host life.',
    point: [0, 0, 0],
    radius: 30,
    hold: 7,
  },
  {
    title: 'The Asteroid Belt',
    text: 'Rubble left over from the Solar System’s formation, orbiting between Mars and Jupiter. Combined, it would form a body smaller than our Moon.',
    point: [0, 0, 0],
    radius: 36,
    hold: 6,
  },
  {
    title: 'The Gas Giants',
    text: 'Jupiter and Saturn are vast worlds of hydrogen and helium. Jupiter alone is more massive than every other planet combined, and Saturn’s rings span 280,000 km.',
    key: 'jupiter',
    radius: 62,
    hold: 6,
  },
  {
    title: 'The Ice Giants',
    text: 'Uranus and Neptune are cold, deep blue worlds rich in water, methane and ammonia ices. Their supersonic winds can exceed 2,000 km/h.',
    key: 'uranus',
    radius: 80,
    hold: 6,
  },
  {
    title: 'The Kuiper Belt',
    text: 'Beyond Neptune lies a ring of frozen worlds — including Pluto — and the reservoir of short-period comets.',
    key: 'kuiper',
    radius: 118,
    hold: 6,
  },
  {
    title: 'The Oort Cloud',
    text: 'A spherical shell of trillions of comets surrounding the Solar System, reaching almost a light-year from the Sun. Long-period comets are born here.',
    key: 'oort',
    radius: 190,
    hold: 7,
  },
  {
    title: 'Our Milky Way',
    text: 'A spiral galaxy of 100 to 400 billion stars. Our Sun is just one of them, orbiting the supermassive black hole at the galactic centre every ~230 million years.',
    key: 'galaxy',
    radius: 360,
    hold: 8,
  },
  {
    title: 'The Cosmic Web',
    text: 'Zoom out and the galaxy itself becomes a speck. The observable universe holds roughly two trillion galaxies, strung into filaments and clusters across 93 billion light-years.',
    key: 'cosmic',
    radius: 1500,
    hold: 8,
  },
  {
    title: 'End of the Journey',
    text: 'This is just a model — a tiny snapshot of a universe far vaster than any map can show. Keep exploring on your own.',
    point: [0, 0, 0],
    radius: 64,
    hold: 6,
  },
];

export class Tour {
  constructor({ controls, refs, onStop }) {
    this.controls = controls;
    this.refs = refs;
    this.onStop = onStop;
    this.active = false;
    this.index = -1;
    this.phase = 'idle';
    this.timer = 0;
    this.hold = 1;

    document.getElementById('tour-prev').addEventListener('click', () => this.prev());
    document.getElementById('tour-next').addEventListener('click', () => this.next());
    document.getElementById('tour-close').addEventListener('click', () => this.stop());
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.index = -1;
    showTour();
    this.next();
  }

  stop() {
    if (!this.active) return;
    this.active = false;
    this.phase = 'idle';
    hideTour();
    if (this.onStop) this.onStop();
  }

  _resolve(s) {
    if (s.key) {
      const m = this.refs.get(s.key);
      const wp = new THREE.Vector3();
      m.getWorldPosition(wp);
      return wp;
    }
    return new THREE.Vector3(...s.point);
  }

  next() {
    if (!this.active) return;
    this.index = (this.index + 1) % STOPS.length;
    this._go();
  }

  prev() {
    if (!this.active) return;
    this.index = (this.index - 1 + STOPS.length) % STOPS.length;
    this._go();
  }

  _go() {
    const s = STOPS[this.index];
    this.phase = 'travel';
    setTourCount(this.index, STOPS.length);
    setTourText({ title: s.title, text: '', progress: 0 });
    this.controls.flyTo({
      target: this._resolve(s),
      radius: s.radius,
      duration: 3.4,
      onEnd: () => {
        this.phase = 'hold';
        this.timer = s.hold;
        this.hold = s.hold;
        setTourText({ title: s.title, text: s.text, progress: 1 });
      },
    });
  }

  update(dt) {
    if (!this.active || this.phase !== 'hold') return;
    this.timer -= dt;
    const s = STOPS[this.index];
    setTourText({ title: s.title, text: s.text, progress: 1 - Math.max(0, this.timer / this.hold) });
    if (this.timer <= 0) this.next();
  }
}
