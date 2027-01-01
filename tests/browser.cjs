// Run against scripts/serve.py with Playwright Core and a local Chromium.
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    chromiumSandbox: process.env.EXTERNAL_ISOLATION !== '1'
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) console.warn(r.status(), r.url()); });
    await page.goto('http://127.0.0.1:8765/');
    console.log(browser.version(), await page.title());
    const iframe = page.locator('iframe[src*="lab/index.html"]');
    await iframe.waitFor({timeout: 8000});
    const lab = iframe.contentFrame();
    const status = lab.locator('#status');
    await lab.getByText(/Input preview/).waitFor({timeout:5000});
    const graph = await lab.locator('a[download]').getAttribute('href');
    const resp = await page.request.get(new URL('/lab/' + graph, page.url()).href);
    assert.equal(await resp.text(), fs.readFileSync('flowgraphs/fir.yaml','utf8'));
    const run = lab.locator('#run');
    for (const hz of [1000,3000,500,1500,2000,2500,3500]) {
      await lab.locator('#freq').selectOption(String(hz));
      await run.click();
      await lab.getByText(/^(Pass|Mismatch|Error)/).waitFor({timeout:16000});
      const rms = Number(await lab.locator('#measured').innerText());
      console.log(hz, rms, await status.innerText());
      assert.match(await status.innerText(), /^Pass/);
      assert.ok(Math.abs(rms - Math.cos(Math.PI * hz / 8000) / Math.SQRT2) < 1e-6);
      if (hz === 1000 && process.env.SCREENSHOT) await page.screenshot({path:process.env.SCREENSHOT});
    }
    await run.click();
    await lab.locator('#stop').click();
    await lab.getByText('Stopped',{exact:true}).waitFor({timeout:5000});
    await lab.locator('#reset').click();
    assert.equal(await lab.locator('#freq').inputValue(), '1000');
    assert.equal(await lab.locator('#measured').innerText(), '—');
    await run.click();
    await lab.getByText(/^Pass/).waitFor({timeout:10000});
    console.log('Stop, reset and restart passed');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
