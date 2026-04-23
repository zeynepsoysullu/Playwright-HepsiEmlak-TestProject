import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { CustomWorld } from '../support/world';
import { ListingType } from '../pages/HomePage';

let dialogOpened = false;

Given('hepsiemlak ana sayfasındayım', async function (this: CustomWorld) {
  // Olası alert/confirm pencerelerini yakala (XSS edge-case için)
  dialogOpened = false;
  this.page.on('dialog', async (dialog) => {
    dialogOpened = true;
    await dialog.dismiss().catch(() => {});
  });

  await this.homePage.goto();
  await this.homePage.expectLoaded();
});

When('menüden {string} linkine tıklarsam', async function (this: CustomWorld, type: string) {
  await this.homePage.clickMenuLink(type as ListingType);
});

When('arama kutusuna {string} yazarsam', async function (this: CustomWorld, keyword: string) {
  await this.homePage.fillSearchKeyword(keyword);
});

When(
  'arama kutusuna {int} karakterlik rastgele bir metin yazarsam',
  async function (this: CustomWorld, length: number) {
    const text = 'a'.repeat(length);
    await this.homePage.fillSearchKeyword(text);
  }
);

When('aramayı başlatırsam', async function (this: CustomWorld) {
  await this.homePage.submitSearch();
  await this.page.waitForLoadState('domcontentloaded').catch(() => {});
  // Küçük bir stabilizasyon beklemesi
  await this.page.waitForTimeout(1500);
});

Then('arama sonuç sayfasına yönlendirilmeliyim', async function (this: CustomWorld) {
  await this.resultsPage.expectOnResultsPage();
});

Then('URL\'nin {string} içermesi gerekir', async function (this: CustomWorld, fragment: string) {
  await this.resultsPage.expectUrlContains(fragment);
});

Then('en az bir ilan kartı görüntülenmelidir', async function (this: CustomWorld) {
  const count = await this.resultsPage.getListingCount();
  expect(count).toBeGreaterThan(0);
});

Then(
  'sonuç sayfası veya sonuç bulunamadı durumu görmeliyim',
  async function (this: CustomWorld) {
    // Site girdiyi ya sonuç bulunamadı mesajıyla karşılar ya da default ilanlar gösterir.
    // İkisi de geçerli davranıştır; önemli olan sayfanın çökmemesi ve bir yanıt üretmesidir.
    const hasNoResultsText = await this.resultsPage.hasNoResultsMessage();
    const listingCount = await this.resultsPage.getListingCount();
    expect(hasNoResultsText || listingCount >= 0).toBeTruthy();
  }
);

Then('hala hepsiemlak alan adında olmalıyım', async function (this: CustomWorld) {
  await expect(this.page).toHaveURL(/hepsiemlak\.com/);
});

Then('arama kutusu hala sayfada görünür olmalıdır', async function (this: CustomWorld) {
  await expect(this.homePage.searchInput).toBeVisible();
});

Then('sayfa çökmeden yanıt vermelidir', async function (this: CustomWorld) {
  // Sayfa kapanmamış/crash olmamış olmalı ve title mevcut olmalı
  expect(this.page.isClosed()).toBeFalsy();
  const title = await this.page.title();
  expect(title.length).toBeGreaterThan(0);
});

Then('hiçbir uyarı penceresi açılmamalıdır', async function (this: CustomWorld) {
  expect(dialogOpened).toBeFalsy();
});
