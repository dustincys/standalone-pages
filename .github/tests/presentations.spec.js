const {test, expect} = require('@playwright/test');

const path = require('node:path');
const root = path.resolve(__dirname, '../..');

// Fulfill requests from the checkout without opening a listening port.
test.beforeEach(async ({page}) => {
  await page.route('https://pages.test/**', route => {
    const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
    const base = /^\/(cn|fontmin)\//.test(pathname) ? path.join(root, '_preview') : root;
    const file = path.resolve(base, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(base + path.sep)) return route.abort();
    return route.fulfill({path: file});
  });
});

for (const chart of ['3DHeart', '3D-Power', 'myPlans', 'nightUsage']) {
  test('Plotly: ' + chart, async ({page}) => {
    await page.goto('/' + chart + '.html');
    await expect(page).toHaveURL('/plotly/' + chart + '/');
    await page.waitForFunction(() => document.querySelector('.js-plotly-plot')?._fullLayout);
  });
}

const decks = [
  ['index.html', 'Data science engineering'],
  ['ailab.html', '科研智能体'],
  ['gpt2org_elfeed.html', '文献AI工具链']
];
for (const [file,title] of decks) {
  test(`Reveal navigation and content: ${file}`, async ({page},testInfo) => {
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    // Third-party icon kits are outside the static site's navigation/resource contract.
    await page.route('https://kit.fontawesome.com/**',r=>r.fulfill({body:'',contentType:'application/javascript'}));
    await page.goto('/slides/'+file, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.Reveal && Reveal.isReady());
    await expect(page).toHaveTitle(new RegExp(title));
    expect(await page.evaluate(()=>Reveal.getSlides().length)).toBeGreaterThan(5);
    await expect(page.locator('.slides section.present').last()).toBeVisible();
    const original = await page.evaluate(()=>Reveal.getIndices());
    await page.keyboard.press('ArrowRight');
    await expect.poll(()=>page.evaluate(()=>Reveal.getIndices().h)).toBeGreaterThan(original.h);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(()=>page.evaluate(()=>Reveal.getIndices().h)).toBe(original.h);
    const imageUrls = await page.locator('.slides img').evaluateAll(images=>images.map(e=>e.getAttribute('src')||e.getAttribute('data-src')).filter(Boolean));
    expect(imageUrls.length).toBeGreaterThan(0);
    expect(imageUrls.every(url=>url.startsWith('https://media.yanshuo.site/'))).toBe(true);
    const backgroundUrls=await page.locator('[data-background],[data-background-image]').evaluateAll(elements=>elements.map(e=>e.getAttribute('data-background')||e.getAttribute('data-background-image')).filter(Boolean));
    expect(backgroundUrls.every(url=>url.startsWith('https://media.yanshuo.site/'))).toBe(true);
    expect(errors).toEqual([]);
    await testInfo.attach('presentation', {body: await page.screenshot(), contentType:'image/png'});
  });
}

test('shared fonts load without a cross-origin Pages redirect', async ({page},testInfo)=>{
  const responses=[];
  page.on('response',response=>{if(response.url().includes('/fontmin/'))responses.push({url:response.url(),status:response.status()});});
  await page.goto('/cn/font-check.html');
  await page.evaluate(async()=>{await document.fonts.load('20px SentyPea');await document.fonts.load('20px SentySnow');await document.fonts.ready;});
  expect(await page.evaluate(()=>document.fonts.check('20px SentyPea')&&document.fonts.check('20px SentySnow'))).toBe(true);
  expect(responses).toHaveLength(2);
  expect(responses.every(r=>r.url.startsWith('https://pages.test/fontmin/')&&r.status===200)).toBe(true);
  await testInfo.attach('menu-fonts', {body: await page.screenshot(),contentType:'image/png'});
});
