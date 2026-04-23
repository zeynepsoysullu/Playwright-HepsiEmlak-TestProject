import { Page, Locator, expect } from '@playwright/test';

export class SearchResultsPage {
  readonly page: Page;
  readonly listingCards: Locator;
  readonly noResultsMessage: Locator;
  readonly resultCountLabel: Locator;

  constructor(page: Page) {
    this.page = page;

    this.listingCards = page.locator(
      'li.listing-item, article.card, [class*="listing-card" i], a[href*="/ilan/"]'
    );

    this.noResultsMessage = page.locator(
      'text=/sonuç bulunamadı|bulunamadı|ilan bulunamadı|no results/i'
    );

    this.resultCountLabel = page.locator(
      'text=/\\d+\\s*(ilan|sonuç|adet)/i'
    );
  }

  async waitForNavigation() {
    await this.page.waitForLoadState('domcontentloaded');
  }

  async getListingCount(): Promise<number> {
    try {
      await this.listingCards.first().waitFor({ state: 'visible', timeout: 10000 });
    } catch {
      return 0;
    }
    return await this.listingCards.count();
  }

  async hasNoResultsMessage(): Promise<boolean> {
    try {
      await this.noResultsMessage.first().waitFor({ state: 'visible', timeout: 5000 });
      return true;
    } catch {
      return false;
    }
  }

  async expectOnResultsPage() {
    await expect(this.page).toHaveURL(/satilik|kiralik|gunluk-kiralik|arama|\?|listing/i, {
      timeout: 15000
    });
  }

  async expectUrlContains(fragment: string) {
    await expect(this.page).toHaveURL(new RegExp(fragment, 'i'), { timeout: 15000 });
  }
}
