# System rezerwacji sal

Aplikacja w React + TypeScript + Vite do zarządzania wydarzeniami w salach: repertuar, kalendarz dostępności, rezerwacja miejsc i sprzedaż biletów. Dane przechowuje json-server w pliku `db.json`.

## Uruchomienie

```bash
npm install
npm run db
npm run dev
```

`npm run db` uruchamia json-server na porcie 3000. Adres API jest ustawiony w `.env` jako `VITE_DB_URL`.

## Konta testowe

| Login   | Hasło   | Rola    |
|---------|---------|---------|
| admin   | admin   | admin   |
| manager | manager | manager |
| user    | user    | user    |

## Struktura `src/`

```
api/          komunikacja z json-serverem (request)
lib/          logika bez Reacta: daty, dostępność terminów, ceny, sesja, pliki
components/   komponenty współdzielone: Nav, EventCard, SeatPlan, TimeSelect
pages/        strony podpięte w routerze
  admin/      panel administratora i zatwierdzanie wydarzeń
  auth/       logowanie
  manager/    panel managera, koszyk, sprzedaż, ceny miejsc
  Calendar/   kalendarz z własnym arkuszem stylów
types/        typy danych z db.json
styles/       style globalne i palety kolorów
```
