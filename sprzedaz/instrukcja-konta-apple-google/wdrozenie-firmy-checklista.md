# Wdrożenie aplikacji firmy w sklepach — lista kroków i czasy

Pierwszy przebieg: 2026-11-18, aplikacja demo „Forma Studio” (`pl.diecik.company.demo`, tenant `demo`),
na kontach Bartosza (Apple: konto indywidualne SG72C4GL94, Google: „Bartosz Szeliga”, Expo: `szebartek`, plan darmowy).
Czasy = zegar od kliknięcia do gotowego kroku. Kolejni klienci: robić w tej kolejności.

## 0. Przed startem (zależności, które wyszły w praniu)
- [x] Backend z modułem `companyapp` wdrożony na środowisko, na które celuje build (prod: `api.diecik.com`).
- [x] Klient Keycloak firmy (`company-<slug>-mobile`) na `auth.diecik.com` z redirectem `<bundleId>://oauth/callback`
      (`ops/keycloak/configure-brand-client.sh`). **Bez tego aplikacja ze sklepu nie zaloguje — review odrzuci.**
      Ręcznie (~3 min, demo dodane 19.11): Clients → Create client, OpenID Connect, Client authentication Off,
      tylko Standard flow, PKCE S256, Valid redirect URIs `<bundleId>://oauth/callback`, post logout `+`, Web origins
      puste. Test: `/realms/health-realm/protocol/openid-connect/auth?client_id=…&redirect_uri=…` zwraca stronę
      logowania (200), obcy redirect → 400, brak `code_challenge` → `invalid_request`.
      **Marka strony logowania:** Settings → Name = nazwa firmy (np. „Forma Studio”), Advanced → Fine grain OpenID
      Connect → Logo URL = adres z panelu admina (firma → Aplikacja mobilna firmy → „Logo na stronie logowania”, przycisk
      Kopiuj; logo wgrywa firma w Ustawieniach firmy). Działa tylko dla
      klientów `company-*`; wymaga Keycloaka z providerem `diecik-branding` z 19.11.2026 lub nowszym.
- [x] W adminie Diecika: firma ma przypisaną aplikację (Klient Keycloak + Bundle ID) i zaakceptowaną umowę powierzenia
      (z niej powstaje polityka prywatności).

## 1. Expo (EAS)
| Krok | Kto | Czas |
|---|---|---|
| `TENANT=<slug> npx eas-cli credentials -p ios` → tworzy projekt EAS. Przy dynamicznym `app.config.js` EAS nie zapisze `projectId`: wpisać `eas.projectId` i `eas.owner` w `tenants/<slug>/tenant.json` i powtórzyć | Bartosz + agent | ~5 min |
| To samo polecenie: logowanie Apple ID (hasło + 2FA na telefonie), „Build Credentials → All”. Certyfikat dystrybucyjny konta jest współdzielony (był z kwietnia), profil App Store nowy | Bartosz (wymaga telefonu) | ~3 min |
| `TENANT=<slug> npx eas-cli build -p ios -e production --non-interactive --no-wait` | agent | 1 min (+ build w chmurze) |

## 2. App Store Connect
| Krok | Kto | Czas |
|---|---|---|
| Apps → + → New App: iOS, nazwa, język **Polish**, Bundle ID (pojawia się po kroku EAS), SKU `company-<slug>-…`, Full Access. Uwaga: listy wyboru to natywne `select` — wybierać klawiaturą | agent | ~10 min (pierwszy raz, z błędami UI) |
| App Privacy: URL polityki (demo: `https://diecik.com/privacy`; firma: wygenerowany adres z panelu „Dokumenty aplikacji”), typy danych: Imię, E-mail, Zdrowie, Fitness, Wiadomości, Inne treści użytkownika, User ID — wszystkie „App Functionality”, powiązane z tożsamością, **bez śledzenia** (inaczej niż Diecik: brak Meta SDK, zakupów, zdjęć). Publish | agent | ~8 min |
| App Information: podtytuł („Dieta i trening od specjalisty”), kategoria Health & Fitness + Food & Drink, Content Rights „nie”, Save | agent | ~3 min |
| Age Rating: wszystko „nie/brak” poza Messaging and Chat = tak, Health or Wellness Topics = tak → 9+ | agent | ~3 min |
| Pricing: Darmowa (0,00), dostępność **tylko Polska** (wszystkie kraje = wymóg dokumentów dla Chin) | agent | ~4 min |
| Wysyłka do TestFlight: `eas submit -p ios --id <build>` — używa sesji Apple z kroku credentials (ważna kilka dni) i istniejącego klucza ASC API „[Expo] EAS Submit” (odpowiedź „y”). Na darmowym planie Expo kolejka wysyłki ~15+ min | agent | 2 min + kolejka |

## 3. Google Play Console (konto organizacji — bez wymogu 14 dni testów zamkniętych z 12 testerami)
| Krok | Kto | Czas |
|---|---|---|
| Utwórz aplikację: nazwa, pakiet = bundleId, język **polski – pl-PL**, Aplikacja, Bezpłatna, 2 oświadczenia | agent | ~4 min |
| Build Androida: `TENANT=<slug> npx eas-cli build -p android -e production --non-interactive --no-wait` (EAS sam tworzy keystore przy pierwszym buildzie) | agent | 1 min + build |
| Zawartość aplikacji — Polityka prywatności (URL) | agent | 2 min |
| Reklamy: Nie · Identyfikator reklamowy: Nie (aplikacja firmy nie ma Meta SDK ani AD_ID) · Aplikacje instytucji państwowych: Nie · Funkcje finansowe: brak | agent | ~5 min |
| Aplikacje do dbania o zdrowie: „Aktywność i fitness” + „Odżywianie i kontrola wagi” | agent | 2 min |
| Oceny treści (IARC): e-mail kontaktowy, „Wszystkie inne typy aplikacji”, wszystko „Nie” poza: komunikacja tekstowa = Tak, interakcje tylko z zaproszonymi = Tak → „Wszystkie grupy wiekowe” | agent | ~5 min |
| Status przedsiębiorcy: Tak (dziedziczony z konta) + URL regulaminu | agent | 2 min |
| Bezpieczeństwo danych: szyfrowanie = Tak; konto: login i hasło; URL usunięcia konta i danych; typy: Nazwa, E-mail, ID użytkownika (wymagane; funkcje + zarządzanie kontem), Zdrowie, Aktywność fizyczna, Wiadomości w aplikacji, Inne treści (opcjonalne; funkcje). **Przesłanie możliwe dopiero po „Docelowi odbiorcy”** → zapisane jako wersja robocza | agent | ~12 min |
| Karta sklepu: krótki i pełny opis, ikona 512 (PNG RGBA), grafika 1024×500, 3 zrzuty **9:16** (np. 1080×1920 — 1:2 odrzuca), „nie oznaczaj zasobów jako AI” | agent | ~15 min |
| Ustawienia sklepu: kategoria Zdrowie i fitness, e-mail, strona | agent | 3 min |

## 4. Czego agent nie zrobi — do zrobienia przez Bartosza / przed wydaniem
- [x] **Produkcja (19.11):** wdrożenie backendu z `companyapp` + klient Keycloak firmy na `auth.diecik.com`. Dziś build produkcyjny nie zaloguje
      (klient `company-demo-mobile` nie istnieje na prod — sprawdzone 2026-11-19, kod 400).
- [x] **Konto do review** (Apple „Sign-In Information”, Google „Dane logowania”): login + hasło konta testowego na prod,
      połączonego z firmą demo, z planem diety. Agent nie wpisuje haseł.
      **Jedno konto platformy dla wszystkich firm:** `forma-demo@diecik.invalid` jest klientem naszej firmy demo
      „Forma Studio”, a backend (`APP_COMPANY_APP_REVIEW_ACCOUNTS`, w prod `application-prod.yml`) traktuje je jako
      klienta każdej aplikacji firmowej: ustawienia i dokumenty tej firmy, plany z naszej firmy demo. Firma nie
      zakłada fałszywego klienta i tego konta nie widzi. Dla kolejnej firmy wpisujemy te same dane logowania. Dopiero po „Danych logowania” Google pokaże
      „Docelowi odbiorcy” (wybrać 18+), a potem da się przesłać „Bezpieczeństwo danych”.
- [x] **Apple, kontakt do review:** imię, nazwisko, telefon, e-mail (App Review Information).
- [x] **Google, wysyłka AAB (19.11, ręcznie przez Bartosza):** wersja 2 (1.0.0) opublikowana w Testy wewnętrzne,
      „Dostępna dla testerów wewnętrznych”, niesprawdzona. Ścieżka „Nieaktywne”, dopóki w zakładce Testerzy nie
      zaznaczy się listy e-mailowej (np. „Diecik lista”) i nie zapisze. Do czasu review testerzy widzą nazwę
      tymczasową „pl.diecik.company.demo (unreviewed)”.
- [ ] **Google, wysyłka AAB (wariant automatyczny na kolejne firmy):** na koncie Expo nie ma klucza konta usługi Google (EAS Submit) — utworzyć w Google Cloud
      (rola w Play Console: Release Manager) albo przeciągnąć plik AAB ręcznie do Testy wewnętrzne → Utwórz wersję.
      AAB ma ~64 MB (przeglądarkowe wysyłanie przez agenta ma limit 10 MB).
- [ ] Zrzuty: z buildu deweloperskiego widać przycisk „Tools” — zamaskowany; docelowo robić zrzuty z buildu produkcyjnego
      (lub wariantu preview) z kontem demo, iPhone 6,3″ (1206×2622) przyjmowany jako rozmiar bazowy.

## 5. Treść konta demo (raz na platformę, nie dla każdej firmy)
Firma demo „Forma Studio” na koncie kontakt@diecik.com, karta „Anna Demo” połączona z `forma-demo@diecik.invalid`
(połączenie jednorazowo w bazie, opis w `tasks/todo.md`, 2026-11-19).
| Krok | Kto | Czas |
|---|---|---|
| Pakiet „Plan startowy” na **14 dni** (review trwa do tygodnia; plan nie może wygasnąć w trakcie): Zakres → Dieta → Wygeneruj (5 posiłków, standard) → Zastosuj podgląd | agent | ~4 min |
| Trening „Całe ciało A” (3 ćwiczenia z katalogu, 3×10) + „Kopiuj dzień” na kolejne terminy w zakresie (21.11, 24.11, 27.11, 1.12) → Sprawdź i wyślij → **Opublikuj w aplikacji** (bez maila) | agent | ~8 min |
| Ankieta: w firmie wymaga zakresu pracy z Gabinetem (Zespół → Dane specjalisty w firmie → „Gabinet, dietetyka i trening”), potem karta → Gabinet → Wywiad → Wyślij ankietę („Cotygodniowy check-in”) | agent | ~5 min |
| Nazwa opiekuna widoczna dla recenzenta: „Anna Kowalska — dietetyk” (zamiast „diecik-specjalista”) | agent | 1 min |
| Zgoda na dane zdrowotne na koncie demo: w aplikacji Profil → waga, wzrost, wiek, płeć, aktywność + zgoda → Zapisz. Bez zgody backend nie oddaje pomiarów (403), a postępy specjalisty są puste | Bartosz (zalogowany jako demo) | ~2 min |
| **Odświeżać przed każdym review:** nowy pakiet, gdy obecny się kończy (2.12.2026) | agent | ~10 min |

## 6. Wysyłka do review (19.11)
| Krok | Kto | Czas |
|---|---|---|
| Google „Dane logowania”: Tak → Dodaj szczegóły: nazwa „Reviewer account”, login `forma-demo@diecik.invalid`, hasło (Bartosz), instrukcja EN (bez 2FA, konto demo z dietą/treningiem/ankietą/czatem, brak rejestracji i zakupów), zaznaczyć „pełny dostęp” | agent + Bartosz (hasło) | ~4 min |
| Apple App Review Information. Podczas budowania przygotuj Contact Information klienta, Sign-in required (login i hasło do konta recenzenta w tej firmie) oraz Notes po angielsku według sekcji 6b. Podaj ścieżkę usunięcia konta. Sprawdź aktywny plan i wiadomość od specjalisty w czacie. | agent + Bartosz (hasło) | ~4 min |
| Test buildu iOS przed review: TestFlight → Internal Testing „Team (Expo)” (EAS dodaje konto Bartosza). Status testera „Invited” = zaproszenie nieprzyjęte; aplikacja nie pojawi się w TestFlight, dopóki nie klikniesz linku z maila **na iPhonie z tym samym Apple ID**. Brak maila → zaznacz testera → Reinvite | Bartosz | ~3 min |
| **iOS przed pierwszym Add for Review.** Nagraj na fizycznym iPhonie kompilację klienta z TestFlight (sekcja 6c). W wersji iOS uzupełnij App Review Information → Attachment i Notes. Po Save odśwież i sprawdź nazwę pliku, treść oraz numer kompilacji. | Bartosz + agent | w trakcie testu iOS |
| Google „Docelowi odbiorcy i treści”: **18 lub więcej** → Dalej → Zapisz (od razu do podsumowania) | agent | 1 min |
| Google „Bezpieczeństwo danych”: otworzyć wersję roboczą → Dalej ×4 → Zapisz (odpowiedzi z kroku 3 zostają) | agent | 2 min |
| Apple App Compliance → **Declare Regulated Medical Device: No** (nowa deklaracja 2026 dla UE/UK/US; aplikacja dietetyczna to nie wyrób medyczny). Wpisy „China mainland” (Security Assessment, AIGC) pomijamy — sprzedaż tylko w Polsce | agent | 1 min |
| Google Produkcja → Kraje/regiony → wyszukaj „Polska” → zaznacz → Zapisz | agent | 2 min |
| Google Produkcja → Utwórz nową wersję → **Dodaj z biblioteki** (AAB z testów wewnętrznych, bez ponownego wgrywania) → informacje o wersji `<pl-PL>…</pl-PL>` → Dalej → Zapisz | agent | 3 min |
| Przegląd publikowanych zmian: Google robi szybkie testy (do 14 min), potem „Prześlij N zmian do sprawdzenia”. **Publikowanie zarządzane jest wyłączone → po akceptacji aplikacja wchodzi do sklepu sama**; włączyć je, jeśli firma ma zatwierdzić termin | Bartosz (zgoda) | 1 min |
| Apple: Add for Review → Submit for Review. Wydanie ustawione na ręczne | Bartosz (zgoda) | 2 min |

**Dokumenty demo vs firma:** dla demo zostają `diecik.com/privacy`, `/terms`, `/account-deletion` (Forma Studio nie jest
podmiotem prawnym). Dla prawdziwej firmy: wygenerowane `https://api.diecik.com/api/public/company-app/organizations/<id>/{privacy-policy|terms|account-deletion}`
(działają po przypisaniu aplikacji; treść szablonu `CompanyAppLegalTemplates` do przeglądu prawnika przed pierwszą firmą).

## 6a. Wysyłka buildów do sklepów przez EAS (bez ręcznego wgrywania)
| Krok | Kto | Czas |
|---|---|---|
| Profil `submit.<slug>-production` w eas.json: `ios.ascAppId` (ID aplikacji z App Store Connect), `android.track: production`, `releaseStatus: draft` | agent | 1 min |
| Play Console firmy → Użytkownicy i uprawnienia → Zaproś `eas-submit@sage-inquiry-447217-k7.iam.gserviceaccount.com` → aplikacja firmy: wersje produkcyjne, ścieżki testów, zarządzanie ścieżkami, wersje robocze (resztę Google dobiera sam) | agent | 3 min |
| Klucz JSON konta usługi (Google Cloud „Diecik” → Konta usługi → eas-submit → Klucze) wgrany do projektu Expo firmy: `TENANT=<slug> npx eas credentials -p android` → Google Service Account → Upload. Klucza nie commitować | Bartosz | 2 min |
| Pierwszy AAB nowej aplikacji Google przyjmuje tylko ręcznie (Play Console); kolejne: `TENANT=<slug> npx eas submit -p android --profile <slug>-production --latest` | agent | 2 min |
| iOS: `TENANT=<slug> npx eas submit -p ios --profile <slug>-production --latest`, potem w App Store Connect wybierz build w wersji | agent | 2 min + przetwarzanie Apple ~15 min |

## 6b. Wnioski z pierwszej wysyłki do review (Forma Studio, 2026-11-19)
Rzeczy, które zablokowały wysyłkę — sprawdzić PRZED kliknięciem „Add for Review” u każdego klienta:

| Blokada | Gdzie | Rozwiązanie |
|---|---|---|
| **„Unable to Add for Review” — DAC7** (unijna dyrektywa podatkowa) | App Store Connect → Business → Agreements → Compliance → „Directive on Administrative Cooperation – 7th Amendment” | Przejść kreator: „Czy aplikacje świadczą usługi osobiste?” → zostawić dotychczasową odpowiedź; na liście aplikacji **NIE zaznaczać aplikacji firmy** (darmowa, nic nie sprzedaje przez App Store; usługi studia są płatne poza Apple) → Next → potwierdzić zapisane NIP/VAT → Done. Nowa aplikacja musi być „ujęta” w deklaracji, nawet jeśli DAC7 było już aktywne dla innych aplikacji. **Na koncie klienta robi to klient (Account Holder/Admin)** — przy pierwszym wypełnieniu Apple prosi o NIP, VAT, datę urodzenia (JDG) / numer rejestrowy (spółka): danych podatkowych nie wpisujemy za klienta |
| Puste „Contact Information” w App Review Information (imię, nazwisko, telefon, e-mail) | wersja aplikacji → App Review Information | Dane osoby kontaktowej klienta (zapytać klienta; nie zgadywać). Bez nich „Add for Review” jest nieaktywne |
| W wersji wybrany stary build | wersja → Build | Najechać na wiersz → czerwony minus → „Add Build” → najnowszy build → Done → Save |
| Wydanie po akceptacji | wersja → App Store Version Release | Zostawić **„Manually release this version”**, dopóki produkcja (backend, panel, linki sklepów) nie jest gotowa |

Google Play: **wysyłaj do sprawdzenia od razu ostatni build**. Podmiana buildu w trakcie sprawdzania („Czy chcesz ponownie rozpocząć sprawdzanie?”) anuluje review i zaczyna od nowa (Forma Studio 19.11: build 2 był już w review, build 3 z poprawkami wysłany ponownie). Nowy AAB z `eas submit` trafia jako szkic: Produkcyjna → Wersje → Edytuj wersję → Dalej → Zapisz → Przegląd publikowanych zmian → Prześlij do sprawdzenia (Google najpierw robi szybkie testy, do 14 min).

Google Play: pierwsze wydanie i tak przechodzi ręczne „Wyślij zmiany do sprawdzenia” w Przeglądzie publikowanych zmian; AAB z `eas submit` trafia jako szkic (`releaseStatus: draft`).

Przed pierwszą wysyłką sprawdź umowy i deklaracje na koncie, kontakt, dostęp recenzenta, wybraną kompilację, film i Notes oraz uzgodniony tryb wydania. Po zgodzie na wysyłkę wybierz Add for Review → Submit for Review. Potwierdź status Waiting for Review.

Apple odrzuciło Forma Studio 20.11 jako **2.1 „Information Needed”**, bo krótka notatka nie wystarczyła. Aplikacja firmowa wygląda dla Apple jak aplikacja tylko dla jednej firmy, a Apple przypomina wtedy o Guideline 3.2 (dystrybucja prywatna).

Przy każdej firmie, już przy pierwszej wysyłce:
- **Notes.** Przygotuj krótki opis po angielsku dla rzeczywistej firmy. Plik `app-review-notatka-wzor-forma-studio.txt` pokazuje układ odpowiedzi dla fikcyjnego studia. Dopasuj poniższe przykłady do funkcji, krajów, usług, praw do treści i zakupów danej firmy. Zostaw miejsce na opis nagrania. [Apple podaje limit 4000 bajtów](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/).
  - cel i odbiorców: publiczna aplikacja dla klientów studia, nie narzędzie wewnętrzne;
  - zakładki po polsku z tłumaczeniem;
  - usługi zewnętrzne: nasz backend, Keycloak, Google jako opcja logowania, Expo Update; bez płatności i AI;
  - region: tylko Polska;
  - informację, że to nie wyrób medyczny;
  - **źródła treści** (Apple dopytało o nie Forma Studio 30.11.2026, 2.1 „Where is the content and information in the app sourced from?”):
    - plany, ankiety i wiadomości pisze specjalista firmy w panelu Diecik, a aplikacja je tylko wyświetla;
    - przepisy i szablony diet pisze zespół Diecik; zdjęcia przepisów oraz miniatury i animacje ćwiczeń zrobił Diecik, w dużej części generatorami obrazu i wideo AI;
    - produkty i wartości odżywcze pochodzą z bazy Diecik (Open Food Facts i dane z etykiet);
    - waga, pomiary i wiadomości pochodzą od użytkownika; HealthKit nie jest używany; nie ma treści innych wydawców ani AI działającego w aplikacji.
- **Attachment.** Dołącz film według sekcji 6c już przy pierwszym zgłoszeniu. W Notes podaj nazwę pliku, numer kompilacji, model iPhone’a, wersję iOS i czasy ważnych kroków. Jeśli klient zgodził się na dodatkowy link, sprawdź go bez logowania w oknie prywatnym. [Apple umożliwia załączenie demonstracji do wersji](https://developer.apple.com/documentation/appstoreconnectapi/app-store-review-attachments). Może to ograniczyć pytania z punktu 2.1, ale nie gwarantuje akceptacji.

Google odrzuciło Forma Studio 20.11 (build 3) z powodu **nieprawidłowego formularza Bezpieczeństwo danych**: nie zadeklarowano „Identyfikatory urządzenia i inne”. Przyczyna: `expo-updates` przy sprawdzaniu aktualizacji OTA wysyła do serwerów Expo stały identyfikator instalacji (nagłówek `EAS-Client-ID`).
U każdej firmy w formularzu Bezpieczeństwo danych, sekcja Identyfikatory urządzenia i inne, zaznacz:
- zbierane, nieudostępniane;
- nie tymczasowo;
- wymagane;
- cele „Funkcje aplikacji” i „Analityka”.
Apple, w sekcji App Privacy to samo: Identifiers → Device ID, cele App Functionality i Analytics, powiązane z tożsamością (RODO), bez śledzenia. Diecik ma to zadeklarowane (opcjonalne, Analityka, przez Meta). Przy każdym nowym SDK sprawdź, czy wysyła identyfikatory, i porównaj z formularzem Diecika.

## 6c. Nagranie dla App Review (wzór: Forma Studio, 20.11.2026)
W sprawach Forma Studio i Diecik Timer Apple poprosiło o film z fizycznego urządzenia z najnowszym systemem. Nagraj go podczas testu przed pierwszą wysyłką. Użyj wyłącznie danych demonstracyjnych. Przed przekazaniem filmu sprawdź, czy nie widać haseł, kodów, prywatnej poczty ani danych podopiecznych.

**Nagranie na iPhonie**
1. Uaktualnij iOS do najnowszej wersji (Ustawienia → Ogólne → Uaktualnienia). Wersję i model wpisz potem w notatce dla Apple.
2. Zainstaluj z TestFlight kompilację zgłaszaną z konta klienta. Sprawdź nazwę firmy, wersję i numer kompilacji. Podmiana marki przez `BRAND` w aplikacji demo pozostawia ikonę i logowanie dema.
3. Dodaj przycisk nagrywania do Centrum sterowania: przeciągnij w dół od prawego górnego rogu → „+” w lewym górnym rogu (albo przytrzymaj puste miejsce) → „Dodaj element sterujący” → Nagrywanie ekranu.
4. Przytrzymaj przycisk nagrywania i wyłącz mikrofon. Włącz Nie przeszkadzać. Format zrzutów ustaw na SDR, jeśli telefon ma tę opcję (Ustawienia → Ogólne → Zrzut ekranu).
5. Na ekranie głównym: Centrum sterowania → nagrywanie → 3 s odliczania → zamknij Centrum → tap w ikonę aplikacji → scenariusz poniżej.
6. Zatrzymaj nagranie czerwonym wskaźnikiem w lewym górnym rogu → Zatrzymaj (albo przyciskiem w Centrum sterowania). Film trafia do Zdjęć.
7. Prześlij film AirDropem na Maca. Przed wgraniem sprawdź, czy film się odtwarza. W razie potrzeby przekonwertuj go do MP4 z H.264 bez przyspieszania nagrania.
8. W App Store Connect → Apps → aplikacja klienta → wersja iOS → App Review Information → Attachment wybierz MP4. Jeśli film składa się z dwóch części, połącz je w jeden plik i podaj w Notes czasy oraz użyte konta testowe. Użyj systemowego okna wyboru pliku. Zapisz i po odświeżeniu potwierdź załącznik przed pierwszym Add for Review.

**Ponowna wysyłka po 2.1 (Forma Studio, 22.11.2026):**
- Kolejność: notatka + Save na stronie wersji → Attachment + Save → klasyfikacja wiekowa → „Update Review” → strona zgłoszenia → „Resubmit to App Review” → status „Waiting for Review”.
- **Klasyfikacja wiekowa:** Apple dokłada nowe pytania (XI 2026: „Shared Location” w kroku 1 i „Dating and Relationships” w kroku 2). Baner na stronie wersji mówi, że nowe aplikacje muszą odpowiedzieć od razu. Bez odpowiedzi „Next” w kwestionariuszu jest nieaktywne. Dla aplikacji firmowej obie odpowiedzi to „No” (aplikacja nie używa lokalizacji), a ocena zostaje 9+. Zapis jest dwuetapowy: „Save” w kwestionariuszu, potem „Save” na stronie App Information. Sprawdź po przeładowaniu, bo ASC potrafi pokazać „Sorry, something went wrong”, mimo że zapisało.
- Porównaj numer kompilacji w TestFlight i na stronie wersji. Po zmianie kompilacji sprawdź zgodność filmu. Odpowiedz w wątku Apple i uzupełnij Notes zgodnie z otrzymaną prośbą.
- Banery o Chinach (Security Assessment, AIGC) nie dotyczą aplikacji dostępnej tylko w Polsce.

**Pułapki rejestracji na nagraniu (próba 22.11.2026):**
- Link w mailu „potwierdź adres e-mail” był ważny **5 minut** (domyślne ustawienie Keycloaka); od 22.11.2026 jest ważny **1 godzinę** (Realm settings → Tokens). Otwieraj zawsze **najnowszy** mail i sprawdź jego godzinę. Kliknięcie starego maila daje „Przykro nam… Akcja wygasła”. Na skrzynce tymczasowej po odświeżeniu kolejność maili się zmienia.
- Po „Rejestracja” nie klikaj nic w oknie logowania w aplikacji, póki link z maila nie zostanie otwarty. Stara strona w tym oknie daje „Strona wygasła”. Po potwierdzeniu maila i ustawieniu hasła zamknij okno (X) i zaloguj się od nowa.
- Każda próba zostawia na produkcji konto z tym adresem („Nazwa użytkownika już istnieje”), więc przy powtórce bierz nowy adres.
- Telefon do nagrania ma mieć zainstalowane Safari ustawione jako przeglądarkę domyślną, tak jak urządzenie recenzenta Apple. Na iPhonie Bartosza Safari było usunięte (22.11.2026): link z maila otwierał się w innej przeglądarce, w Ustawieniach brakowało pozycji Safari, a w oknie rejestracji nie działało wklejanie (związek z brakiem Safari niepotwierdzony).
- Nad klawiaturą w polu „E-mail” pojawia się prywatny adres właściciela telefonu z etykietą „dom”. To autouzupełnianie danych kontaktowych z wizytówki „Moje dane”, a nie przewidywanie tekstu; strona logowania otwiera się w oknie Safari. Przed nagraniem wyłącz Ustawienia → Aplikacje → Safari → Autouzupełnianie → dane kontaktowe.
- Nazwy przełączników różnią się między wersjami iOS (na iPhonie 17e Bartosza nie było pozycji „Przewidywanie” w Ustawienia → Ogólne → Klawiatura, 22.11.2026). Jeśli ścieżka się nie zgadza, wpisz nazwę w wyszukiwarkę na górze Ustawień.
- Przed włączeniem nagrywania zrób próbę: Rejestracja → dotknij pola „E-mail”, potem pola hasła. Nad klawiaturą nie może być żadnego adresu ani zapisanego loginu.
- Pole hasła pokazuje nad klawiaturą zapisane loginy dla `auth.diecik.com` (np. konto administratora). Na czas nagrania wyłącz Ustawienia → Ogólne → Autouzupełnianie i hasła → Autouzupełnianie haseł.
- Nie dotykaj „Napisz kontakt@…”: otwiera aplikację Mail z prywatnym adresem nadawcy i skrzynką odbiorczą (próba 22.11.2026 pokazała prywatne maile).
- Każde nagranie zaczynaj na ekranie głównym telefonu i uruchamiaj aplikację z ikony, nie od ekranu startowego aplikacji.
- Czat konta demo musi mieć co najmniej jedną wiadomość od specjalisty. Bez niej nie da się pokazać „Zgłoś wiadomość”, a formularz zgłoszenia mówi na czerwono „Brak wiadomości specjalisty…”. Wyślij ją przed nagraniem z panelu specjalisty demo.

Symulator przydaje się do przećwiczenia scenariusza i wykonania zrzutów. Gdy Apple prosi o fizyczne urządzenie, potrzebne jest nagranie z telefonu.

| Krok | Kto | Czas |
|---|---|---|
| Build na symulator z produkcji: `TENANT=<slug> npx eas build -p ios --profile <slug>-simulator --non-interactive --no-wait`. Profil dziedziczy po `<slug>-production`, a dodatkowo ma `distribution: internal`, `ios.simulator: true`, `ios.autoIncrement: false`, żeby nie podbijać numeru buildu w sklepie | agent | ~15 min (chmura) |
| Runtime z najnowszym iOS **dla zwykłych iPhone'ów**: `xcrun simctl list runtimes -j` → supportedDeviceTypes. Stan na 20.11.2026: iOS 27.1 jest tylko dla „iPhone Duo” (także po `xcodebuild -downloadPlatform iOS`, 7,85 GB, niepotrzebne), więc najnowszy iOS dla zwykłego iPhone'a to **27.0 na iPhone 18 Pro** | agent | 1 min |
| Nowy symulator „App Review iPhone 17 Pro” na tym runtime, `simctl install`, czysty start bez danych | agent | 2 min |
| Nagranie `xcrun simctl io <udid> recordVideo --codec=h264 <plik>.mov`. Bartosz klika w oknie symulatora (w Xcode 27 to **DeviceHub.app** w `/Applications/Xcode.app/Contents/Applications/`, nie Simulator.app; pasek statusu: `simctl status_bar <udid> override --time 9:41 --batteryState charged --batteryLevel 100`) i wpisuje hasła (agent nie wpisuje haseł ani danych rejestracji na produkcji) | agent + Bartosz | ~10 min |
| Kontrola próbnego filmu klatkami i ustalenie scenariusza nagrania na iPhonie | agent | ~10 min |

**Scenariusz** (ok. 3–4 min, bez przyspieszania):
1. Rozpocznij nagranie na ekranie głównym iPhone’a i uruchom aplikację z ikony.
2. **Rejestracja:** Zaloguj → strona logowania firmy → „Rejestracja” → nowy adres e-mail i hasło → (potwierdzenie e-mail, jeśli Keycloak wymaga) → powrót do aplikacji.
3. Konto bez zaproszenia: ekran „Poproś o zaproszenie” z kontaktem do firmy.
4. **Usunięcie konta** pokaż na osobnym, jednorazowym koncie testowym. Więcej → Usuń konto → potwierdzenie → powrót do logowania. Zachowaj aktywne konto recenzenta.
5. **Logowanie** kontem demo z Sign-In Information.
6. Funkcje: Start → Dieta (posiłek, przepis, lista zakupów) → Trening → Postępy → Ankiety → Czat.
7. **Treści użytkowników (czat):** przytrzymanie wiadomości → „Zgłoś wiadomość” (anuluj); ikona „i” → „Zgłoś zachowanie”, „Zablokuj rozmowę” (pokazać, nie potwierdzać).
8. Więcej → Usuń konto: pokazać ekran, nie usuwać konta demo.
Jeżeli aplikacja klienta ma płatne funkcje, pokaż sposób dostępu do nich. W Notes opisz dostępne zakupy lub potwierdź ich brak.

## 7. Po publikacji w sklepach — zaproszenia w marce firmy
Zaproszenia klientów od firmy z AKTYWNĄ aplikacją wychodzą w jej marce: nadawca = nazwa firmy (adres noreply@diecik.com),
odpowiedź = e-mail kontaktowy firmy, logo z Ustawień firmy, kolor wybranej palety, stopka „w imieniu … przez Diecik”.
Klient potwierdza zaproszenie na stronie z logo firmy, pobiera aplikację i łączy konto na ekranie Start aplikacji.

| Krok | Kto | Czas |
|---|---|---|
| Firma dodaje logo (PNG/JPG) w Ustawieniach firmy i e-mail kontaktowy — bez logo mail pokaże samą nazwę | firma | 2 min |
| Admin → Organizacje → firma → Aplikacja mobilna firmy: wpisz „Link w App Store” (https://apps.apple.com/…) i „Link w Google Play” (https://play.google.com/…) → Zapisz aplikację. Inne adresy są odrzucane | agent | 1 min |
| Do czasu wpisania linków mail i strona akceptacji nie pokazują przycisków pobrania (tekst: „Link do aplikacji przekaże Ci firma”) | — | — |

## 8. Dietetyk lub trener solo (JDG albo osoba prywatna) — wnioski z 30.11.2026
Forma Studio zostało wycofane z review 30.11.2026, a demo zostaje w TestFlight. Apple zapytało o źródła treści, a uczciwa odpowiedź („studio nie istnieje, to nasze demo”) kończy się odrzuceniem z punktu 2.2, bo dema nie należą do App Store.
Prawdziwego klienta ten problem nie dotyczy: ma prawdziwych klientów i sam pisze treści. Przy specjaliście solo trzeba jednak pamiętać o poniższym.

- **Notatka:** od pierwszej wysyłki zawiera źródła treści (sekcja 6b). Konto do review opisz wprost jako „demo client account prepared for App Review”. Dopisz zdanie: „Built by Diecik (Bartosz Szeliga) for <klient>, published on <klient>'s own developer account.”
- **Apple, konto indywidualne:** JDG zakłada konto jako osoba prywatna, bo Apple nie przyjmuje jednoosobowej działalności jako organizacji. W sklepie sprzedawcą jest wtedy imię i nazwisko klienta, a nazwa aplikacji może być marką. D-U-N-S nie jest potrzebny.
- **Apple, dostęp Bartosza:** na koncie indywidualnym dodany użytkownik ma dostęp tylko do App Store Connect. Nie należy do zespołu i nie ma dostępu do certyfikatów. **Do sprawdzenia przy pierwszym takim kliencie:** czy EAS utworzy certyfikat i profil z klucza API App Store Connect wygenerowanego przez klienta. Jeśli nie, klient raz loguje się przy `eas credentials` i sam wpisuje hasło oraz kod 2FA.
- **Apple, dane publiczne (DSA):** jako przedsiębiorca klient musi podać adres, telefon i e-mail, a Apple pokazuje je publicznie na stronie aplikacji w UE. Uprzedź specjalistę pracującego z domu, że jego adres będzie widoczny.
- **Google, konto osobiste:** jeśli klient nie ma konta organizacji, przed produkcją musi przeprowadzić test zamknięty: co najmniej 12 testerów przez 14 dni bez przerwy. Ten wymóg dotyczy kont osobistych utworzonych po 13.11.2023. Testerami mogą być jego klienci. Do harmonogramu doliczamy 2–3 tygodnie. **Do sprawdzenia:** czy JDG z numerem D-U-N-S dostanie konto organizacji, które tego testu nie wymaga.
- **Szablon (4.2.6) i spam (4.3):** aplikacja z szablonu przejdzie tylko wtedy, gdy wysyła ją dostawca treści, czyli z konta klienta. Wspólny kod jest w porządku, ale nazwa, logo i dane muszą być klienta. Nigdy nie wysyłamy aplikacji klienta z konta Bartosza. Apple nie potwierdziło tego modelu oficjalnie: opieramy się na brzmieniu wytycznych i wątkach na forum.
- **Prawa do treści (5.2.1):** w aplikacji klienta są przepisy, zdjęcia i animacje ćwiczeń Diecika. Umowa musi dawać klientowi licencję na ich wyświetlanie w jego aplikacji. Trzymaj w gotowości pismo z tą zgodą na wypadek, gdyby Apple o nią poprosiło. W notatce nie piszemy, że wszystkie treści tworzy klient: te same zdjęcia przepisów są w publicznej aplikacji Diecik innego sprzedawcy, więc wyglądałoby to na skopiowane treści. Wzór zdania: „Diet plans, workouts, questionnaires and messages are written by <klient> in the Diecik panel. Recipes, recipe photos, the exercise library and food data come from the Diecik platform, which <klient> uses under a licence agreement with Diecik (Bartosz Szeliga). We can provide the licence on request.”
- **Mała grupa klientów (3.2):** jeśli Apple uzna aplikację za przeznaczoną dla wąskiego grona, wyjściem jest dystrybucja niepubliczna (Unlisted, link bezpośredni). Wniosek można złożyć dopiero po wysłaniu aplikacji do review, a decyzji nie da się cofnąć.
- **Nasze demo:** tylko TestFlight (publiczny link wymaga Beta App Review, a build wygasa po 90 dniach) i wewnętrzna ścieżka testów Google. Nie wysyłamy go do App Store ani do produkcji w Google Play.

## Pomiar czasu (pierwszy przebieg, 2026-11-18/19)
- Start: 23:38 (credentials Apple przez Bartosza) · stan końcowy: 00:42 → **~65 min pracy agenta** z nauką UI.
- Czekanie poza pracą: build iOS ~15 min, kolejka EAS Submit ~25 min, build Android ~40 min (darmowy plan Expo — kolejka).
- Szacunek dla kolejnej firmy z tą listą: **~35–45 min klikania + ~1 h buildów/kolejek**, plus czas Bartosza na 2FA
  i konto do review (~10 min). Review Apple 1–3 dni, Google zwykle 1–7 dni dla nowej aplikacji.
