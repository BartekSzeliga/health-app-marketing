# Atlas ćwiczeń Diecik na YouTube Shorts

## Cel i odbiorcy

Osobie układającej trening w domu lub na siłowni pokazujemy jeden ruch i sprzęt potrzebny do jego wykonania.
W opisie podajemy wskazówkę z zaakceptowanej instrukcji oraz adres [diecik.com](https://diecik.com/).
Każdy z 165 pionowych filmów ma osobny tytuł i opis na kanale [@Diecik](https://www.youtube.com/@Diecik/shorts).
Odbiorca może obejrzeć konkretne ćwiczenie bez przewijania całego zestawu.

## Źródła i decyzje z 29 grudnia 2026

- Bartosz zaakceptował filmy i opisy z partii 175–339 po poprawkach. Cytat „dobra akceptuej wszystkie”.
- Zakres publikacji określił słowami „wrzucic na youtube w formie reklamy z linkiem w opisie do diecika” i „Osobny Short dla każdego ćwiczenia z adresem w opisie”.
  Zgoda obejmuje publiczne Shorts na kanale Diecik. Nie obejmuje płatnej emisji ani innych platform.
- Źródło stanowią pliki `{nr}-kolor.mp4` z folderu `output/diecik-katalog-rozszerzenie/filmy`.
  Publikujemy zaakceptowany materiał z oznaczeniem Diecika i kolorami, bez dogrywania muzyki, lektora, ujęć aplikacji i nowych napisów.
  Przed publikacją oznaczamy realistyczny obraz jako treść syntetyczną. Materiał jest skierowany do ogólnej publiczności.
- Stosujemy tytuł z nazwą ćwiczenia i marką. Opis łączy streszczenie, jedną wskazówkę oraz zaproszenie do ułożenia własnego treningu.
  [YouTube wyświetla adresy z opisów Shorts jako tekst](https://support.google.com/youtube/answer/13748639?hl=pl).
  Nie prosimy odbiorcy o kliknięcie. Nie przypisujemy kolorom wartości pomiarowych i nie obiecujemy wyniku zdrowotnego ani sportowego.
- [Strona Diecika](https://diecik.com/) przedstawia dobór ćwiczeń i planowanie serii, powtórzeń i obciążenia.
  W projekcie WWW potwierdzają to `src/pages/Home.tsx` i `src/features/training-generator/components/TrainingManualBuilder.tsx`.
  Nie składamy deklaracji o cenie ani dostępności konkretnej funkcji bez abonamentu.
- [Fitify w polskim App Store](https://apps.apple.com/pl/app/fitify-home-workout-ai-coach/id1463386686) prezentuje płatne warianty, m.in. 42,99 zł miesięcznie oraz 309,99 zł rocznie.
  Nie używamy porównań cenowych w filmach. Biblioteka reklam Meta zablokowała odczyt, więc nie wyciągamy wniosków o emitowanych tam reklamach.
  Podstawą tej serii są rzeczywiste ćwiczenia dostępne w Dieciku. Kompilację odrzuciliśmy po wyborze formatu przez Bartosza.

## Kontrola i publikacja

W repozytorium marketingowym można powtórzyć kontrolę materiałów z folderu recenzenckiego.

```bash
./reklama shorts 2026-12-29-atlas-cwiczen-shorts --z ../output/diecik-katalog-rozszerzenie/filmy --sprawdz
```

Plik `kampania.json` zawiera zatwierdzone sumy plików, tytuły i opisy do publikacji.
W `manifest.json` zapisujemy wynik kontroli technicznej i akceptację źródłowych MP4. Status paczki nie określa liczby opublikowanych filmów. W folderze `DO_OBEJRZENIA` repozytorium marketingowego są wyłącznie filmy.
Bieżącą listę tytułów i publiczne adresy przechowujemy w [publikacje.csv](publikacje.csv). Status „publiczny” wymaga potwierdzenia z YouTube Studio.
„Oczekuje” oznacza brak potwierdzonej publikacji. Przed wznowieniem po przerwie sprawdzamy na kanale także wersje robocze.
[Limity dzienne zależą od dostępnych funkcji kanału](https://support.google.com/youtube/answer/9890437?hl=pl).
Nie przechowujemy danych użytych do weryfikacji konta.
