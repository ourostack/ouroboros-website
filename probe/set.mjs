import fs from 'node:fs';
const f = 'src/data/status.json';
const s = JSON.parse(fs.readFileSync(f, 'utf8'));
if (process.argv[2] === 'moved') {
  Object.assign(s.harness, { label: 'Use today', meaning: 'Our own agents run on it every day.' });
  Object.assign(s.butler, { label: 'Beta', meaning: 'He runs our own server every day. Keep your own backups.' });
  s.factory.label = 'Beta';
  s.m365crawl.maintenance = false;
}
if (process.argv[2] === 'mixed') {
  Object.assign(s.harness, { label: 'Alpha' });
  Object.assign(s.butler, { label: 'Use today', meaning: 'He runs our own server every day.' });
  s.factory.label = 'Use today';
}
fs.writeFileSync(f, JSON.stringify(s, null, 2) + '\n');
