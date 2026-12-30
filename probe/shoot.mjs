import { chromium } from 'playwright';
import fs from 'node:fs';
const pages = ['', 'apps/', 'butler/', 'desk/', 'shepherd/', 'ouro-md/download/', 'lab/', 'lab/docs/', 'lab/docs/getting-started/', 'lab/docs/architecture/', 'blog/ouroboros-v2/'];
const dir = 'shots/' + process.argv[2];
fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch();
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
  await p.goto('http://127.0.0.1:4321/shepherd/'); for (const [i, t] of (await p.locator('main :is(p,li,dd)').filter({ hasText: /AHP|Ouroboros/ }).all()).entries()) { if (!(await t.isVisible())) continue; await t.scrollIntoViewIfNeeded(); console.log(w, 'shepherd', i, await t.innerText()); await p.screenshot({ path: dir + '/shepherd-' + w + '-' + i + '.jpg', type: 'jpeg', quality: 60 }); }
  for (const u of pages) {
    await p.goto('http://127.0.0.1:4321/' + u, { waitUntil: 'load' });
    const name = u.replaceAll('/', '-') || 'home-';
    const seen = [];
    const els = await p.locator('main [data-ouro-read], .lab-status, [data-lab-status]').all();
    for (const [i, el] of els.entries()) {
      if (!(await el.isVisible())) continue;
      await el.scrollIntoViewIfNeeded();
      await p.waitForTimeout(250);
      seen.push((await el.innerText()).replace(/\s+/g, ' '));
      const box = await el.boundingBox();
      const near = seen.lastY !== undefined && Math.abs((box.y + await p.evaluate(() => scrollY)) - seen.lastY) < h * 0.5;
      if (!near) {
        seen.lastY = box.y + await p.evaluate(() => scrollY);
        await p.screenshot({ path: `${dir}/${name}${w}-${i}.jpg`, type: 'jpeg', quality: 60 });
      }
    }
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    console.log(w, '/' + u, 'overflow', over, JSON.stringify([...seen]));
  }
}
await b.close();
