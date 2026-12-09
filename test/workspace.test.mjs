import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve as resolvePath, sep } from 'node:path';

import { sessionCwd, sessionWorkspace } from '../lib/workspace.js';
import { resolveManualWorkspace } from '../lib/workspace-boundary.js';

const workspace = resolvePath('C:/work/demo');

function fakeFs(overrides = {}) {
  return {
    async resolve(target, options = {}) {
      return resolvePath(options.cwd || workspace, String(target));
    },
    contains(root, target) {
      return target === root || target.startsWith(root.endsWith(sep) ? root : root + sep);
    },
    async stat() {
      return { type: 'directory' };
    },
    processPath(target) {
      return target;
    },
    ...overrides,
  };
}

// DSH persists the Session workspace as `session.header.cwd`. Reading only the
// legacy `workspace` / `meta` / `cwd` spellings left every manual run failing
// with "Manual test runs require a verified session workspace." on DSH 0.2.x.
test('sessionWorkspace reads the DSH Session header cwd', () => {
  assert.equal(sessionWorkspace({ header: { cwd: workspace } }), workspace);
});

test('sessionWorkspace keeps accepting legacy workspace shapes', () => {
  assert.equal(sessionWorkspace({ workspace: { cwd: '/legacy/workspace' } }), '/legacy/workspace');
  assert.equal(sessionWorkspace({ meta: { cwd: '/legacy/meta' } }), '/legacy/meta');
  assert.equal(sessionWorkspace({ cwd: '/legacy/cwd' }), '/legacy/cwd');
});

test('sessionWorkspace prefers the header over legacy fields', () => {
  assert.equal(sessionWorkspace({ header: { cwd: '/header' }, cwd: '/legacy' }), '/header');
});

test('sessionWorkspace is empty when the Session records no directory', () => {
  assert.equal(sessionWorkspace(undefined), '');
  assert.equal(sessionWorkspace({}), '');
  assert.equal(sessionWorkspace({ header: {} }), '');
  assert.equal(sessionWorkspace({ header: { cwd: 42 } }), '');
});

test('sessionCwd prefers configuration, then the event, then the Session header', () => {
  const session = { header: { cwd: workspace } };
  assert.equal(sessionCwd(session, { cwd: '/event' }, '/configured'), '/configured');
  assert.equal(sessionCwd(session, { cwd: '/event' }), '/event');
  assert.equal(sessionCwd(session, null), workspace);
  assert.equal(sessionCwd({}, null), String(process.cwd()));
});

test('resolveManualWorkspace rejects a session with no recorded workspace', async () => {
  await assert.rejects(
    resolveManualWorkspace(fakeFs(), ''),
    /Manual test runs require a verified session workspace/,
  );
});

test('resolveManualWorkspace accepts the Session workspace root', async () => {
  const fs = fakeFs();
  assert.equal(await resolveManualWorkspace(fs, workspace), workspace);
});

test('resolveManualWorkspace accepts a requested directory inside the workspace', async () => {
  const fs = fakeFs();
  assert.equal(
    await resolveManualWorkspace(fs, workspace, 'sub/dir'),
    resolvePath(workspace, 'sub/dir'),
  );
});

test('resolveManualWorkspace rejects a directory outside the workspace', async () => {
  const fs = fakeFs();
  await assert.rejects(
    resolveManualWorkspace(fs, workspace, '../outside'),
    /restricted to the current session workspace/,
  );
});

test('resolveManualWorkspace reports a non-directory target', async () => {
  const fs = fakeFs({ async stat() { return { type: 'file' }; } });
  await assert.rejects(
    resolveManualWorkspace(fs, workspace, 'package.json'),
    /not a directory/,
  );
});

test('resolveManualWorkspace requires a filesystem that can verify the workspace', async () => {
  await assert.rejects(
    resolveManualWorkspace({}, workspace),
    /cannot verify the session workspace/,
  );
});
