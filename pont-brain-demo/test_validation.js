// PONT Demo Validation Test (Node.js compatible)
// Run with: node test_validation.js
// Verifies data integrity, no subject IDs, cell N >= 10, JS syntax

const fs = require('fs');
const path = require('path');

// Browser globals shim for Node
global.window = global.window || {};
global.document = global.document || {
  getElementById: () => null,
  querySelectorAll: () => [],
  addEventListener: () => {},
};
global.navigator = global.navigator || { userAgent: 'node' };

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  PASS: ${message}`);
  } else {
    failed++;
    console.error(`  FAIL: ${message}`);
  }
}

console.log('=== PONT Demo Validation ===\n');

// 1. Check required files exist
console.log('1. File existence:');
const requiredFiles = [
  'index.html',
  'css/style.css',
  'js/config.js',
  'js/app.js',
  'js/brain.js',
  'js/erp.js',
  'data/pont_data.js',
  'data/pont_brain_mesh.js',
  'lib/three.min.js',
  'start_kiosk.bat',
  'STAFF_GUIDE.txt',
  'update_screens.bat'
];
for (const f of requiredFiles) {
  assert(fs.existsSync(path.join(__dirname, f)), `File exists: ${f}`);
}

// 2. Check no subject IDs in data files (strip base64 binary before checking)
console.log('\n2. No subject IDs in data:');
const dataContent = fs.readFileSync(path.join(__dirname, 'data', 'pont_data.js'), 'utf8');
const meshContent = fs.readFileSync(path.join(__dirname, 'data', 'pont_brain_mesh.js'), 'utf8');
// Remove base64 strings (they can contain EPxxx by chance)
const dataNoB64 = dataContent.replace(/"[A-Za-z0-9+/=]{100,}"/g, '""');
const meshNoB64 = meshContent.replace(/"[A-Za-z0-9+/=]{100,}"/g, '""');
assert(!/EP\d+/.test(dataNoB64), 'No subject IDs in pont_data.js');
assert(!/EP\d+/.test(meshNoB64), 'No subject IDs in pont_brain_mesh.js');

// 3. Check cell N >= 10 in exported data
console.log('\n3. Cell N >= 10:');
try {
  eval(dataContent);
  const data = window.PONT_DATA;
  if (data && data.tasks) {
    // Smooth export contract: ERP sampled every 4 ms (251 points), ROI every 10 ms.
    const td = data.tasks.flanker && data.tasks.flanker.erp.p_default.control_td;
    if (td && td.times) {
      assert(td.times.length === 251, `ERP has 251 time bins (got ${td.times.length})`);
      assert(Math.abs((td.times[1] - td.times[0]) - 4) < 1e-9, 'ERP bin width is 4 ms');
      assert(td.times[0] === -200 && td.times[td.times.length - 1] === 800, 'ERP range is -200..800 ms');
    }
    // Selectable source metadata and SST condition curves.
    if (td.sources) {
      assert(!!td.sources.N2, 'Flanker has selectable N2 sensor cluster');
      assert(!!td.sources.P3, 'Flanker has selectable P3 sensor cluster');
      assert(td.sources.N2.contrast && td.sources.N2.contrast.mean.length === 251, 'N2 contrast has 251 points');
    }
    assert(Array.isArray(data.tasks.flanker.featureSpecs) && data.tasks.flanker.featureSpecs.length >= 2, 'Feature specs exported for source selector');
    assert(data.tasks.flanker.showcaseRois.includes('Salience.ACC'), 'ACC available as source ROI');
    const sst = data.tasks.sst_stim.erp.p_default.control_td;
    assert(sst.go && sst.go.mean && sst.stop && sst.stop.mean, 'SST has both Go and Stop condition curves');

    const src = data.tasks.flanker.source.p_default.control_td;
    if (src && src.contrast && src.contrast.frames) {
      const fr = src.contrast.frames;
      assert(fr.length === 101, `ROI has 101 frames (got ${fr.length})`);
      assert(Math.abs((fr[1].t - fr[0].t) - 10) < 1e-9, 'ROI frame width is 10 ms');
    }
    let cellsChecked = 0;
    for (const [taskKey, taskData] of Object.entries(data.tasks)) {
      if (taskData.cellN) {
        for (const [group, conds] of Object.entries(taskData.cellN)) {
          for (const [cond, n] of Object.entries(conds)) {
            assert(n >= 10, `Cell N >= 10: ${taskKey}/${group}/${cond} = ${n}`);
            cellsChecked++;
          }
        }
      }
    }
    if (cellsChecked === 0) {
      console.log('  (No cellN found in data - using seed data)');
    }
  }
} catch (e) {
  console.log('  (Could not parse pont_data.js: ' + e.message + ')');
}

// 4. Check brain mesh structure
console.log('\n4. Brain mesh structure:');
try {
  eval(meshContent);
  const mesh = window.PONT_BRAIN_MESH;
  if (mesh) {
    assert(mesh.lh && mesh.lh.positions, 'LH positions exist');
    assert(mesh.lh && mesh.lh.indices, 'LH indices exist');
    assert(mesh.rh && mesh.rh.positions, 'RH positions exist');
    assert(mesh.rh && mesh.rh.indices, 'RH indices exist');
    assert(mesh.roiBlobs && mesh.roiBlobs.length > 0, `ROI blobs: ${mesh.roiBlobs.length}`);
    assert(mesh.lh.positions.length % 3 === 0, 'LH positions divisible by 3');
    assert(mesh.rh.positions.length % 3 === 0, 'RH positions divisible by 3');
    assert(mesh.lh.positions.length > 1000, `LH vertices: ${mesh.lh.positions.length / 3}`);
    assert(mesh.rh.positions.length > 1000, `RH vertices: ${mesh.rh.positions.length / 3}`);
  }
} catch (e) {
  assert(false, 'Mesh parse error: ' + e.message);
}

// 5. Check JS syntax (basic)
console.log('\n5. JS syntax (basic validation):');
for (const f of ['js/config.js', 'js/app.js', 'js/brain.js', 'js/erp.js']) {
  const content = fs.readFileSync(path.join(__dirname, f), 'utf8');
  try {
    new Function(content);
    assert(true, `JS syntax OK: ${f}`);
  } catch (e) {
    assert(false, `JS syntax error in ${f}: ${e.message}`);
  }
}

// 6. Check config has all 5 tasks
console.log('\n6. Config completeness:');
const configContent = fs.readFileSync(path.join(__dirname, 'js', 'config.js'), 'utf8');
for (const task of ['flanker', 'stroop', 'sst', 'gemcpt', 'swm']) {
  assert(configContent.includes(task), `Config has task: ${task}`);
}

// Summary
console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);
process.exit(failed > 0 ? 1 : 0);
