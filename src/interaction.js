import * as THREE from 'three';

export function setupInteraction({ renderer, camera, controls, interactive, onHover, onFocus }) {
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hoverKey = null;
  let hoverMesh = null;

  function setHighlight(mesh, on) {
    if (!mesh) return;
    if (mesh.userData.bodyKey === 'sun') {
      mesh.scale.setScalar(on ? 1.08 : 1);
      return;
    }
    mesh.material.emissiveIntensity = on ? 1.5 : (mesh.userData.baseEmissiveIntensity ?? 0.35);
  }

  renderer.domElement.addEventListener('pointermove', e => {
    if (controls.pointers.size > 0) return;
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(interactive, false);
    const obj = hits[0] ? hits[0].object : null;
    const key = obj ? obj.userData.bodyKey : null;
    if (key !== hoverKey) {
      setHighlight(hoverMesh, false);
      hoverMesh = obj;
      hoverKey = key;
      setHighlight(obj, true);
      renderer.domElement.style.cursor = key ? 'pointer' : 'grab';
      onHover(key);
    }
  });

  controls.onTap = () => {
    if (hoverKey) onFocus(hoverKey);
  };
}
