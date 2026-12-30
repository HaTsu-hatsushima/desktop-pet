const priority = { 'needs-input': 0, blocked: 1, ready: 2 };
const queueStates = new Map([['approval', 'needs-input'], ['error', 'blocked'], ['done', 'ready']]);

function queueNotices(queue) {
  return queue.flatMap((entry) => {
    const state = queueStates.get(entry?.kind);
    if (!state || typeof entry.id !== 'string' || typeof entry.text !== 'string' || !entry.text.trim()) return [];
    return [{ id: `queue:${entry.id}`, state, time: Number(entry.createdAt) || 0, text: entry.text.trim().slice(0, 120) }];
  });
}

function selectNotice(items, acknowledged) {
  return items.filter((item) => !acknowledged.has(item.id)).sort((left, right) =>
    priority[left.state] - priority[right.state] || left.time - right.time
  )[0] ?? null;
}

function isTargetForeground(window) {
  return foregroundTarget(window) !== null && window.minimized === false;
}

function foregroundTarget(window) {
  if (!window) return null;
  if (/^t3 code(?: \([^)]*\))?$/i.test(window.process)) return 't3';
  if (/^(codex|chatgpt)$/i.test(window.process)) return 'codex';
  return null;
}

function noticePresentation(notice, window, notified) {
  const show = Boolean(notice && window && !isTargetForeground(window));
  return { show, toast: show && !notified.has(notice.id) };
}

function viewedThread(notice, window) {
  return Boolean(notice?.windowTitle && notice.state !== 'needs-input' && isTargetForeground(window) &&
    foregroundTarget(window) === 't3' && notice.windowTitle === window.title);
}

function petStateFor(notice, dragging) {
  return dragging ? 'grab' : (notice?.state ?? 'idle');
}

module.exports = { queueNotices, selectNotice, isTargetForeground, noticePresentation, viewedThread, petStateFor };
