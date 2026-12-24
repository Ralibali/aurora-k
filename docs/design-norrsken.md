# Aurora Transports utseende

Gäller från 24 december 2026 och ersätter utseendet i `juice-transport-experience.md`. Flöden, texter och datahantering i det dokumentet gäller fortfarande.

- **Himlen.** De publika sidorna, inloggningen och bokningen ligger på en mörkblå himmel med gröna och blå toner. Arbetsytan och förarvyn följer användarens ljusa eller mörka läge.
- **En färg per steg.** Gult är en förfrågan eller en körning utan förare. Blått är planerat, grönt är på väg och violett är klart. Färgerna är desamma i bilderna, nyckeltalen, kalendern och statusmärkena. Texten säger alltid samma sak som färgen.
- **Pärlor.** Körplanen på startsidan visar en rad per förare. En pärla är en halvtimme.
- **Typsnitt.** Figtree för text och Doto för stora siffror. Båda ligger i `public/fonts` och laddas från den egna domänen.
- **Knappar.** Vit knapp för huvudvalet på mörk botten, mörkblå på ljus.

Färger, ytor och publika komponenter finns i `src/home-design.css`. Arbetsytans färger finns i `src/index.css`.

Skärmbilderna i `public/images` kommer från testdatan i `e2e/dispatch-fixture.ts`.

![Startsidan i mobilen](ux/norrsken/startsida-mobil.jpg)
