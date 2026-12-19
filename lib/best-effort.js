export function noteSuppressed(label, error) {
  if (process.env.DSH_TEST_PILOT_DEBUG !== '1') return
  process.stderr.write('[dsh-test-pilot] ' + label + ': ' + String(error?.message || error) + '\n')
}
