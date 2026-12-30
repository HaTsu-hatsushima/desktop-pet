const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const statuses = new Set(['idle', 'preparing', 'queued', 'starting', 'running', 'waiting', 'completed',
  'interrupted', 'failed', 'cancelled', 'rolled_back']);
const approvalKinds = new Set(['user_input', 'command', 'file-read', 'file-change', 'mcp-elicitation', 'permission']);
const checkTarget = '\u3092\u78ba\u8a8d\u3057\u3066\u306d';
const readyText = '\u306e\u4f5c\u696d\u304c\u7d42\u308f\u3063\u305f\u3088\u266a';

function t3Notices(snapshot) {
  if (snapshot?.schemaVersion !== 2 || !Array.isArray(snapshot.threads) || !Array.isArray(snapshot.projects)) {
    throw new Error('Unsupported T3 shell snapshot');
  }
  const projects = new Map(snapshot.projects.map((project) => [project.id, project.title]));
  const windowTitles = snapshot.threads.map((thread) =>
    `${projects.get(thread?.projectId) || '\u30d7\u30ed\u30b8\u30a7\u30af\u30c8\u306a\u3057'} / ${thread?.title}`);
  const uniqueTitles = new Set();
  const duplicateTitles = new Set();
  for (const title of windowTitles) {
    if (uniqueTitles.has(title)) duplicateTitles.add(title);
    uniqueTitles.add(title);
  }

  return snapshot.threads.flatMap((thread, index) => {
    if (!thread || typeof thread.id !== 'string' || typeof thread.title !== 'string' ||
        !statuses.has(thread.status) || !Object.hasOwn(thread, 'pendingRuntimeRequest') ||
        !Object.hasOwn(thread, 'latestRunId') || !Object.hasOwn(thread, 'activeRunId')) {
      throw new Error('Unsupported T3 thread shell');
    }
    if (thread.archivedAt || thread.deletedAt) return [];

    const pending = thread.pendingRuntimeRequest;
    const needsInput = pending && approvalKinds.has(pending.kind);
    const failed = thread.status === 'failed' && !thread.activeRunId;
    const completed = thread.status === 'completed' && !thread.activeRunId && !thread.latestRunQuiet &&
      !thread.latestRunBackgroundWake;
    if (!needsInput && !failed && !completed) return [];

    const state = needsInput ? 'needs-input' : (failed ? 'blocked' : 'ready');
    const eventId = needsInput ? pending.id : thread.latestRunId;
    const time = Date.parse(needsInput ? pending.createdAt : (thread.latestRunCompletedAt ?? thread.updatedAt));
    if (typeof eventId !== 'string' || !Number.isFinite(time)) throw new Error('Invalid T3 notice event');
    if (!needsInput && Date.parse(thread.lastVisitedAt) >= time) return [];

    const label = thread.title.trim().slice(0, 88) || 'T3 Code';
    const title = windowTitles[index];
    return [{ id: `t3:${thread.id}:${state}:${eventId}`, state, time,
      windowTitle: duplicateTitles.has(title) ? null : title,
      text: label + (state === 'ready' ? readyText : checkTarget) }];
  });
}

async function readT3Notices(token, request = fetch) {
  const t3Home = process.env.T3CODE_HOME || path.join(os.homedir(), '.t3');
  const runtimePath = path.join(t3Home, 'userdata', 'server-runtime.json');
  const { host, port } = JSON.parse(await fs.readFile(runtimePath, 'utf8'));
  if (!['127.0.0.1', 'localhost', '::1', '[::1]'].includes(host) ||
      !Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid T3 loopback endpoint');
  const address = host.includes(':') ? '[::1]' : '127.0.0.1';
  const response = await request(`http://${address}:${port}/api/orchestration/shell?omitIdleSubagents=1`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'X-T3-Orchestration-Protocol': '2' },
    signal: AbortSignal.timeout(4000),
    redirect: 'error'
  });
  if (!response.ok) throw new Error(`T3 shell request failed (${response.status})`);
  return t3Notices(await response.json());
}

module.exports = { t3Notices, readT3Notices };
