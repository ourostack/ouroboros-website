const args = process.argv.slice(2);
const base = args.includes('--base') ? args[args.indexOf('--base') + 1] : '';
if (!base) throw new Error('check:server needs --base');

const response = await fetch(`${base}/`);
const html = await response.text();
if (response.status !== 200 || !response.headers.get('content-type')?.includes('text/html') || !/<html[\s>]/i.test(html)) {
  throw new Error(`expected a page at ${base}/, got ${response.status}`);
}
console.log(`server: ${base}/ returned an HTML page`);
