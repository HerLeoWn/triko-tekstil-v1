import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

// Capture console errors
const errors = [];
page.on('console', msg => {
  if (msg.type() === 'error') {
    errors.push(msg.text());
  }
});

page.on('pageerror', error => {
  errors.push(error.message);
});

try {
  console.log('Navigating to http://localhost:5173...');
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle', timeout: 30000 });

  console.log('Page loaded successfully');
  console.log('Title:', await page.title());

  // Wait a bit for React to hydrate and API calls
  await page.waitForTimeout(3000);

  // Check for any console errors
  if (errors.length > 0) {
    console.log('\n=== CONSOLE ERRORS ===');
    errors.forEach(e => console.log('ERROR:', e));
  } else {
    console.log('\n=== NO CONSOLE ERRORS ===');
  }

  // Take a screenshot
  await page.screenshot({ path: 'app-screenshot-dev.png', fullPage: true });
  console.log('Screenshot saved to app-screenshot-dev.png');

} catch (err) {
  console.log('NAVIGATION ERROR:', err.message);
  if (errors.length > 0) {
    console.log('\n=== CONSOLE ERRORS ===');
    errors.forEach(e => console.log('ERROR:', e));
  }
}

await browser.close();