import { Before, After, BeforeAll, AfterAll, setDefaultTimeout, Status } from '@cucumber/cucumber';
import { chromium, firefox, webkit, Browser } from 'playwright';
import { CustomWorld } from './world';
import { HomePage } from '../pages/HomePage';
import { SearchResultsPage } from '../pages/SearchResultsPage';

setDefaultTimeout(60 * 1000);

let browser: Browser;

BeforeAll(async function () {
  const browserName = (process.env.BROWSER ?? 'chromium').toLowerCase();
  const headless = process.env.HEADED !== '1';

  const launchOptions = { headless };

  if (browserName === 'firefox') {
    browser = await firefox.launch(launchOptions);
  } else if (browserName === 'webkit') {
    browser = await webkit.launch(launchOptions);
  } else {
    browser = await chromium.launch(launchOptions);
  }
});

Before(async function (this: CustomWorld) {
  this.browser = browser;
  this.context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'tr-TR',
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
  });

  // Reklam ve izleme scriptlerini network seviyesinde blokla
  await this.context.route('**/*', (route) => {
    const url = route.request().url();
    const blockedPatterns = [
      'dengage.com',
      'dengage.io',
      'doubleclick.net',
      'googletagmanager.com',
      'google-analytics.com',
      'criteo.com',
      'adform.net',
      'onetag-sys.com',
      'efilli',
      'onsite_popup',
      'onsite-overlay'
    ];
    if (blockedPatterns.some((p) => url.includes(p))) {
      route.abort().catch(() => {});
    } else {
      route.continue().catch(() => {});
    }
  });

  this.page = await this.context.newPage();

  // Sayfa yüklendiğinde overlay'leri sürekli temizlemesi için MutationObserver kur
  await this.page.addInitScript(() => {
    const removeOverlays = () => {
      const selectors = [
        '._dn_onsite-overlay',
        '._dn_onsite-modal',
        '[id^="_dn_onsite_popup"]',
        'efilli-layout-dynamic',
        '[class*="onsite-overlay" i]',
        '[class*="onsite-modal" i]'
      ];
      selectors.forEach((sel) => {
        try {
          document.querySelectorAll(sel).forEach((el) => el.remove());
        } catch {
          /* noop */
        }
      });
    };
    removeOverlays();
    const observer = new MutationObserver(removeOverlays);
    const start = () => {
      if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
      } else {
        setTimeout(start, 50);
      }
    };
    start();
  });

  this.homePage = new HomePage(this.page);
  this.resultsPage = new SearchResultsPage(this.page);
});

After(async function (this: CustomWorld, scenario) {
  if (scenario.result?.status === Status.FAILED && this.page) {
    const screenshot = await this.page.screenshot({ fullPage: true });
    this.attach(screenshot, 'image/png');
  }
  if (this.context) {
    await this.context.close();
  }
});

AfterAll(async function () {
  if (browser) {
    await browser.close();
  }
});
