# Poseky, web

Jednostránkový web firmy Poseky (Vojtěch Pokorný a Daniel Sekyra): sekání trávy, živé ploty, závlahy, úklid listí a výsadba v Praze a Ústí nad Labem.

Čisté HTML, CSS a JavaScript bez knihoven a bez buildu. Stačí nahrát soubory na jakýkoli hosting.

## Soubory

- `index.html` obsah stránky
- `styles.css` vzhled, barvy a písma jsou nahoře jako proměnné (design tokeny)
- `script.js` úvodní animace (sekačka při scrollování „rozepíná“ trávník jako zip a pak odjede), navigace se zvýrazněním sekce, mobilní menu a sekce služeb, kde sekačka sleduje kurzor nebo scroll a seká pruh
- `favicon.svg`, `assets/` logo, ikona a obrázek pro sdílení
- `assets/logo.svg` celé logo, nápis „poseky“ je převedený na křivky, takže nezávisí na písmu
- `assets/fonts/` písma Bricolage Grotesque (nadpisy) a Archivo (texty) uložená přímo na webu, s českými znaky. Licence SIL Open Font License je přiložená.

## Co je potřeba doplnit

Všechno v hranatých závorkách v `index.html`:

- telefon (`tel:` odkaz i zobrazený text) a e-mail
- fotky a pár vět o Vojtěchovi a Danielovi
- další zakázky v sekci „Naše zahrady“ (fotky v `assets/zahrady/`, posuvník před a po funguje pro jakoukoli dvojici fotek ze stejného místa)

Fotky ukládej do `assets/` jako `.webp` nebo `.jpg` a zástupné bloky (`<div class="ph ...">`) nahraď za `<img src="assets/..." alt="..." loading="lazy" width="..." height="...">`.

Až bude doména, doplň ji do `og:image` jako celou adresu (např. `https://poseky.cz/assets/og-image.png`).

## Spuštění na GitHub Pages

Settings → Pages → Deploy from a branch → `main`, složka `/ (root)`.

## Přístupnost

Kdo má v systému vypnuté animace, uvidí rovnou výsledný stav bez pohybu. Bez JavaScriptu se stránka zobrazí také, jen bez animace.
