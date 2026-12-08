// Minimal test helper that runs in the browser – no test framework needed.

const results = [];

export function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, error: String(error?.message ?? error) });
  }
}

export function assert(condition, message = 'assertion failed') {
  if (!condition) throw new Error(message);
}

export function equal(actual, expected, message = '') {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${message} expected ${e}, got ${a}`.trim());
}

export function report() {
  const failed = results.filter((r) => !r.ok);
  const lines = results.map((r) => `${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.ok ? '' : `\n       ${r.error}`}`);
  lines.push('', `${results.length - failed.length} von ${results.length} Tests bestanden`);
  const out = document.getElementById('result');
  out.textContent = lines.join('\n');
  out.dataset.status = failed.length ? 'fail' : 'pass';
  document.title = failed.length ? `FAIL (${failed.length})` : 'PASS';
}
