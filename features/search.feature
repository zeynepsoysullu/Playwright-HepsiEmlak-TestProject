# language: tr
@search
Özellik: Hepsiemlak arama fonksiyonu
  Kullanıcı olarak hepsiemlak.com üzerinde lokasyon ve ilan tipine göre
  arama yapabilmek istiyorum ki istediğim kriterlere uygun ilanları görebileyim.

  Geçmiş:
    Diyelim ki hepsiemlak ana sayfasındayım

  @smoke
  Senaryo: Ana sayfadan lokasyon ile arama yapma
    Eğer ki arama kutusuna "Kadıköy" yazarsam
    Ve aramayı başlatırsam
    O zaman arama sonuç sayfasına yönlendirilmeliyim
    Ve URL'nin "kadikoy" içermesi gerekir
    Ve en az bir ilan kartı görüntülenmelidir

  @smoke
  Senaryo: Menüden Kiralık sayfasına geçiş
    Eğer ki menüden "Kiralık" linkine tıklarsam
    O zaman URL'nin "kiralik" içermesi gerekir
    Ve en az bir ilan kartı görüntülenmelidir

  @smoke
  Senaryo: Menüden Satılık sayfasına geçiş
    Eğer ki menüden "Satılık" linkine tıklarsam
    O zaman URL'nin "satilik" içermesi gerekir
    Ve en az bir ilan kartı görüntülenmelidir

  Senaryo taslağı: Farklı lokasyonlarda ana sayfa araması
    Eğer ki arama kutusuna "<lokasyon>" yazarsam
    Ve aramayı başlatırsam
    O zaman arama sonuç sayfasına yönlendirilmeliyim
    Ve URL'nin "<url_parcasi>" içermesi gerekir
    Ve en az bir ilan kartı görüntülenmelidir

    Örnekler:
      | lokasyon | url_parcasi |
      | Ankara   | ankara      |
      | İzmir    | izmir       |
      | Bursa    | bursa       |

  @edge-case
  Senaryo: Boş aramayla butona basma
    Eğer ki arama kutusuna "" yazarsam
    Ve aramayı başlatırsam
    O zaman sayfa çökmeden yanıt vermelidir
    Ve hala hepsiemlak alan adında olmalıyım

  @edge-case
  Senaryo: Var olmayan bir lokasyon ile arama
    Eğer ki arama kutusuna "zxqvwabc12345" yazarsam
    Ve aramayı başlatırsam
    O zaman sayfa çökmeden yanıt vermelidir
    Ve hala hepsiemlak alan adında olmalıyım
    Ve sonuç sayfası veya sonuç bulunamadı durumu görmeliyim

  @edge-case
  Senaryo: Özel karakterlerle arama
    Eğer ki arama kutusuna "!@#$%^&*()" yazarsam
    Ve aramayı başlatırsam
    O zaman sayfa çökmeden yanıt vermelidir
    Ve hala hepsiemlak alan adında olmalıyım

  @edge-case
  Senaryo: Çok uzun metin ile arama
    Eğer ki arama kutusuna 300 karakterlik rastgele bir metin yazarsam
    Ve aramayı başlatırsam
    O zaman sayfa çökmeden yanıt vermelidir

  @edge-case
  Senaryo: SQL injection denemesi
    Eğer ki arama kutusuna "' OR 1=1 --" yazarsam
    Ve aramayı başlatırsam
    O zaman sayfa çökmeden yanıt vermelidir
    Ve hala hepsiemlak alan adında olmalıyım

  @edge-case
  Senaryo: XSS denemesi
    Eğer ki arama kutusuna "<script>alert(1)</script>" yazarsam
    Ve aramayı başlatırsam
    O zaman sayfa çökmeden yanıt vermelidir
    Ve hiçbir uyarı penceresi açılmamalıdır
