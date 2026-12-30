const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { queueNotices, selectNotice, noticePresentation, viewedThread, petStateFor } = require('../src/notification-state');
const { t3Notices } = require('../src/t3-status');

const completedAt = '2026-12-30T03:00:00.000Z';
const question = { id: 'request', kind: 'user_input', createdAt: completedAt };
const finishedThread = {
  id: 'thread', projectId: 'project', title: 'Thread', status: 'completed', activeRunId: null,
  latestRunId: 'run', latestRunCompletedAt: completedAt, pendingRuntimeRequest: null
};
const snapshot = (...threads) => ({ schemaVersion: 2, threads, projects: [{ id: 'project', title: 'Project' }] });
const otherApp = { process: 'notepad', minimized: false };
const t3Window = { process: 'T3 Code (Beta)', minimized: false, title: 'Project / Thread' };

test('T3 classifies questions, permission prompts, failures, and successful runs', () => {
  const getState = (overrides) => t3Notices(snapshot({ ...finishedThread, ...overrides }))[0]?.state;
  assert.equal(getState({ status: 'running', activeRunId: 'run' }), undefined);
  assert.equal(getState({ status: 'waiting', activeRunId: 'run' }), undefined);
  assert.equal(getState({ status: 'cancelled' }), undefined);
  assert.equal(getState({ status: 'waiting', activeRunId: 'run', pendingRuntimeRequest: question }), 'needs-input');
  for (const kind of ['command', 'permission', 'file-read', 'file-change', 'mcp-elicitation']) {
    assert.equal(getState({ status: 'running', pendingRuntimeRequest: { ...question, kind } }), 'needs-input');
  }
  assert.equal(getState({ status: 'failed' }), 'blocked');
  assert.equal(getState({ status: 'failed', activeRunId: 'another-run' }), undefined);
  assert.equal(getState({}), 'ready');
  assert.equal(getState({ latestRunQuiet: true }), undefined);
  assert.equal(getState({ latestRunBackgroundWake: true }), undefined);
  assert.equal(getState({ lastVisitedAt: completedAt }), undefined);
  assert.equal(getState({ status: 'failed', lastVisitedAt: completedAt }), undefined);
  assert.equal(getState({ pendingRuntimeRequest: question, lastVisitedAt: completedAt }), 'needs-input');
  assert.throws(() => t3Notices({ ...snapshot(finishedThread), schemaVersion: 3 }), /Unsupported/);
  assert.throws(() => t3Notices(snapshot({ ...finishedThread, status: 'unknown' })), /Unsupported/);
});

test('legacy queue uses the three states and keeps notices past old duration fields', () => {
  const queue = ['working', 'testing', 'waiting', 'done', 'error', 'approval'].map((kind, index) => ({
    id: `${index}`, kind, text: kind, createdAt: index, startedAt: index, durationMs: 1
  }));
  const items = queueNotices(queue);
  assert.deepEqual(items.map((item) => item.state), ['ready', 'blocked', 'needs-input']);
  const acknowledged = new Set();
  for (const state of ['needs-input', 'blocked', 'ready']) {
    const notice = selectNotice(items, acknowledged);
    assert.equal(notice.state, state);
    acknowledged.add(notice.id);
  }
  assert.equal(selectNotice(items, acknowledged), null);
});

test('foreground suppresses both channels without consuming the notification', () => {
  const [ready] = t3Notices(snapshot(finishedThread));
  const notified = new Set();
  for (const window of [t3Window, { process: 'Codex', minimized: false }, { process: 'ChatGPT', minimized: false }, null]) {
    assert.deepEqual(noticePresentation(ready, window, notified), { show: false, toast: false });
  }
  assert.deepEqual(noticePresentation(ready, { ...t3Window, minimized: true }, notified), { show: true, toast: true });
  assert.deepEqual(noticePresentation(ready, otherApp, notified), { show: true, toast: true });
  notified.add(ready.id);
  assert.deepEqual(noticePresentation(ready, otherApp, notified), { show: true, toast: false });
  assert.deepEqual(noticePresentation(t3Notices(snapshot({ ...finishedThread, latestRunId: 'run-2' }))[0], otherApp, notified),
    { show: true, toast: true });
});

test('viewing a different or ambiguous T3 thread leaves notices unread', () => {
  const [ready] = t3Notices(snapshot(finishedThread));
  assert.equal(viewedThread(ready, t3Window), true);
  assert.equal(viewedThread(ready, { ...t3Window, title: 'Project / Other' }), false);
  assert.equal(viewedThread(ready, { ...t3Window, minimized: true }), false);
  const [ambiguous] = t3Notices(snapshot(finishedThread, { ...finishedThread, id: 'duplicate' }));
  assert.equal(viewedThread(ambiguous, t3Window), false);
  const [waiting] = t3Notices(snapshot({ ...finishedThread, pendingRuntimeRequest: question }));
  assert.equal(viewedThread(waiting, t3Window), false);
});

test('renderer plays the correct sprite and returns to the status after grab', () => {
  const handlers = {};
  const elements = Object.fromEntries(['pet', 'pet-wrap', 'mouth', 'bubble'].map((id) => [id, {
    style: {}, dataset: {}, addEventListener(name, listener) { handlers[name] = listener; }
  }]));
  let ack;
  let frame;
  let time = 0;
  const context = {
    document: { getElementById: (id) => elements[id] },
    window: {
      desktopPet: {
        onPetState(listener) { handlers.state = listener; },
        onStatusText(listener) { handlers.bubble = listener; },
        acknowledgeNotice(id) { ack = id; }
      },
      addEventListener(name, listener) { handlers[name] = listener; }
    },
    performance: { now: () => time },
    requestAnimationFrame(callback) { frame = callback; }
  };
  const renderer = fs.readFileSync(path.join(__dirname, '../src/renderer.js'), 'utf8');
  const sprites = vm.runInNewContext(`${renderer}\nPetFrames;`, context);
  const currentAssets = new Set([
    'pet-idle-1.png', 'pet-idle-2.png', 'pet-grab-1.png', 'pet-blink-1.png', 'pet-blink-2.png',
    'pet-ear-1.png', 'pet-ear-fold.png', 'pet-tail-1.png', 'pet-tail-2.png'
  ]);
  assert.deepEqual(Object.keys(sprites).sort(), ['blink', 'blocked', 'ear', 'grab', 'idle', 'needs-input', 'ready', 'tail']);
  for (const frames of Object.values(sprites)) {
    for (const sprite of frames) {
      assert.ok(currentAssets.has(path.posix.basename(sprite)), sprite);
      assert.ok(fs.existsSync(path.resolve(__dirname, '../src', sprite)), sprite);
    }
  }
  handlers.bubble({ id: 'notice', text: 'Check this thread' });
  for (const [state, sprite] of [['needs-input', 'pet-ear-1'], ['ready', 'pet-tail-1'], ['blocked', 'pet-ear-fold']]) {
    const notice = { state };
    handlers.state(petStateFor(notice, false));
    frame(time += 200);
    assert.equal(elements.pet.dataset.state, state);
    assert.ok(elements.pet.src.endsWith(`${sprite}.png`));
    handlers.state(petStateFor(notice, true));
    frame(time += 10);
    assert.ok(elements.pet.src.endsWith('pet-grab-1.png'));
    handlers.state(petStateFor(notice, false));
    frame(time += 10);
    assert.equal(elements.pet.dataset.state, state);
  }
  handlers.state('needs-input');
  frame(time += 130);
  assert.ok(elements.pet.src.endsWith('/pet-ear-1.png'));
  for (const sprite of ['pet-idle-1', 'pet-ear-1', 'pet-idle-1', 'pet-idle-1', 'pet-idle-1']) {
    frame(time += 130);
    assert.ok(elements.pet.src.endsWith(`/${sprite}.png`));
  }
  assert.equal(elements.pet.dataset.state, 'needs-input');
  handlers.click();
  assert.equal(ack, 'notice');
});

test('animation demo holds, labels and loops each state before quitting', () => {
  const elements = Object.fromEntries(['pet', 'pet-wrap', 'mouth', 'bubble'].map((id) => [id, {
    style: {}, dataset: {}, addEventListener() {}
  }]));
  let time = 0;
  let nextStep;
  let draw;
  let quit = false;
  const context = {
    window: {
      location: { search: '?animationDemo=1' },
      desktopPet: { onStatusText() {}, onPetState() {}, quit() { quit = true; } },
      addEventListener() {}
    },
    document: { getElementById: (id) => elements[id] },
    performance: { now: () => time },
    requestAnimationFrame(callback) { draw = callback; },
    setTimeout(callback, delay) {
      assert.equal(delay, 4000);
      nextStep = callback;
    }
  };
  const renderer = fs.readFileSync(path.join(__dirname, '../src/renderer.js'), 'utf8');
  vm.runInNewContext(renderer, context);
  const expected = ['Idle', 'Blink', 'Ear', 'Tail', 'Needs input', 'Ready', 'Blocked', 'Grab'];
  for (const [index, label] of expected.entries()) {
    assert.equal(elements.bubble.textContent, `Mio Demo ${index + 1}/8 | ${label}`);
    for (let frame = 0; frame < 19; frame++) {
      time += 200;
      draw(time);
      assert.equal(elements.pet.dataset.state, label.toLowerCase().replace(' ', '-'));
    }
    assert.equal(quit, false);
    time += 200;
    nextStep();
  }
  assert.equal(time, 32000);
  assert.equal(quit, true);
});
