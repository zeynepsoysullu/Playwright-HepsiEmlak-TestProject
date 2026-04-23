import { Page, Locator, expect } from '@playwright/test';

export type ListingType = 'Satılık' | 'Kiralık' | 'Projeler';

export class HomePage {
  readonly page: Page;
  readonly cookieAcceptButton: Locator;
  readonly searchInput: Locator;
  readonly searchButton: Locator;

  constructor(page: Page) {
    this.page = page;

    this.cookieAcceptButton = page
      .getByRole('button', { name: /kabul|tümünü kabul/i })
      .first();

    this.searchInput = page.locator('#search-input');

    this.searchButton = page.locator('button.search-button').first();
  }

  async goto() {
    await this.page.goto('https://www.hepsiemlak.com/', { waitUntil: 'domcontentloaded' });
    await this.page.waitForTimeout(1500);
    await this.dismissCookieBannerIfPresent();
  }

  async dismissCookieBannerIfPresent() {
    try {
      if (await this.cookieAcceptButton.isVisible({ timeout: 2000 })) {
        await this.cookieAcceptButton.click({ timeout: 2000 });
      }
    } catch {
      // Banner yoksa sessizce geç
    }
  }

  menuLink(type: ListingType): Locator {
    // Anasayfadaki "Satılık" / "Kiralık" menü linkleri (<a href="/satilik">)
    const hrefMap: Record<ListingType, string> = {
      'Satılık': '/satilik',
      'Kiralık': '/kiralik',
      'Projeler': '/projeler'
    };
    return this.page.locator(`a[href="${hrefMap[type]}"]`).first();
  }

  async clickMenuLink(type: ListingType) {
    await this.menuLink(type).click({ timeout: 10000 });
    await this.page.waitForLoadState('domcontentloaded');
    await this.page.waitForTimeout(1500);
  }

  async fillSearchKeyword(keyword: string) {
    await this.searchInput.click();
    await this.searchInput.fill('');
    if (keyword.length > 0) {
      await this.searchInput.fill(keyword);
      await this.page.waitForTimeout(800);
    }
  }

  async submitSearch() {
    const clicked = await this.searchButton
      .click({ timeout: 5000 })
      .then(() => true)
      .catch(() => false);

    if (!clicked) {
      await this.searchInput.press('Enter').catch(() => {});
    }
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/hepsiemlak\.com/);
    await expect(this.searchInput).toBeVisible({ timeout: 15000 });
  }
}
