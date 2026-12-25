// PONT Brain Powers - ERP Chart Renderer (SVG, touch-scrub linked)

var erpData = null;
var erpScrubMs = -200;
var erpTimeRange = [-200, 800];
var ERP_SHORT_LABELS = {
  congruent: 'Same arrows',
  incongruent: 'Opposite arrows',
  stop_success: 'Stopped in time',
  stop_failed: 'Could not stop',
  stop: 'Stop arrow',
  go: 'Go (press)',
  nogo: 'No-Go (hold back)',
  star_found: 'Found star',
  empty_open: 'Empty door'
};
var ERP_CONTRAST_SHORT = {
  flanker: 'Opposite − Same',
  stroop: 'Tricky position − Expected',
  sst: 'Stop − Go',
  gemcpt: 'Hold back − Press',
  swm: 'Star − Empty'
};

function initERP() {
  updateERP();
}

function getErpViewData(taskData, currentGroup, sourceKey) {
  if (!taskData || !taskData.erp || !taskData.erp.p_default) return null;
  const profile = taskData.erp.p_default;
  const groupData = profile[currentGroup];
  if (!groupData) return null;

  if (sourceKey === 'primary') {
    return {
      groupData,
      isRoi: false,
      times: groupData.times || [],
      sourceLabel: `Sensor primary cluster (${taskData.primaryCluster || 'primary'})`,
    };
  }
  if (sourceKey.startsWith('sensor:')) {
    const cname = sourceKey.slice('sensor:'.length);
    const clusterData = groupData.sources && groupData.sources[cname];
    if (!clusterData) return null;
    return {
      groupData: clusterData,
      isRoi: false,
      times: groupData.times || [],
      sourceLabel: `Sensor ${cname} cluster`,
    };
  }
  if (sourceKey.startsWith('roi:')) {
    const rname = sourceKey.slice('roi:'.length);
    const srcGroup = taskData.source && taskData.source.p_default && taskData.source.p_default[currentGroup];
    if (!srcGroup) return null;
    return {
      groupData: srcGroup,
      isRoi: true,
      roiName: rname,
      sourceLabel: `CONN ROI: ${PONT_CONFIG.roiPlainNames[rname] || rname}`,
    };
  }
  return null;
}

function updateERP() {
  if (!currentTask) return;
  const svg = document.getElementById('erp-svg');
  const W = 480, H = 320;
  const margin = { top: 20, right: 20, bottom: 50, left: 60 };
  const plotW = W - margin.left - margin.right;
  const plotH = H - margin.top - margin.bottom;

  // Clear
  svg.innerHTML = '';

  const data = window.PONT_DATA;
  const taskData = data && data[(PONT_CONFIG.dataKeyMap[currentTask] || currentTask)];
  const task = PONT_CONFIG.tasks[currentTask];
  const view = getErpViewData(taskData, currentGroup, currentErpSource);
  if (!view) {
    drawPlaceholderERP(svg, W, H, margin, plotW, plotH, task);
    return;
  }

  // Build condition series for either sensor cluster data or a selected CONN ROI.
  let times = [];
  const condData = {};
  if (view.isRoi) {
    for (const cond of [task.contrastB, task.contrastA, 'contrast']) {
      const frames = view.groupData[cond] && view.groupData[cond].frames;
      if (frames && frames.length) {
        condData[cond] = {
          mean: frames.map(f => f.roi_dspm[view.roiName]),
        };
        if (!times.length) times = frames.map(f => f.t);
      }
    }
  } else {
    times = view.times || view.groupData.times || [];
    for (const cond of [task.contrastB, task.contrastA, 'contrast']) {
      if (view.groupData[cond]) condData[cond] = view.groupData[cond];
    }
  }

  const conds = [task.contrastB, task.contrastA, 'contrast'].filter(
    k => k && condData[k] && condData[k].mean
  );
  if (times.length === 0 || conds.length === 0) {
    drawPlaceholderERP(svg, W, H, margin, plotW, plotH, task);
    return;
  }

  // Compute y range
  let yMin = -5, yMax = 5;
  for (const cond of conds) {
    const d = condData[cond];
    if (d && d.mean) {
      const mn = Math.min(...d.mean);
      const mx = Math.max(...d.mean);
      if (isFinite(mn)) yMin = Math.min(yMin, mn);
      if (isFinite(mx)) yMax = Math.max(yMax, mx);
      if (d.lo) yMin = Math.min(yMin, Math.min(...d.lo));
      if (d.hi) yMax = Math.max(yMax, Math.max(...d.hi));
    }
  }
  const yPad = (yMax - yMin) * 0.1;
  yMin -= yPad; yMax += yPad;

  function t2x(t) { return margin.left + (t - erpTimeRange[0]) / (erpTimeRange[1] - erpTimeRange[0]) * plotW; }
  function y2y(v) { return margin.top + plotH - (v - yMin) / (yMax - yMin) * plotH; }

  // Show which source the ERP curves are displaying.
  svg.appendChild(makeText(margin.left, margin.top + 12, view.sourceLabel, 11, '#9aa7c7'));

  // Grid lines
  for (let t = -200; t <= 800; t += 200) {
    const x = t2x(t);
    svg.appendChild(makeLine(x, margin.top, x, margin.top + plotH, '#2a3a6a', 1));
    const label = makeText(x, H - 25, t + ' ms', 11, '#9aa7c7');
    label.setAttribute('text-anchor', 'middle');
    svg.appendChild(label);
  }
  for (let v = yMin; v <= yMax; v += (yMax - yMin) / 5) {
    const y = y2y(v);
    svg.appendChild(makeLine(margin.left, y, margin.left + plotW, y, '#2a3a6a', 1));
    const label = makeText(margin.left - 10, y + 4, v.toFixed(1), 11, '#9aa7c7');
    label.setAttribute('text-anchor', 'end');
    svg.appendChild(label);
  }

  // Zero lines
  svg.appendChild(makeLine(margin.left, y2y(0), margin.left + plotW, y2y(0), '#5a6a9a', 1));
  svg.appendChild(makeLine(t2x(0), margin.top, t2x(0), margin.top + plotH, '#5a6a9a', 1));

  // Y axis label
  const yLabel = makeText(15, margin.top + plotH / 2, 'µV', 13, '#9aa7c7');
  yLabel.setAttribute('text-anchor', 'middle');
  yLabel.setAttribute('transform', `rotate(-90 15 ${margin.top + plotH / 2})`);
  svg.appendChild(yLabel);

  // X axis label
  const xLabel = makeText(margin.left + plotW / 2, H - 8, 'Time after picture appears (ms)', 12, '#9aa7c7');
  xLabel.setAttribute('text-anchor', 'middle');
  svg.appendChild(xLabel);

  // Draw condition curves
  const colors = ['#4dd0e1', '#ffb74d', '#80cbc4', '#b39ddb', '#ff8a65'];
  conds.forEach((cond, ci) => {
    const d = condData[cond];
    if (!d || !d.mean) return;
    const color = colors[ci % colors.length];
    const plainName = cond === 'contrast'
      ? (ERP_CONTRAST_SHORT[currentTask] || 'Contrast')
      : (ERP_SHORT_LABELS[cond] || task.plainConditions[cond] || cond);

    // CI band
    if (d.lo && d.hi) {
      const path = makeCIPath(times, d.lo, d.hi, t2x, y2y);
      const ciEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      ciEl.setAttribute('d', path);
      ciEl.setAttribute('fill', color);
      ciEl.setAttribute('fill-opacity', '0.12');
      svg.appendChild(ciEl);
    }

    // Mean curve
    const path = makeCurvePath(times, d.mean, t2x, y2y);
    const curve = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    curve.setAttribute('d', path);
    curve.setAttribute('fill', 'none');
    curve.setAttribute('stroke', color);
    curve.setAttribute('stroke-width', '2.5');
    curve.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(curve);

    // Legend
    const ly = margin.top + 15 + ci * 22;
    svg.appendChild(makeLine(W - 155, ly, W - 125, ly, color, 2.5));
    svg.appendChild(makeText(W - 120, ly + 4, plainName, 12, color));
  });

  // Scrub cursor
  const cursorX = t2x(erpScrubMs);
  svg.appendChild(makeLine(cursorX, margin.top, cursorX, margin.top + plotH, '#ff8a65', 2));
  const cursorLabel = makeText(cursorX, margin.top - 5, erpScrubMs + ' ms', 11, '#ff8a65');
  cursorLabel.setAttribute('text-anchor', 'middle');
  svg.appendChild(cursorLabel);

  // Touch scrubbing
  svg.onpointerdown = (e) => {
    const rect = svg.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const svgX = x / rect.width * W;
    const ms = erpTimeRange[0] + (svgX - margin.left) / plotW * (erpTimeRange[1] - erpTimeRange[0]);
    setScrubTime(ms);
    e.preventDefault();
  };
  svg.onpointermove = (e) => {
    if (e.buttons > 0) {
      const rect = svg.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const svgX = x / rect.width * W;
      const ms = erpTimeRange[0] + (svgX - margin.left) / plotW * (erpTimeRange[1] - erpTimeRange[0]);
      setScrubTime(ms);
    }
  };
}

function updateERPScrub(ms) {
  erpScrubMs = ms;
  updateERP();
}

function makeCurvePath(times, values, t2x, y2y) {
  let d = '';
  for (let i = 0; i < times.length; i++) {
    const x = t2x(times[i]);
    const y = y2y(values[i]);
    d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
  }
  return d;
}

function makeCIPath(times, lo, hi, t2x, y2y) {
  let d = '';
  for (let i = 0; i < times.length; i++) {
    const x = t2x(times[i]);
    const y = y2y(hi[i]);
    d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
  }
  for (let i = times.length - 1; i >= 0; i--) {
    const x = t2x(times[i]);
    const y = y2y(lo[i]);
    d += 'L' + x.toFixed(1) + ',' + y.toFixed(1);
  }
  d += 'Z';
  return d;
}

function makeLine(x1, y1, x2, y2, color, width) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  el.setAttribute('x1', x1); el.setAttribute('y1', y1);
  el.setAttribute('x2', x2); el.setAttribute('y2', y2);
  el.setAttribute('stroke', color);
  el.setAttribute('stroke-width', width);
  return el;
}

function makeText(x, y, text, size, color) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  el.setAttribute('x', x); el.setAttribute('y', y);
  el.setAttribute('fill', color);
  el.setAttribute('font-size', size);
  el.setAttribute('font-family', 'Segoe UI, sans-serif');
  el.textContent = text;
  return el;
}

function drawPlaceholderERP(svg, W, H, margin, plotW, plotH, task) {
  // Simple placeholder curve
  const times = [];
  for (let t = -200; t <= 800; t += 20) times.push(t);
  const vals = times.map(t => {
    const s = (t + 200) / 1000;
    return Math.sin(s * Math.PI * 2) * 2 + Math.sin(s * Math.PI * 6) * 0.5;
  });

  function t2x(t) { return margin.left + (t - erpTimeRange[0]) / (erpTimeRange[1] - erpTimeRange[0]) * plotW; }
  function y2y(v) { return margin.top + plotH / 2 - v / 6 * plotH / 2; }

  svg.appendChild(makeLine(margin.left, y2y(0), margin.left + plotW, y2y(0), '#5a6a9a', 1));
  svg.appendChild(makeLine(t2x(0), margin.top, t2x(0), margin.top + plotH, '#5a6a9a', 1));

  const path = makeCurvePath(times, vals, t2x, y2y);
  const curve = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  curve.setAttribute('d', path);
  curve.setAttribute('fill', 'none');
  curve.setAttribute('stroke', '#4dd0e1');
  curve.setAttribute('stroke-width', '2');
  svg.appendChild(curve);

  const label = makeText(margin.left + plotW / 2, margin.top + 30, 'Demo brain response (example data)', 14, '#9aa7c7');
  label.setAttribute('text-anchor', 'middle');
  svg.appendChild(label);

  // Time labels
  for (let t = -200; t <= 800; t += 200) {
    const x = t2x(t);
    svg.appendChild(makeText(x, H - 25, t + ' ms', 11, '#9aa7c7')).setAttribute('text-anchor', 'middle');
  }
}
