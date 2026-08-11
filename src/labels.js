import * as THREE from 'three';
import { BODY_DATA, PLANET_ORDER } from './data.js';

const RANGE = {
  galaxy: { min: 260, max: 1100 },
  kuiper: { min: 90, max: 300 },
  oort: { min: 150, max: 420 },
};

export function createLabelLayer() {
  const layer = document.getElementById('labels');
  const els = new Map();

  function add(key, name) {
    const d = document.createElement('div');
    d.className = 'lbl';
    d.textContent = name;
    d.style.display = 'none';
    layer.appendChild(d);
    els.set(key, d);
  }

  add('sun', 'Sun');
  for (const k of PLANET_ORDER) add(k, BODY_DATA[k].name);
  add('kuiper', 'Kuiper Belt');
  add('oort', 'Oort Cloud');
  add('galaxy', 'Milky Way');

  const tmp = new THREE.Vector3();

  return {
    update(camera, refs, radius, enabled) {
      for (const [key, el] of els) {
        const ref = refs.get(key);
        if (!ref) {
          el.style.display = 'none';
          continue;
        }
        const r = RANGE[key] || BODY_DATA[key] || { min: 0, max: 9999 };
        const show = enabled && radius > r.min && radius < r.max;
        if (!show) {
          el.style.display = 'none';
          continue;
        }
        ref.getWorldPosition(tmp);
        tmp.project(camera);
        if (tmp.z > 1) {
          el.style.display = 'none';
          continue;
        }
        el.style.display = 'block';
        el.style.left = (tmp.x * 0.5 + 0.5) * innerWidth + 'px';
        el.style.top = (-tmp.y * 0.5 + 0.5) * innerHeight + 'px';
      }
    },
  };
}
