# Hepsiemlak Arama Testi — Proje Analizi

Bu doküman, `hepsiemlak.com` sitesinin arama fonksiyonu için kurulmuş
Playwright + Cucumber tabanlı test projesinin ne yaptığını, hangi
senaryoları koştuğunu ve BDD (Given/When/Then) yapısının nerede/nasıl
uygulandığını anlatır.

---

## 1. Projenin Amacı

Hepsiemlak ana sayfasındaki **arama akışını** kullanıcı perspektifinden
doğrulamak. Hem "mutlu yol" (normal senaryolar) hem de beklenmedik
girdilere karşı dayanıklılık (edge case'ler) test ediliyor.

Test türü: **End-to-end (E2E) UI testi** — gerçek bir tarayıcı açılır,
gerçek hepsiemlak.com yüklenir, testler canlı site üzerinde koşar.

---

## 2. Teknoloji Stack'i

| Katman | Kullanılan Araç | Rolü |
|---|---|---|
| Test runner | `@cucumber/cucumber` (v11) | Senaryoları koşar, Gherkin dilini parse eder |
| Tarayıcı otomasyonu | `playwright` (v1.59) | Tarayıcıyı açar, element'lere tıklar, assertion yapar |
| Assertion | `@playwright/test`'in `expect` API'si | `toBeVisible`, `toHaveURL`, `toBeGreaterThan` vb. |
| Dil | TypeScript + `ts-node` | Step tanımları tipli yazıldı, runtime'da derlenir |
| Dialect | Türkçe Gherkin (`# language: tr`) | Senaryolar Türkçe anahtar kelimelerle yazıldı |

Tarayıcı olarak varsayılan **Chromium** kullanılıyor; `BROWSER=firefox`
veya `BROWSER=webkit` ile değiştirilebilir.

---

## 3. Dosya Yapısı

```
playwright proje/
├── cucumber.js                  # Cucumber konfigürasyonu (hangi dosyalar, format)
├── package.json                 # npm scriptleri ve bağımlılıklar
├── tsconfig.json                # TypeScript ayarları
├── playwright.config.ts         # (kullanılmıyor — Playwright'ın native runner'ı değil Cucumber kullanılıyor)
│
├── features/
│   ├── search.feature           # Gherkin senaryoları (Türkçe)
│   │
│   ├── step-definitions/
│   │   └── search.steps.ts      # Given/When/Then adımlarının kod karşılıkları
│   │
│   ├── support/
│   │   ├── world.ts             # Her senaryoya özel Playwright page/context taşıyıcısı
│   │   └── hooks.ts             # BeforeAll/Before/After/AfterAll — browser setup, overlay engelleme
│   │
│   └── pages/                   # Page Object Model (POM)
│       ├── HomePage.ts          # Ana sayfa locator'ları ve aksiyonları
│       └── SearchResultsPage.ts # Sonuç sayfası locator'ları ve kontrolleri
│
├── cucumber-report.html         # Çalıştırma sonrası otomatik oluşur (görsel rapor)
└── cucumber-report.json         # Çalıştırma sonrası otomatik oluşur (JSON rapor)
```

**Tasarım kararı:** Page Object Model kullanıldı. Selector'lar ve
etkileşim mantığı (`HomePage`, `SearchResultsPage`) step'lerden ayrı
tutuldu. Böylece site HTML'i değişirse sadece POM dosyası güncellenir,
onlarca step elden geçirilmez.

---

## 4. Çalıştırma Komutları

`package.json` içindeki npm scriptleri:

| Komut | Ne yapar |
|---|---|
| `npm test` | Tüm 12 senaryoyu headless Chromium'da koşar |
| `npm run test:headed` | Tarayıcıyı görünür şekilde açar (canlı izleme) |
| `npm run test:smoke` | Sadece `@smoke` etiketli senaryolar (3 tane) |
| `npm run test:edge` | Sadece `@edge-case` etiketli senaryolar (6 tane) |
| `npm run test:firefox` | Firefox'ta koş |
| `npm run test:webkit` | WebKit'te koş |

Sonuç: terminalde `12 scenarios (12 passed)` özeti + proje kökünde
`cucumber-report.html` görsel raporu.

---

## 5. Test Senaryoları

Toplam **12 senaryo / 62 adım**. Dört kategoriye ayrılıyorlar:

### 5.1 Smoke Tests (`@smoke`) — 3 senaryo

Sitenin temel işlevselliği çalışıyor mu?

1. **Ana sayfadan lokasyon ile arama yapma** — "Kadıköy" yazıp Ara'ya
   basınca sonuç sayfasına (URL'de `kadikoy` geçer) gidilmeli ve en az
   bir ilan kartı görünmeli.
2. **Menüden Kiralık sayfasına geçiş** — Menüdeki "Kiralık" linkine
   tıklayınca `/kiralik` URL'sine gidilmeli ve ilanlar listelenmeli.
3. **Menüden Satılık sayfasına geçiş** — Aynı mantık, `/satilik`.

### 5.2 Scenario Outline (Parametreli) — 3 örnek

"Ana sayfadan lokasyon araması" senaryosu üç farklı lokasyon için
koşturulur (Ankara, İzmir, Bursa). Aynı adımlar, farklı girdilerle
tekrarlanır — her biri ayrı bir test sayılır.

### 5.3 Edge Case Tests (`@edge-case`) — 6 senaryo

Beklenmedik girdilere karşı dayanıklılık:

1. **Boş aramayla butona basma** — Hiç metin girmeden Ara'ya basınca
   sayfa çökmemeli, hala hepsiemlak'ta olmalıyız.
2. **Var olmayan bir lokasyon ile arama** — `"zxqvwabc12345"` gibi
   anlamsız bir metin verince site çökmemeli; ya sonuç bulunamadı
   mesajı ya da default bir sonuç sayfası göstermeli.
3. **Özel karakterlerle arama** — `!@#$%^&*()` girdisi handle edilmeli.
4. **Çok uzun metin ile arama** — 300 karakterlik metin girince
   sayfa çökmemeli (DoS / buffer overflow kontrolü).
5. **SQL injection denemesi** — `' OR 1=1 --` payload'u sayfayı
   çökertmemeli; site bunu sıradan metin gibi ele almalı.
6. **XSS denemesi** — `<script>alert(1)</script>` payload'u JS olarak
   yürütülmemeli; alert penceresi açılmamalı. (Step tanımında
   `page.on('dialog')` ile dialog event'i dinleniyor.)

---

## 6. Given / When / Then Haritası

Türkçe Gherkin dialect'inde BDD anahtar kelimeleri:

| İngilizce | Türkçe (bu projede kullanılan) | Rol |
|---|---|---|
| Given | **Diyelim ki** | Ön koşul — testin başlangıç durumunu kurar |
| When | **Eğer ki** | Aksiyon — kullanıcının yaptığı şey |
| Then | **O zaman** | Beklenti — sonucun ne olması gerektiği |
| And | **Ve** | Önceki adımın tipini devam ettirir |

### 6.1 Given (Ön Koşul)

**Nerede?** `features/search.feature` → `Geçmiş:` (Background) bloğunda,
yani her senaryonun başında otomatik koşar.

```gherkin
Geçmiş:
  Diyelim ki hepsiemlak ana sayfasındayım
```

**Ne yapar?** (`search.steps.ts:8-18`)
- Tarayıcıya olası alert/confirm pencereleri dinleyicisi takar (XSS testi için)
- `HomePage.goto()` ile hepsiemlak.com'a gider
- Çerez banner'ını kapatır
- Arama input'unun yüklendiğini doğrular

### 6.2 When (Aksiyon)

4 farklı When step'i var:

| Feature'daki adım | Kod karşılığı (`search.steps.ts`) | Yaptığı |
|---|---|---|
| `Eğer ki menüden "Kiralık" linkine tıklarsam` | satır 20-22 | `HomePage.clickMenuLink()` — ilgili `<a href="/kiralik">` linkine tıklar |
| `Eğer ki arama kutusuna "Kadıköy" yazarsam` | satır 24-26 | `HomePage.fillSearchKeyword()` — input'u temizleyip metin yazar |
| `Eğer ki arama kutusuna 300 karakterlik rastgele bir metin yazarsam` | satır 28-34 | Int parametreli varyant — `"a".repeat(N)` üretip input'a yazar |
| `Ve aramayı başlatırsam` | satır 36-41 | `HomePage.submitSearch()` — Ara butonuna tıklar, olmazsa Enter basar; sayfa yüklenmesini bekler |

**Dikkat edilecek detay:** `Ve` anahtar kelimesi önceki adımın tipini
devam ettirir. `Eğer ki ... yazarsam` → `Ve aramayı başlatırsam` ikisi
de **When** kategorisindedir.

### 6.3 Then (Beklenti / Assertion)

6 farklı Then step'i — testin "geçti mi" sorusunu cevaplayan kısım:

| Feature'daki adım | Kod karşılığı | Ne kontrol eder |
|---|---|---|
| `O zaman arama sonuç sayfasına yönlendirilmeliyim` | `search.steps.ts:43-45` | URL'nin `/satilik`, `/kiralik`, `/arama` veya `?` içerdiğini doğrular |
| `Ve URL'nin "kadikoy" içermesi gerekir` | satır 47-49 | Parametreli URL kontrolü (regex) |
| `Ve en az bir ilan kartı görüntülenmelidir` | satır 51-54 | İlan kartı locator'ının sayısı > 0 mı? |
| `O zaman sayfa çökmeden yanıt vermelidir` | satır 75-80 | `page.isClosed()` false, title dolu |
| `Ve hala hepsiemlak alan adında olmalıyım` | satır 67-69 | URL `hepsiemlak.com` regex'iyle eşleşiyor mu |
| `Ve hiçbir uyarı penceresi açılmamalıdır` | satır 82-84 | XSS testi için — `dialogOpened` bayrağı false mu |
| `Ve sonuç sayfası veya sonuç bulunamadı durumu görmeliyim` | satır 56-65 | Site ya no-results mesajı gösterir ya da default listeleme — ikisi de geçerli |
| `Ve arama kutusu hala sayfada görünür olmalıdır` | satır 71-73 | Search input hala DOM'da ve görünür |

---

## 7. Örnek Senaryo — Adım Adım Anatomi

**Feature (Türkçe Gherkin):**
```gherkin
@smoke
Senaryo: Ana sayfadan lokasyon ile arama yapma
  Diyelim ki hepsiemlak ana sayfasındayım        ← Given (Background'dan)
  Eğer ki arama kutusuna "Kadıköy" yazarsam      ← When
  Ve aramayı başlatırsam                         ← When (And)
  O zaman arama sonuç sayfasına yönlendirilmeliyim ← Then
  Ve URL'nin "kadikoy" içermesi gerekir          ← Then (And)
  Ve en az bir ilan kartı görüntülenmelidir      ← Then (And)
```

**Runtime'da ne olur?**
1. `Before` hook → yeni tarayıcı context'i açar, overlay engelleme scripti enjekte eder
2. `Diyelim ki ...` → `Given` handler çalışır → hepsiemlak.com açılır
3. `Eğer ki arama kutusuna "Kadıköy" yazarsam` → `When` handler → `#search-input`'a tıklar, "Kadıköy" yazar
4. `Ve aramayı başlatırsam` → `When` handler → `button.search-button`'a tıklar
5. `O zaman arama sonuç sayfasına yönlendirilmeliyim` → `Then` handler → URL'de sonuç sayfası pattern'i var mı?
6. `Ve URL'nin "kadikoy" içermesi gerekir` → `Then` handler → regex `/kadikoy/i` match ediyor mu?
7. `Ve en az bir ilan kartı görüntülenmelidir` → `Then` handler → kart sayısı > 0 mı?
8. `After` hook → başarısızsa screenshot al, context'i kapat

---

## 8. Karşılaşılan Gerçek Site Zorlukları ve Çözümleri

Test yazarken hepsiemlak'ın iki önemli davranışını keşfettik:

### 8.1 Reklam overlay'i tıklamaları engelliyordu
Dengage/efilli onsite ad script'i sayfaya `_dn_onsite-overlay` div'i
enjekte edip butonların üstüne geliyordu.

**Çözüm** (`features/support/hooks.ts`):
- Reklam domainlerini network seviyesinde `context.route()` ile blokluyoruz
- Yine de DOM'a enjekte edilen overlay'leri `addInitScript` içindeki
  `MutationObserver` otomatik siliyor

### 8.2 Anasayfadaki "Satılık/Kiralık" tab butonları sadece görsel
Inceleme sonucu, ana sayfadaki sekme butonlarına tıklansa bile Ara
butonu her zaman `/{lokasyon}-satilik` URL'sine gidiyor — yani tablar
kullanıcıya görsel feedback verse de arka planda arama state'i
değiştirmiyor.

**Çözüm:** Kiralık/Satılık senaryolarını, visual tab yerine **menüdeki
gerçek link** (`<a href="/kiralik">`) üzerinden test edecek şekilde
yeniden yazdık. Bu hem site ile uyumlu hem de daha anlamlı bir test.

---

## 9. Test Sonuç Raporu Nereye Yazılıyor?

- **Terminal**: her koşuda yeşil ✓ / kırmızı × ve özet (`12 scenarios
  (12 passed)`)
- **`cucumber-report.html`** (proje kökü): görsel rapor — tarayıcıda
  açılır, her senaryonun adımları tek tek listelenir, başarısızlıkta
  **screenshot raporun içine gömülür** (ayrı `.png` dosyası
  oluşmuyor — `hooks.ts` içinde `this.attach(screenshot, 'image/png')`
  ile rapora ekleniyor)
- **`cucumber-report.json`** (proje kökü): JSON formatında aynı bilgi
  (CI/CD entegrasyonu için)

---

## 10. Özet Tablo

| Metrik | Değer |
|---|---|
| Toplam senaryo | 12 (3 smoke + 3 scenario outline + 6 edge case) |
| Toplam adım | 62 |
| Kullanılan browser | Chromium (varsayılan), Firefox/WebKit opsiyonel |
| Çalışma süresi | ~1dk 40sn |
| Given sayısı | 1 (Background'da, her senaryoda otomatik) |
| When sayısı | 4 farklı pattern |
| Then sayısı | 8 farklı pattern |
| POM sınıf sayısı | 2 (`HomePage`, `SearchResultsPage`) |
| Hook sayısı | 4 (`BeforeAll`, `Before`, `After`, `AfterAll`) |

Proje kapsamlı değil ama **gerçek bir siteye karşı çalışan, tekrarlanabilir,
BDD okunabilirliğinde, bakımı kolay** bir temel sunuyor. Yeni senaryo
eklemek için sadece `search.feature`'a Gherkin yazıp, gerekiyorsa yeni
bir step tanımı eklemek yeterli.
