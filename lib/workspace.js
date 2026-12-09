/**
 * Resolve the Session workspace root from the shapes DSH exposes.
 *
 * DSH persists the Session workspace as the immutable header `cwd`
 * (`session.header.cwd`); older builds exposed it on `workspace.cwd` or
 * `meta.cwd`. Keep the legacy spellings first-class so the plugin still runs
 * on those builds, but never invent a directory the Session did not record.
 *
 * @param session - the live Session, when the caller has one.
 * @returns the recorded absolute workspace root, or "" when unknown.
 */
export function sessionWorkspace(session) {
  for (const candidate of [
    session?.header?.cwd,
    session?.workspace?.cwd,
    session?.meta?.cwd,
    session?.cwd,
  ]) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
  }
  return '';
}

export function sessionCwd(session, event, configuredCwd = '') {
  if (configuredCwd) return String(configuredCwd);
  const fromEvent = String(event?.cwd || event?.data?.cwd || '');
  if (fromEvent) return fromEvent;
  return sessionWorkspace(session) || String(process.cwd());
}

export function sessionId(session, event) {
  return String(session?.id || event?.sessionId || event?.data?.sessionId || 'unknown');
}
