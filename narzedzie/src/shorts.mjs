import fsp from 'node:fs/promises';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { Blad, PRODUKT, czytajJson, ffprobe, sha256, uruchom, zapiszJson } from './wspolne.mjs';
import { wystawDoObejrzenia } from './paczka.mjs';

/** Gotowe materiały z zatwierdzonymi sumami. Bez transkodowania i bez dostępu do kanału. */
export function zweryfikujListe({ typ, kanal, link, shorts }) {
  if (typ !== 'shorts' || kanal !== '@Diecik' || !Array.isArray(shorts) || !shorts.length || !/^https:\/\/diecik\.com\/[^\s<>]*$/.test(link)) {
    throw new Blad('Wymagana kampania shorts z listą filmów i adresem Diecika.');
  }
  const unikalne = ['plik', 'sha256', 'tytul', 'opis'];
  for (const film of shorts) {
    if (unikalne.some((pole) => typeof film?.[pole] !== 'string' || !film[pole].trim())
      || !/^[\p{L}\p{N}_ -]+\.mp4$/u.test(film.plik) || !/^[a-f0-9]{64}$/.test(film.sha256)
      || film.tytul.length > 100 || film.opis.length > 5000 || /[<>\r\n]/.test(film.tytul)
      || /[<>]/.test(film.opis) || !film.opis.split(/\s+/).includes(link)) {
      throw new Blad(`Sprawdź tytuł, opis, adres i źródło filmu ${film?.plik}.`);
    }
  }
  for (const pole of unikalne) {
    if (new Set(shorts.map((film) => film[pole].trim().toLowerCase())).size !== shorts.length) {
      throw new Blad(`Powtórzona wartość pola ${pole}.`);
    }
  }
}

export async function sprawdzShort(film, folder) {
  const plik = path.join(folder, film.plik);
  if (!(await fsp.lstat(plik)).isFile() || sha256(await fsp.readFile(plik)) !== film.sha256) {
    throw new Blad(`Źródło różni się od zatwierdzonego filmu ${film.plik}.`);
  }
  const { tekst } = await uruchom(ffprobe(), ['-v', 'error', '-show_streams', '-of', 'json', plik]);
  const wideo = JSON.parse(tekst).streams.filter((s) => s.codec_type === 'video');
  const { width, height, duration, codec_name } = wideo[0] ?? {};
  if (wideo.length !== 1 || codec_name !== 'h264' || !(width > 0 && height >= width && duration > 0 && duration <= 180)) {
    throw new Blad(`Film ${film.plik} nie spełnia wymagań paczki Shorts.`);
  }
  return { nazwa: film.plik, sha256: film.sha256, szerokosc: width, wysokosc: height, sekundy: Number(duration) };
}

async function definicja(katalog) {
  const k = await czytajJson(path.join(katalog, 'kampania.json'));
  zweryfikujListe(k);
  if (!k.dowody?.length) throw new Blad('Brak dowodów na twierdzenia kampanii.');
  for (const d of k.dowody) {
    const plik = path.resolve(PRODUKT, d.repo, d.plik);
    if (!d.twierdzenie?.trim() || !plik.startsWith(PRODUKT + path.sep) || !(await fsp.lstat(plik)).isFile()) {
      throw new Blad('Brak poprawnego źródła twierdzenia o produkcie.');
    }
  }
  return k;
}

async function sprawdzKopie(cel, oczekiwane, pelna) {
  if (!(await fsp.lstat(cel)).isDirectory()) throw new Blad('DO_WGRANIA musi być zwykłym katalogiem.');
  const wpisy = await fsp.readdir(cel, { withFileTypes: true });
  const sumy = new Map(oczekiwane.map(({ nazwa, sha256 }) => [nazwa, sha256]));
  for (const wpis of wpisy) {
    if (!wpis.isFile() || !sumy.has(wpis.name) ||
        sha256(await fsp.readFile(path.join(cel, wpis.name))) !== sumy.get(wpis.name)) {
      throw new Blad(`Nieoczekiwany lub zmieniony plik w DO_WGRANIA – ${wpis.name}.`);
    }
  }
  if (pelna && wpisy.length !== oczekiwane.length) throw new Blad('Niepełny zestaw w DO_WGRANIA.');
  return new Set(wpisy.map((wpis) => wpis.name));
}

async function sprawdzPaczke(katalog, k, zweryfikowane) {
  const plik = path.join(katalog, 'manifest.json');
  if (!(await fsp.lstat(plik)).isFile()) throw new Blad('Nieprawidłowy manifest.');
  const m = await czytajJson(plik);
  const przypisanie = (lista) => lista.map(({ nazwa, sha256 }) => [nazwa, sha256]);
  if (m.kanal !== k.kanal || m.liczba !== k.shorts.length || !Array.isArray(m.pliki) ||
      !isDeepStrictEqual(przypisanie(m.pliki), k.shorts.map((film) => [film.plik, film.sha256])) ||
      (zweryfikowane && !isDeepStrictEqual(m.pliki, zweryfikowane)) ||
      m.definicja !== sha256(JSON.stringify(k))) {
    throw new Blad('Manifest nie odpowiada definicji kampanii lub filmom.');
  }
  await sprawdzKopie(path.join(katalog, 'DO_WGRANIA'), m.pliki, true);
  return m;
}

export async function przygotujShorts(katalog, folder, tylkoKontrola, podglad) {
  if (typeof folder !== 'string' || !folder) throw new Blad('Podaj katalog z gotowymi MP4 przez --z.');
  const k = await definicja(katalog);
  const istnieje = (await fsp.readdir(katalog)).includes('manifest.json');
  if (istnieje && !tylkoKontrola) throw new Blad('Paczka już istnieje. Do ponownego sprawdzenia użyj --sprawdz.');
  const pliki = [];
  for (const film of k.shorts) pliki.push(await sprawdzShort(film, folder));
  if (istnieje) await sprawdzPaczke(katalog, k, pliki);
  if (!tylkoKontrola) {
    const cel = path.join(katalog, 'DO_WGRANIA');
    await fsp.mkdir(cel, { recursive: true });
    // Po przerwaniu kopiowania można dokończyć paczkę bez nadpisywania gotowych plików.
    const gotowe = await sprawdzKopie(cel, pliki, false);
    for (const p of pliki) {
      if (gotowe.has(p.nazwa)) continue;
      const buf = await fsp.readFile(path.join(folder, p.nazwa));
      if (sha256(buf) !== p.sha256) throw new Blad(`Zmieniono źródło ${p.nazwa} podczas kopiowania.`);
      await fsp.writeFile(path.join(cel, p.nazwa), buf, { flag: 'wx' });
    }
    await sprawdzKopie(cel, pliki, true);
    await wystawDoObejrzenia({ katalog }, pliki, podglad);
    await zapiszJson(path.join(katalog, 'manifest.json'), {
      status: 'SPRAWDZONE', kanal: k.kanal, liczba: pliki.length, pliki, definicja: sha256(JSON.stringify(k)),
    });
  }
  console.log(`Kontrola filmów, tytułów i opisów zakończona (${pliki.length}/${k.shorts.length}).`);
}

export async function akceptujShorts(katalog, cytat) {
  if (!cytat?.trim()) throw new Blad('Podaj cytat z akceptacją Bartosza.');
  const k = await definicja(katalog);
  const m = await sprawdzPaczke(katalog, k);
  if (m.status !== 'SPRAWDZONE') throw new Blad('Można zaakceptować tylko sprawdzoną paczkę Shorts.');
  await zapiszJson(path.join(katalog, 'manifest.json'), {
    ...m, status: 'ZAAKCEPTOWANE',
    akceptacja: { zakres: 'Filmy źródłowe MP4', data: new Date().toISOString(), cytat },
  });
}

export async function wystawShorts(katalog, podglad) {
  const m = await sprawdzPaczke(katalog, await definicja(katalog));
  if (!['SPRAWDZONE', 'ZAAKCEPTOWANE'].includes(m.status)) throw new Blad('Ta paczka nie jest gotowa do obejrzenia.');
  return wystawDoObejrzenia({ katalog }, m.pliki, podglad);
}
