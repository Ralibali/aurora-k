# Aurora Transports utseende

Gäller från 24 december 2026 och ersätter utseendet i `juice-transport-experience.md`. Flöden, texter och datahantering i det dokumentet gäller fortfarande.

- **Himlen.** De publika sidorna, inloggningen och bokningen ligger på en mörkblå himmel med gröna och blå toner.
- **Ljust eller mörkt.** Arbetsytan, förarvyn och kundportalen följer användarens val. `src/lib/workspace-path.ts` listar adresserna. Listan styr också väntebilden och felsidan. Alla andra sidor är mörka.
- **En färg per steg.** Gult är en förfrågan eller en körning utan förare. Blått är planerat, grönt är på väg och violett är klart. Färgerna är desamma i bilderna, nyckeltalen, kalendern, kartan och statusmärkena. Texten säger alltid samma sak som färgen.
- **Färgernas namn i koden.** `warning`, `info`, `success` och `bill`, i samma ordning som ovan. Använd dem genom `Badge`, `admin-status` och `--chart-*`. Skriv inga egna färger i sidorna.
- **Pärlor.** Körplanen på startsidan visar en rad per förare. En pärla är en halvtimme.
- **Siffror.** Stora tal har klassen `dot-figure` eller `admin-kpi-value`. Lägg enheten i ett `span`, så visas den i vanlig text.
- **Typsnitt.** Figtree för text och Doto för stora siffror. Båda ligger i `public/fonts` och laddas från den egna domänen.
- **Knappar.** Vit knapp för huvudvalet på mörk botten, mörkblå på ljus.
- **Rubriker.** Bara ord med minst 24 bokstäver får delas på de publika sidorna.

## Bredder

- Från 1024 px visar arbetsytan sidomenyn. Under det ligger menyn i en rad längst ned, så att innehållet får hela bredden.
- Under 768 px blir varje tabellrad ett kort med etiketter. Datum och belopp delas aldrig på två rader i en tabell.
- Titta på en ändrad sida i 320, 390, 820, 1024, 1280 och 1440 px, i ljust och mörkt läge, med och utan data.

## Var koden finns

Färger, ytor och publika komponenter finns i `src/home-design.css`. Arbetsytans färger finns i `src/index.css` och dess mått i `src/styles/admin-geist.css`.

Skärmbilderna i `public/images` kommer från testdatan i `e2e/dispatch-fixture.ts`.

![Startsidan i mobilen](ux/norrsken/startsida-mobil.jpg)
