import { test } from 'node:test';
import assert from 'node:assert/strict';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { REPO, ffmpeg, sha256, uruchom, zapiszJson } from '../src/wspolne.mjs';
import { akceptujShorts, przygotujShorts, sprawdzShort, wystawShorts, zweryfikujListe } from '../src/shorts.mjs';

const link = 'https://diecik.com/';
const film = { plik: '001-kolor.mp4', sha256: 'a'.repeat(64), tytul: 'Przysiad | Diecik', opis: 'Przysiad\n' + link };
const drugi = { plik: '002-kolor.mp4', sha256: 'b'.repeat(64), tytul: 'Wykrok | Diecik', opis: 'Wykrok\n' + link };
const kampania = { typ: 'shorts', kanal: '@Diecik', link, shorts: [film],
  dowody: [{ twierdzenie: 'Próba lokalna', repo: path.basename(REPO), plik: 'narzedzie/reklama.mjs' }] };

test('Shorts wymagają właściwego kanału, bezpiecznej nazwy i dokładnego adresu w każdym opisie', () => {
  zweryfikujListe(kampania);
  for (const zla of [{ kanal: '@inny' }, { link: 'https://diecik.com.example.test/' }, { shorts: [] }]) {
    assert.throws(() => zweryfikujListe({ ...kampania, ...zla }));
  }
  for (const zly of [{ plik: '../film.mp4' }, { plik: 'film.mov' }, { sha256: 'a' }, { tytul: 'a'.repeat(101) },
    { tytul: '<tytuł>' }, { opis: link + 'inny' }, { opis: 'nie ma linku' }, { opis: 'x'.repeat(5000) + ' ' + link }]) {
    assert.throws(() => zweryfikujListe({ ...kampania, shorts: [{ ...film, ...zly }] }));
  }
});

test('nie powielamy plików, materiałów, tytułów ani opisów', () => {
  zweryfikujListe({ ...kampania, shorts: [film, drugi] });
  for (const pole of ['plik', 'sha256', 'tytul', 'opis']) {
    assert.throws(() => zweryfikujListe({ ...kampania, shorts: [film, { ...drugi, [pole]: film[pole] }] }), /Powtórzona/);
  }
});

async function dane(t) {
  const katalog = await fsp.mkdtemp(path.join(os.tmpdir(), 'diecik-shorts-test-'));
  t.after(() => fsp.rm(katalog, { recursive: true, force: true }));
  const podglad = path.join(katalog, 'podglad-testu');
  const zrodlo = path.join(katalog, film.plik);
  const cel = path.join(katalog, 'DO_WGRANIA', film.plik);
  const zapis = path.join(katalog, 'kampania.json');
  const manifest = path.join(katalog, 'manifest.json');
  const generuj = async (size) => {
    await uruchom(ffmpeg(), ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=blue:s=' + size + ':d=0.2',
      '-an', '-vcodec', 'libx264', '-pix_fmt', 'yuv420p', zrodlo]);
    const wpis = { ...film, sha256: sha256(await fsp.readFile(zrodlo)) };
    await zapiszJson(zapis, { ...kampania, shorts: [wpis] });
    return wpis;
  };
  return { katalog, podglad, zrodlo, cel, zapis, manifest, generuj };
}

test('sprawdzanie sum, proporcji i symlinków odbywa się przed przygotowaniem paczki', async (t) => {
  const { katalog, zrodlo, generuj } = await dane(t);
  const poziomy = await generuj('96x54');
  await assert.rejects(sprawdzShort(poziomy, katalog), /wymagań/);
  await assert.rejects(sprawdzShort(film, katalog), /różni/);
  await fsp.symlink(zrodlo, path.join(katalog, drugi.plik));
  await assert.rejects(sprawdzShort({ ...poziomy, plik: drugi.plik }, katalog), /różni/);
});

test('kontrola jest tylko do odczytu, wznowienie nie zmienia MP4, a akceptacja blokuje podmianę', async (t) => {
  const { katalog, podglad, zrodlo, cel, generuj, manifest, zapis } = await dane(t);
  const wpis = await generuj('54x96');
  await przygotujShorts(katalog, katalog, true, podglad);
  await assert.rejects(fsp.access(manifest), { code: 'ENOENT' });
  await assert.rejects(fsp.access(podglad), { code: 'ENOENT' });
  await fsp.mkdir(path.dirname(cel));
  await fsp.copyFile(zrodlo, cel);
  const stat = await fsp.stat(cel);
  await przygotujShorts(katalog, katalog, false, podglad);
  assert.equal((await fsp.stat(cel)).mtimeMs, stat.mtimeMs);
  assert.equal(sha256(await fsp.readFile(path.join(podglad, film.plik))), wpis.sha256);
  await assert.rejects(akceptujShorts(katalog, '  '), /cytat/);
  await akceptujShorts(katalog, 'Zatwierdzam test');
  const m = JSON.parse(await fsp.readFile(manifest, 'utf8'));
  assert.equal(m.status, 'ZAAKCEPTOWANE');
  assert.equal(m.akceptacja.cytat, 'Zatwierdzam test');
  await assert.rejects(akceptujShorts(katalog, 'Drugi raz'), /tylko sprawdzoną/);
  await assert.rejects(przygotujShorts(katalog, katalog, false, podglad), /już istnieje/);
  await zapiszJson(zapis, { ...kampania, shorts: [{ ...wpis, tytul: 'Zamiana' }] });
  await assert.rejects(wystawShorts(katalog, podglad), /Manifest/);
  await zapiszJson(zapis, { ...kampania, shorts: [wpis] });
  assert.equal(await wystawShorts(katalog, podglad), 1);
  await fsp.writeFile(cel, 'zamieniony');
  await assert.rejects(przygotujShorts(katalog, katalog, true, podglad), /zmieniony/);
  assert.equal(sha256(await fsp.readFile(path.join(podglad, film.plik))), wpis.sha256);
});
