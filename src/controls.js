import * as THREE from 'three';

const EASE = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class UniverseControls {
  constructor(camera, dom) {
    this.camera = camera;
    this.dom = dom;
    this.target = new THREE.Vector3(0, 0, 0);
    this.radius = 64;
    this.targetRadius = 64;
    this.phi = 1.22;
    this.theta = 0.75;
    this.minRadius = 1.5;
    this.maxRadius = 2350;
    this.velPhi = 0;
    this.velTheta = 0;
    this.followMesh = null;
    this.flight = null;
    this.onTap = null;
    this.dragging = false;
    this.downX = 0;
    this.downY = 0;
    this.downT = 0;
    this.moveDist = 0;
    this.pointers = new Map();
    this.pinchDist = 0;
    this.pinchRadius = 0;
    this._bind();
  }

  _bind() {
    const dom = this.dom;
    dom.addEventListener('pointerdown', e => this._down(e));
    dom.addEventListener('wheel', e => this._wheel(e), { passive: false });
    window.addEventListener('pointermove', e => this._move(e));
    window.addEventListener('pointerup', e => this._up(e));
    window.addEventListener('pointercancel', e => this._up(e));
  }

  _down(e) {
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 1) {
      this.dragging = true;
      this.downX = e.clientX;
      this.downY = e.clientY;
      this.downT = performance.now();
      this.moveDist = 0;
      this.flight = null;
      this.followMesh = null;
      this.dom.style.cursor = 'grabbing';
    } else if (this.pointers.size === 2) {
      this.dragging = false;
      const [a, b] = [...this.pointers.values()];
      this.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      this.pinchRadius = this.targetRadius;
    }
  }

  _move(e) {
    if (!this.pointers.has(e.pointerId)) return;
    const p = this.pointers.get(e.pointerId);
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (this.pinchDist > 0 && d > 0) {
        this.targetRadius = THREE.MathUtils.clamp(
          this.pinchRadius * (this.pinchDist / d),
          this.minRadius,
          this.maxRadius
        );
      }
    } else if (this.dragging) {
      this.moveDist += Math.hypot(dx, dy);
      this.velTheta -= dx * 0.0042;
      this.velPhi -= dy * 0.0042;
    }
  }

  _up(e) {
    const had = this.pointers.delete(e.pointerId);
    if (this.pointers.size === 1) {
      this.dragging = true;
      this.dom.style.cursor = 'grabbing';
      const [p] = this.pointers.values();
      this.downX = p.x;
      this.downY = p.y;
      this.moveDist = 0;
      this.downT = performance.now();
    } else if (this.pointers.size === 0) {
      this.dragging = false;
      this.pinchDist = 0;
      this.dom.style.cursor = 'grab';
      if (had && this.moveDist < 8 && performance.now() - this.downT < 500 && this.onTap) {
        this.onTap(e);
      }
    }
  }

  _wheel(e) {
    e.preventDefault();
    this.flight = null;
    this.targetRadius = THREE.MathUtils.clamp(
      this.targetRadius * Math.exp(e.deltaY * 0.0015),
      this.minRadius,
      this.maxRadius
    );
  }

  flyToMesh(mesh, radius, duration = 3) {
    const wp = this._wp || (this._wp = new THREE.Vector3());
    mesh.getWorldPosition(wp);
    this.flyTo({ target: wp, radius, duration });
    this.followMesh = mesh;
  }

  flyTo({ target, radius, duration = 3, phi, theta, onEnd }) {
    this.followMesh = null;
    this.flight = {
      t: 0,
      duration: Math.max(0.3, duration),
      fromTarget: this.target.clone(),
      toTarget: target.clone(),
      fromRadius: this.radius,
      toRadius: radius,
      fromPhi: this.phi,
      toPhi: phi ?? this.phi,
      fromTheta: this.theta,
      toTheta: theta ?? this.theta,
      onEnd,
    };
    this.targetRadius = radius;
  }

  reset() {
    this.followMesh = null;
    this.flyTo({ target: new THREE.Vector3(0, 0, 0), radius: 64, phi: 1.22, theta: 0.75, duration: 1.4 });
  }

  update(dt) {
    if (this.flight) {
      const f = this.flight;
      f.t += dt;
      const k = Math.min(1, f.t / f.duration);
      const e = EASE(k);
      this.target.lerpVectors(f.fromTarget, f.toTarget, e);
      this.radius = f.fromRadius + (f.toRadius - f.fromRadius) * e;
      this.phi = f.fromPhi + (f.toPhi - f.fromPhi) * e;
      this.theta = f.fromTheta + (f.toTheta - f.fromTheta) * e;
      this.targetRadius = this.radius;
      if (k >= 1) {
        this.flight = null;
        if (f.onEnd) f.onEnd();
      }
    } else {
      if (this.followMesh) {
        const wp = this._wp || (this._wp = new THREE.Vector3());
        this.followMesh.getWorldPosition(wp);
        this.target.lerp(wp, 1 - Math.exp(-dt * 8));
      }
      this.phi += this.velPhi;
      this.theta += this.velTheta;
      this.velPhi *= Math.exp(-dt * 4.5);
      this.velTheta *= Math.exp(-dt * 4.5);
      this.phi = Math.max(0.06, Math.min(Math.PI - 0.06, this.phi));
    }

    this.radius = THREE.MathUtils.damp(this.radius, this.targetRadius, 6, dt);
    this.camera.position.setFromSphericalCoords(this.radius, this.phi, this.theta);
    this.camera.position.add(this.target);
    this.camera.lookAt(this.target);
  }
}
