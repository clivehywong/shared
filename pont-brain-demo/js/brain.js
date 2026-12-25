// PONT Brain Powers - 3D Brain with Glowing Blobs (Three.js, classic script)
// Self-contained: loads mesh from window.PONT_BRAIN_MESH, no fetch().

var brainRenderer, brainScene, brainCamera, brainControls;
var brainMesh = null;
var roiBlobs = [];
var blobData = null;
var brainVisible = false;
var currentBrainGroup = 'control_td';
var currentBrainTimeMs = -200;

function initBrain() {
  const canvas = document.getElementById('brain-canvas');
  if (!canvas) return;

  // Check WebGL availability before creating renderer
  const testCanvas = document.createElement('canvas');
  const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
  if (!gl) {
    console.warn('[PONT] WebGL not available, showing fallback message');
    const fallback = document.createElement('div');
    fallback.style.cssText = 'display:flex;align-items:center;justify-content:center;height:100%;color:#9aa7c7;font-size:18px;text-align:center;padding:20px;';
    fallback.innerHTML = '<div>3D brain view requires WebGL support.<br>Please use a modern browser with GPU acceleration enabled.</div>';
    canvas.parentNode.replaceChild(fallback, canvas);
    return;
  }

  const w = canvas.clientWidth || 600;
  const h = canvas.clientHeight || 400;
  brainRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  // Do NOT let Three.js pin the canvas to an inline 600x400 style. The findings
  // panel is wider on landscape touch displays; resize to the real panel later.
  brainRenderer.setSize(w, h, false);
  canvas.style.width = '100%';
  brainRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  brainRenderer.setClearColor(0x0b1026, 0.0);

  brainScene = new THREE.Scene();
  brainCamera = new THREE.PerspectiveCamera(45, w / h, 0.1, 1000);
  // Anatomical convention: +Z is superior. Without this, Three.js uses Y-up
  // and makes the anterior direction appear as the top of the brain.
  brainCamera.up.set(0, 0, 1);
  brainCamera.position.set(0, 0, 350);

  // Lights
  const ambient = new THREE.AmbientLight(0x404060, 0.8);
  brainScene.add(ambient);
  const dirLight = new THREE.DirectionalLight(0x80a0ff, 0.6);
  dirLight.position.set(100, 100, 200);
  brainScene.add(dirLight);
  const dirLight2 = new THREE.DirectionalLight(0x4060a0, 0.4);
  dirLight2.position.set(-100, -50, -200);
  brainScene.add(dirLight2);

  // Controls (custom orbit for touch)
  setupBrainControls(canvas);

  // Load mesh data
  loadBrainMesh();

  // Start render loop
  function animate() {
    requestAnimationFrame(animate);
    brainControls.update();
    brainRenderer.render(brainScene, brainCamera);
  }
  animate();

  // Handle resize using the actual canvas/panel dimensions (never a fixed
  // 600x400 fallback, which would shift the brain left of the panel center).
  window.addEventListener('resize', resizeBrainRenderer);
  resizeBrainRenderer();

  console.log('[PONT] Brain renderer initialized');
}

function resizeBrainRenderer() {
  if (!brainRenderer || !brainCamera) return;
  const canvas = document.getElementById('brain-canvas');
  if (!canvas) return;
  const panel = canvas.closest('.brain-panel') || canvas.parentElement;
  const panelRect = panel.getBoundingClientRect();
  const controls = panel.querySelector('.brain-controls');
  const legend = panel.querySelector('.brain-legend');
  const reserved =
    (controls ? controls.getBoundingClientRect().height : 0) +
    (legend ? legend.getBoundingClientRect().height : 0);

  let w = Math.floor(panelRect.width - 2);
  let h = Math.floor(panelRect.height - reserved - 2);
  // During initial hidden layout, use a sensible fallback until findings is shown.
  if (w <= 0 || h <= 0) { w = 600; h = 400; }
  w = Math.max(1, w);
  h = Math.max(1, h);

  canvas.style.width = '100%';
  canvas.style.height = `${h}px`;
  brainRenderer.setSize(w, h, false);
  brainCamera.aspect = w / h;
  brainCamera.updateProjectionMatrix();
}

function setupBrainControls(canvas) {
  let isDragging = false;
  let lastX = 0, lastY = 0;
  // Default to an anatomical side (lateral) view, not a top-down view.
  let theta = Math.PI / 2;
  let phi = 0.0;
  let distance = 280;
  let target = new THREE.Vector3(0, 0, 0);
  let pointers = new Map();
  let pinchDist = 0;

  brainControls = {
    theta, phi, distance,
    update() {
      const x = this.distance * Math.sin(this.theta) * Math.cos(this.phi);
      const y = this.distance * Math.sin(this.phi);
      const z = this.distance * Math.cos(this.theta) * Math.cos(this.phi);
      brainCamera.position.set(x, y, z);
      // Keep anatomical +Z as up except when looking nearly straight down/up
      // the Z axis (where Z-up would be parallel to the viewing direction).
      const zDominant = Math.abs(Math.cos(this.theta) * Math.cos(this.phi)) > 0.95;
      if (zDominant) {
        brainCamera.up.set(0, 1, 0);
      } else {
        brainCamera.up.set(0, 0, 1);
      }
      brainCamera.lookAt(target);
    }
  };
  brainControls.update();

  canvas.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    } else if (pointers.size === 2) {
      const pts = [...pointers.values()];
      pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  });

  canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 1 && isDragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      brainControls.theta -= dx * 0.008;
      brainControls.phi = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, brainControls.phi + dy * 0.008));
      brainControls.update();
      lastX = e.clientX;
      lastY = e.clientY;
    } else if (pointers.size === 2) {
      const pts = [...pointers.values()];
      const nd = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchDist > 0) {
        const scale = pinchDist / nd;
        brainControls.distance = Math.max(120, Math.min(600, brainControls.distance * scale));
        brainControls.update();
      }
      pinchDist = nd;
    }
    e.preventDefault();
  });

  canvas.addEventListener('pointerup', e => {
    pointers.delete(e.pointerId);
    if (pointers.size === 0) isDragging = false;
    e.preventDefault();
  });
  canvas.addEventListener('pointercancel', e => {
    pointers.delete(e.pointerId);
    if (pointers.size === 0) isDragging = false;
  });
}

function createGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.14)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}


function loadBrainMesh() {
  const mesh = window.PONT_BRAIN_MESH;
  if (!mesh) {
    console.warn('[PONT] No brain mesh data available');
    return;
  }

  // Create brain geometry from mesh data (decoded by pont_brain_mesh.js)
  const lhGeo = new THREE.BufferGeometry();
  const rhGeo = new THREE.BufferGeometry();

  if (mesh.lh && mesh.lh.positions && mesh.lh.indices) {
    lhGeo.setAttribute('position', new THREE.BufferAttribute(mesh.lh.positions, 3));
    lhGeo.setIndex(new THREE.BufferAttribute(mesh.lh.indices, 1));
    lhGeo.computeVertexNormals();
  }
  if (mesh.rh && mesh.rh.positions && mesh.rh.indices) {
    rhGeo.setAttribute('position', new THREE.BufferAttribute(mesh.rh.positions, 3));
    rhGeo.setIndex(new THREE.BufferAttribute(mesh.rh.indices, 1));
    rhGeo.computeVertexNormals();
  }

  const material = new THREE.MeshPhongMaterial({
    color: 0x567fc0,
    emissive: 0x101a30,
    transparent: true,
    opacity: 0.26,
    shininess: 90,
    side: THREE.DoubleSide,
    depthWrite: false,
    flatShading: false
  });
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x6da3ff,
    wireframe: true,
    transparent: true,
    opacity: 0.08,
    depthWrite: false
  });

  if (mesh.lh && mesh.lh.positions) {
    brainScene.add(new THREE.Mesh(lhGeo, material));
    brainScene.add(new THREE.Mesh(lhGeo, wireMat));
  }
  if (mesh.rh && mesh.rh.positions) {
    brainScene.add(new THREE.Mesh(rhGeo, material));
    brainScene.add(new THREE.Mesh(rhGeo, wireMat));
  }

  // Inner cortex (slightly more opaque for depth)
  const innerMat = new THREE.MeshPhongMaterial({
    color: 0x1a2a4a,
    transparent: true,
    opacity: 0.18,
    shininess: 60,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  // ROI blobs (small emissive core + soft radial glow sprite)
  blobData = mesh.roiBlobs || [];
  roiBlobs = [];
  const glowTexture = createGlowTexture();
  blobData.forEach(blob => {
    const coreRadius = Math.max(3.0, (blob.radius || 8) * 0.5);
    const geo = new THREE.SphereGeometry(coreRadius, 16, 16);
    const mat = new THREE.MeshBasicMaterial({
      color: blob.color || 0x4dd0e1,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sphere = new THREE.Mesh(geo, mat);
    sphere.position.set(blob.x || 0, blob.y || 0, blob.z || 0);
    sphere.visible = false;
    sphere.userData = { roiName: blob.roiName, plainName: blob.plainName };

    const glowMat = new THREE.SpriteMaterial({
      map: glowTexture,
      color: blob.color || 0x4dd0e1,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const glow = new THREE.Sprite(glowMat);
    glow.position.copy(sphere.position);
    glow.scale.set(coreRadius * 4, coreRadius * 4, 1);
    glow.visible = false;
    sphere.userData.glow = glow;

    brainScene.add(glow);
    brainScene.add(sphere);
    roiBlobs.push(sphere);
  });

  console.log('[PONT] Brain mesh loaded,', roiBlobs.length, 'ROI blobs');
}

function updateBrainVisibility(visible) {
  brainVisible = visible;
  if (!visible) {
    roiBlobs.forEach(b => { b.visible = false; });
  }
}

function updateBrainGroup(groupKey) {
  currentBrainGroup = groupKey;
  updateBrainBlobs(currentBrainTimeMs);
}

function updateBrainTime(ms) {
  currentBrainTimeMs = ms;
  updateBrainBlobs(ms);
}

function updateBrainBlobs(ms) {
  if (!brainVisible) return;

  const data = window.PONT_DATA;
  if (!data || !data[(PONT_CONFIG.dataKeyMap[currentTask] || currentTask)]) {
    // No data: show demo blobs at random positions for visual demo
    roiBlobs.forEach((blob, i) => {
      const blobDataItem = blobData[i];
      if (blobDataItem) {
        const t = (ms + 200) / 1000; // 0 to 1
        const intensity = Math.max(0, Math.sin(t * Math.PI * 2 + i * 0.5) * 0.5 + 0.5);
        blob.material.opacity = 0.2 + intensity * 0.6;
        blob.scale.setScalar(0.5 + intensity * 1.5);
        blob.visible = intensity > 0.15;
        blob.material.color.setHSL(0.55 + i * 0.05, 0.7, 0.5);
      }
    });
    return;
  }

  const taskData = data[(PONT_CONFIG.dataKeyMap[currentTask] || currentTask)];
  const sourceData = taskData.source || {};

  // Get the appropriate data for current group
  let groupKey = currentBrainGroup;
  if (groupKey === 'compare') groupKey = 'compare';

  const profile = 'p_default'; // default profile for public demo
  const groupData = sourceData[profile] && sourceData[profile][groupKey];

  if (!groupData) {
    // No data for this group: hide blobs or show demo
    roiBlobs.forEach(blob => { blob.visible = false; });
    return;
  }

  // Exported source structure is {p_default: {group: {condition: {frames: [...]}}}}
  // Findings page shows the contrast difference by default (ca - cb).
  const frames = (groupData.contrast && groupData.contrast.frames) || groupData.frames || [];
  if (!frames.length) {
    roiBlobs.forEach(blob => { blob.visible = false; });
    return;
  }

  // Find closest time frame
  let closestFrame = null;
  let closestDist = Infinity;
  for (const frame of frames) {
    const dist = Math.abs(frame.t - ms);
    if (dist < closestDist) {
      closestDist = dist;
      closestFrame = frame;
    }
  }

  if (!closestFrame) return;

  // Normalize to the actual maximum absolute dSPM in this group so blobs are
  // visible for both small and large effect sizes while preserving temporal shape.
  let maxAbs = 0.0;
  for (const fr of frames) {
    const vals = fr.roi_dspm || {};
    for (const rn of Object.keys(vals)) {
      maxAbs = Math.max(maxAbs, Math.abs(vals[rn]));
    }
  }
  const norm = Math.max(0.05, maxAbs);

  // Map ROI values to blob intensities
  roiBlobs.forEach((blob, i) => {
    const roiName = blobData[i].roiName;
    const value = closestFrame.roi_dspm && closestFrame.roi_dspm[roiName];
    if (value !== undefined) {
      const intensity = Math.max(0, Math.min(1, Math.abs(value) / norm));
      blob.material.opacity = 0.12 + intensity * 0.78;
      blob.scale.setScalar(0.4 + intensity * 1.2);
      blob.visible = intensity > 0.10;
      const glow = blob.userData.glow;
      if (glow) {
        glow.visible = blob.visible;
        glow.material.opacity = 0.10 + intensity * 0.55;
        glow.scale.setScalar((blobData[i].radius || 8) * (0.6 + intensity * 1.5));
      }
      if (value > 0) {
        blob.material.color.setHSL(0.08, 0.8, 0.55); // warm (positive)
      } else {
        blob.material.color.setHSL(0.55, 0.7, 0.55); // cool (negative)
      }
      if (glow) glow.material.color.copy(blob.material.color);
    } else {
      blob.visible = false;
      if (blob.userData.glow) blob.userData.glow.visible = false;
    }
  });
}

function brainView(view) {
  switch (view) {
    case 'side':
      brainControls.theta = Math.PI / 2;
      brainControls.phi = 0;
      break;
    case 'front':
      // Anterior view (looking from the front, +Y in surface RAS)
      brainControls.theta = 0;
      brainControls.phi = Math.PI / 2;
      break;
    case 'top':
      // Superior view (looking from above, +Z in surface RAS)
      brainControls.theta = 0;
      brainControls.phi = 0;
      break;
    case 'reset':
      // Restore default lateral view
      brainControls.theta = Math.PI / 2;
      brainControls.phi = 0;
      brainControls.distance = 280;
      break;
  }
  brainControls.update();
}
