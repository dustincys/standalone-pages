const {defineConfig} = require('@playwright/test');
module.exports = defineConfig({
  testDir: '.',
  timeout: 45000,
  retries: 0,
  workers: 2,
  reporter: [['list'], ['html', {open: 'never'}]],
  use: {baseURL: 'https://pages.test', screenshot: 'only-on-failure'},
  projects: [
    {name: 'chromium-desktop', use: {browserName: 'chromium', viewport: {width: 1440, height: 1000}}},
    {name: 'chromium-mobile', use: {browserName: 'chromium', viewport: {width: 390, height: 844}}},
    {name: 'firefox-desktop', use: {browserName: 'firefox', viewport: {width: 1440, height: 1000}}},
    {name: 'firefox-mobile', use: {browserName: 'firefox', viewport: {width: 390, height: 844}}}
  ]
});
