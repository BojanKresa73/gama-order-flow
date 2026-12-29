# Roadmap

- [x] Ispraviti otvaranje „Svi nalozi“ bez menjanja poslovnih podataka; provereno sa stvarnim nalozima
- [x] Vratiti minimume 10/20 EUR po stavci u brzom kalkulatoru prema pravilu sa gamaunited.rs; provereno na stvarnoj foliji i Forex ploči

- [x] Naći uzrok usporenja (zaostali newsletter cron zadatak, svaki minut od 24.08.)
- [x] Ugasiti zaostali cron zadatak `newsletter_9113711d`
- [x] Isključiti HIBP proveru lozinke (tajmauti od 10s pri prijavi -> 504)
- [x] Očistiti `cron.job_run_details` (210 MB)
- [ ] `net._http_response` (272 MB bloat) — blokiran lock-om pg_net workera, ne utiče na performanse
- [ ] Sistem zaštite: dnevno automatsko čišćenje logova + auto-gašenje newsletter cron zadataka kada je kampanja završena
- [x] Promeniti ime AI agenta u Natalija (stranica, putanja /natalija, dugme, serverska funkcija `natalija`)
- [x] Dijagnostika kupaca, dobavljača, 120 dokumenata, dobiti 2026, banaka (izveštaj 12.10.2026)
- [x] Ispravljen zbir konta 204/435 i povezivanje ulaznih dokumenata (120 → 66 spornih)
- [x] Izveštaj za knjigovođu (PDF/Excel), označavanje razjašnjenih pitanja, provera zbirova, pristupa i prikaza
- [ ] Knjigovođa odgovara na pitanja: stari dugovi kupaca 4,80 mil., 7 dobavljača 0,39 mil., 66 dokumenata, prelazni računi, amortizacija 2026
- [ ] Usaglašavanje banaka — čeka izvode na isti datum
- [x] Ispravka obračuna: kartice Usaglašavanje, Banke, provera dobiti; Natalija koristi iste funkcije; testovi
- [x] Ažurnost knjigovodstva i izvoda, objašnjenje stanja banke i glavne knjige
- [ ] Upis poslednjih izvoda iz banke (Natalija)
- [ ] Objavljivanje – čeka odluku vlasnika

- [x] Krajnji klijent: unos/izmena, detalji, lista, otpremnica i Excel, bez novog Minimax izvoza
- [x] Probni bilten samo Bojanu (1 poruka, status sent)
- [x] Bilten Brand Box Account Manager timu i vlasniku Bojanu, uz Zorana u CC — 10 poslato, 0 neuspešnih

- [x] Ulepšati bilten, navesti Saru Lango (Account Executive), poslati novu probu samo Bojanu — potvrđeno 1 uspešno slanje
