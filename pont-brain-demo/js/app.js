// PONT Brain Powers - Main App Logic (navigation, state, touch handling)

// ===== State =====
var currentScreen = 'landing';
var currentTask = null;
var currentGroup = 'control_td';
var currentErpSource = 'primary';
var currentScrubMs = -200;
var isPlaying = false;
var playInterval = null;
var capImages = [];
var capIndex = 0;
var autoHomeTimer = null;
var autoHomeWarningShown = false;
var staffTapCount = 0;
var staffTapTimer = null;

// ===== Initialization =====
function init() {
  buildAbilityGrid();
  buildTimeline();
  buildPhaseChips();
  buildErpSourceOptions();
  initBrain();
  initERP();
  resetAutoHome();
  bindGlobalTouch();

  // Optional direct links for staff/kiosk testing:
  // index.html?task=flanker&screen=findings&group=control_td
  const params = new URLSearchParams(window.location.search);
  const taskParam = params.get('task');
  const screenParam = params.get('screen');
  const groupParam = params.get('group');
  if (taskParam && PONT_CONFIG.tasks[taskParam]) {
    goTask(taskParam);
    if (groupParam && PONT_CONFIG.groups[groupParam]) {
      setGroup(groupParam);
    }
    if (screenParam === 'findings') {
      goFindings();
    }
  }
  console.log('[PONT] App initialized');
}

// ===== Screen navigation =====
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + name).classList.add('active');
  currentScreen = name;
  document.getElementById('btn-home').style.display = name === 'landing' ? 'none' : 'block';
  if (name === 'findings') {
    if (typeof resizeBrainRenderer === 'function') resizeBrainRenderer();
    updateBrainVisibility(true);
    updateERP();
    updateTakeaway();
  } else {
    updateBrainVisibility(false);
  }
  resetAutoHome();
}

function goHome() {
  stopPlay();
  showScreen('landing');
}

function goTask(taskKey) {
  currentTask = taskKey;
  currentErpSource = 'primary';
  buildErpSourceOptions();
  const task = PONT_CONFIG.tasks[taskKey];
  if (!task) return;
  document.getElementById('task-ability-title').textContent = task.abilityTitle;
  document.getElementById('task-game-name').textContent = task.gameName;
  const stepsEl = document.getElementById('task-steps');
  stepsEl.innerHTML = '';
  task.steps.forEach(step => {
    const li = document.createElement('li');
    li.textContent = step;
    stepsEl.appendChild(li);
  });
  loadCapImages(taskKey);
  showScreen('task');
}

function goFindings() {
  if (!currentTask) return;
  showScreen('findings');
  updateFindingsTitle();
  updateERP();
  updateTakeaway();
}

// ===== Ability grid =====
function buildAbilityGrid() {
  const grid = document.getElementById('ability-grid');
  grid.innerHTML = '';
  Object.values(PONT_CONFIG.tasks).forEach(task => {
    const card = document.createElement('div');
    card.className = 'ability-card';
    card.onclick = () => goTask(task.key);
    card.innerHTML = `
      <span class="icon" style="color:${task.accentColor}">${task.icon}</span>
      <div class="ability-name">${task.abilityTitle}</div>
      <div class="game-name">${task.gameName}</div>
    `;
    grid.appendChild(card);
  });
}

// ===== Timeline =====
function buildTimeline() {
  const track = document.getElementById('timeline-track');
  track.innerHTML = '';
  const phases = [
    {label: 'Picture appears', ms: '0 ms', color: '#4dd0e1'},
    {label: 'Seeing it', ms: '~100 ms', color: '#4dd0e1'},
    {label: 'Brain checks / inhibits', ms: '200–350 ms', color: '#ffb74d'},
    {label: 'Deciding & responding', ms: '400–600 ms', color: '#80cbc4'},
    {label: '800 ms', ms: '', color: '#b39ddb'}
  ];
  phases.forEach(p => {
    const step = document.createElement('div');
    step.className = 'tl-step';
    step.innerHTML = `
      <div class="dot" style="background:${p.color}"></div>
      <div class="label">${p.label}</div>
      <div class="ms">${p.ms}</div>
    `;
    track.appendChild(step);
  });
}

// ===== Phase chips =====
function buildPhaseChips() {
  const container = document.getElementById('phase-chips');
  container.innerHTML = '';
  PONT_CONFIG.phasePresets.forEach((preset, i) => {
    const chip = document.createElement('button');
    chip.className = 'phase-chip';
    chip.textContent = preset.label;
    chip.onclick = () => jumpToPhase(preset);
    container.appendChild(chip);
  });
}

function jumpToPhase(preset) {
  stopPlay();
  const midMs = (preset.startMs + preset.endMs) / 2;
  setScrubTime(midMs);
  // Highlight the phase chip
  document.querySelectorAll('.phase-chip').forEach((c, i) => {
    c.classList.toggle('active', c.textContent === preset.label);
  });
}

// ===== ERP source selector =====
function buildErpSourceOptions() {
  const sel = document.getElementById('erp-source-select');
  if (!sel) return;
  const taskKey = currentTask || 'flanker';
  const data = window.PONT_DATA || {};
  const td = data[(PONT_CONFIG.dataKeyMap[taskKey] || taskKey)] || {};
  const primary = td.primaryCluster || 'primary';
  const specs = td.featureSpecs || [];
  const rois = (td.showcaseRois && td.showcaseRois.length ? td.showcaseRois : (td.roiNames || []).slice(0, 4));

  sel.innerHTML = '';
  const addOpt = (value, label) => {
    const o = document.createElement('option');
    o.value = value;
    o.textContent = label;
    sel.appendChild(o);
  };
  addOpt('primary', `Primary sensor cluster (${primary})`);
  specs.forEach(spec => {
    const chs = (spec.channels || []).join(', ');
    addOpt(`sensor:${spec.name}`, `Sensor ${spec.name} (${chs})`);
  });
  rois.forEach(rn => {
    addOpt(`roi:${rn}`, `Source ROI: ${PONT_CONFIG.roiPlainNames[rn] || rn}`);
  });
  sel.value = currentErpSource;
}

function setErpSource(value) {
  currentErpSource = value || 'primary';
  updateERP();
}

// ===== Group toggle =====
function setGroup(groupKey) {
  currentGroup = groupKey;
  document.querySelectorAll('.group-toggle button').forEach(b => {
    b.classList.toggle('active', b.dataset.group === groupKey);
  });
  updateERP();
  updateBrainGroup(groupKey);
  updateTakeaway();
}

function updateFindingsTitle() {
  if (!currentTask) return;
  const task = PONT_CONFIG.tasks[currentTask];
  document.getElementById('findings-title').textContent = task.abilityTitle + ' — Brain Response';
}

// ===== Takeaway =====
function updateTakeaway() {
  if (!currentTask) return;
  const task = PONT_CONFIG.tasks[currentTask];
  let text = '';
  if (currentGroup === 'control_td') {
    text = task.takeawayTD || PONT_CONFIG.defaultTakeaway;
  } else if (currentGroup === 'clinical') {
    text = task.takeawayClinical || PONT_CONFIG.defaultTakeaway;
  } else {
    text = 'Exploratory group averages — not statistically confirmed. Both groups show strong brain responses on this game, but at our sample size no difference between the clinical and typically developing groups survived statistical correction. We are still studying it.';
  }
  document.getElementById('takeaway-text').textContent = text;
}

// ===== Screen caps =====
function loadCapImages(taskKey) {
  const task = PONT_CONFIG.tasks[taskKey];
  capImages = task.screens || [];
  capIndex = 0;
  const placeholder = document.getElementById('cap-placeholder');
  const img = document.getElementById('cap-image');
  const nav = document.getElementById('cap-nav');
  const dots = document.getElementById('cap-dots');

  // Check if there are actual image files
  const data = window.PONT_DATA || {};
  const taskData = data && data[(PONT_CONFIG.dataKeyMap[taskKey] || taskKey)];
  if (taskData && taskData.screenImages && taskData.screenImages.length > 0) {
    capImages = taskData.screenImages;
    placeholder.style.display = 'none';
    img.style.display = 'block';
    nav.style.display = 'flex';
    showCapImage();
    dots.innerHTML = capImages.map((_, i) => `<div class="cap-dot ${i === capIndex ? 'active' : ''}"></div>`).join('');
  } else {
    placeholder.style.display = 'flex';
    img.style.display = 'none';
    nav.style.display = 'none';
  }
}

function showCapImage() {
  const img = document.getElementById('cap-image');
  if (capImages.length > 0) {
    img.src = capImages[capIndex];
    img.onerror = () => {
      document.getElementById('cap-placeholder').style.display = 'flex';
      img.style.display = 'none';
    };
  }
  const dots = document.getElementById('cap-dots');
  dots.innerHTML = capImages.map((_, i) => `<div class="cap-dot ${i === capIndex ? 'active' : ''}"></div>`).join('');
}

function nextCap() {
  if (capImages.length === 0) return;
  capIndex = (capIndex + 1) % capImages.length;
  showCapImage();
}

function prevCap() {
  if (capImages.length === 0) return;
  capIndex = (capIndex - 1 + capImages.length) % capImages.length;
  showCapImage();
}

// ===== Modals =====
function showEEGModal() { document.getElementById('modal-eeg').classList.add('open'); }
function showGroupsModal() { document.getElementById('modal-groups').classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// ===== Play / Scrub =====
function togglePlay() {
  if (isPlaying) { stopPlay(); } else { startPlay(); }
}

function startPlay() {
  isPlaying = true;
  document.getElementById('btn-play').textContent = '⏸ Pause';
  if (currentScrubMs < -200 || currentScrubMs >= 800) {
    currentScrubMs = -200;
  }
  playInterval = setInterval(() => {
    currentScrubMs += 20;
    if (currentScrubMs > 800) {
      stopPlay();
      setScrubTime(800);
      return;
    }
    setScrubTime(currentScrubMs);
  }, 80);
}

function stopPlay() {
  isPlaying = false;
  document.getElementById('btn-play').textContent = '▶ Play';
  if (playInterval) { clearInterval(playInterval); playInterval = null; }
}

function setScrubTime(ms) {
  currentScrubMs = Math.max(-200, Math.min(800, ms));
  updateERPScrub(currentScrubMs);
  updateBrainTime(currentScrubMs);
}

// ===== Auto-home timer =====
function resetAutoHome() {
  if (autoHomeTimer) clearTimeout(autoHomeTimer);
  autoHomeWarningShown = false;
  document.getElementById('auto-home-toast').style.display = 'none';
  autoHomeTimer = setTimeout(() => {
    if (!autoHomeWarningShown) {
      autoHomeWarningShown = true;
      document.getElementById('auto-home-toast').style.display = 'block';
      autoHomeTimer = setTimeout(() => {
        goHome();
        document.getElementById('auto-home-toast').style.display = 'none';
      }, (PONT_CONFIG.autoHomeSeconds - PONT_CONFIG.autoHomeWarningSeconds) * 1000);
    }
  }, PONT_CONFIG.autoHomeWarningSeconds * 1000);
}

function bindGlobalTouch() {
  document.addEventListener('pointerdown', () => {
    resetAutoHome();
  }, { passive: true });
  document.addEventListener('pointermove', () => {
    if (autoHomeWarningShown) {
      document.getElementById('auto-home-toast').style.display = 'none';
      autoHomeWarningShown = false;
    }
  }, { passive: true });
}

// ===== Staff exit =====
document.getElementById('staff-exit').addEventListener('click', () => {
  staffTapCount++;
  if (staffTapCount >= 3) {
    staffTapCount = 0;
    if (staffTapTimer) clearTimeout(staffTapTimer);
    if (confirm('Staff: Exit kiosk mode?')) {
      if (document.fullscreenElement) document.exitFullscreen();
      window.close();
    }
  } else {
    if (staffTapTimer) clearTimeout(staffTapTimer);
    staffTapTimer = setTimeout(() => { staffTapCount = 0; }, 1500);
  }
});

// ===== Prevent context menu on kiosk =====
document.addEventListener('contextmenu', e => {
  if (e.target.closest('#app')) e.preventDefault();
});

// ===== Start app =====
document.addEventListener('DOMContentLoaded', init);
