/* Kalendarz świata: święta w Nowym Jorku liczone z zasad oraz prawdziwe wydarzenia od września 1921 do końca 1922.
   Same fakty historyczne opisane własnymi słowami, bez treści kampanii. Daty sprawdzone głównie w Wikipedii
   (strony miesięcy i hasła), otwarcie grobowca w dzienniku wykopalisk Griffith Institute. */
window.CZAS = (() => {
  const t = (r, m, d) => new Date(Date.UTC(r, m - 1, d)).toISOString().slice(0, 10);
  /* n-ty dzień tygodnia w miesiącu (0 = niedziela), n = 0 oznacza ostatni. */
  const nty = (r, m, dz, n) => { if (!n) { const o = new Date(Date.UTC(r, m, 0)); return t(r, m, o.getUTCDate() - (o.getUTCDay() - dz + 7) % 7); } const p = new Date(Date.UTC(r, m - 1, 1)).getUTCDay(); return t(r, m, 1 + (dz - p + 7) % 7 + 7 * (n - 1)); };
  /* Wielkanoc w kalendarzu gregoriańskim (algorytm Meeusa). */
  const wielkanoc = r => { const a = r % 19, b = Math.floor(r / 100), c = r % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), q = h + l - 7 * m + 114; return [Math.floor(q / 31), q % 31 + 1]; };
  /* [dzień, nazwa, opis, wolne]. Wolne = święto ustawowe w stanie Nowy Jork. */
  const swieta = r => { const [wm, wd] = wielkanoc(r), po = +nty(r, 11, 1, 1).slice(8); return [
    [t(r, 1, 1), 'Nowy Rok', 'Zamknięte urzędy, banki i większość sklepów.', 1],
    [t(r, 2, 12), 'Urodziny Lincolna', 'Święto stanowe, uroczystości w szkołach i klubach.', 1],
    [t(r, 2, 14), 'Walentynki', 'Kartki i słodycze, zwykły dzień pracy.'],
    [t(r, 2, 22), 'Urodziny Waszyngtona', 'Flagi, przemówienia, wolne w całym kraju.', 1],
    [t(r, 3, 17), 'Dzień Świętego Patryka', 'Irlandzka parada na Piątej Alei. Zwykły dzień pracy.'],
    [t(r, wm, wd - 2), 'Wielki Piątek', 'Nabożeństwa w kościołach.'],
    [t(r, wm, wd), 'Wielkanoc', 'Po nabożeństwach spacer w nowych strojach Piątą Aleją.'],
    [t(r, 4, 1), 'Prima aprilis', 'Żarty i psikusy.'],
    [t(r, 5, 1), 'Święto robotników', 'Wiece i pochody robotników. Część nowojorczyków przeprowadza się dziś według starego zwyczaju, choć główną datą staje się 1 października.'],
    [nty(r, 5, 0, 2), 'Dzień Matki', 'Druga niedziela maja, święto ogłoszone w 1914 roku.'],
    [t(r, 5, 30), 'Dzień Dekoracji', 'Kwiaty na grobach poległych i parady weteranów. Dzisiejszy Memorial Day.', 1],
    [t(r, 6, 14), 'Dzień Flagi', 'Flagi na domach, zwykły dzień pracy.'],
    [t(r, 7, 4), 'Dzień Niepodległości', 'Parady, wiece i fajerwerki.', 1],
    [nty(r, 9, 1, 1), 'Święto Pracy', 'Pierwszy poniedziałek września, pochody związków. Umowny koniec lata.', 1],
    [t(r, 10, 12), 'Dzień Kolumba', 'Święto stanowe od 1909 roku, ważne dla Włochów z miasta.', 1],
    [t(r, 10, 31), 'Halloween', 'Przebrania, zabawy i psikusy na ulicach.'],
    [t(r, 11, po + 1), 'Dzień wyborów', 'Wtorek po pierwszym poniedziałku listopada. Wieczorem tłumy czekają na wyniki, w dzielnicach płoną ogniska.', 1],
    ...(r >= 1919 ? [[t(r, 11, 11), 'Dzień Zawieszenia Broni', 'Pamięć o końcu wojny w 1918 roku, uroczystości weteranów.' + (r === 1921 ? ' W tym roku prezydent ogłosił go dniem wolnym.' : ''), r === 1921]] : []),
    [t(r, 11, 25), 'Dzień Ewakuacji', 'Rocznica wyjścia Brytyjczyków z Nowego Jorku w 1783 roku. Pamiętają go już głównie towarzystwa patriotyczne.'],
    [nty(r, 11, 4, 0), 'Święto Dziękczynienia', 'Ostatni czwartek listopada. Nowojorskie dzieci przebierają się w łachmany i zbierają od przechodniów drobne i słodycze.', 1],
    [t(r, 12, 24), 'Wigilia', 'Ostatnie zakupy, wieczorem nabożeństwa.'],
    [t(r, 12, 25), 'Boże Narodzenie', 'Prawie wszystko zamknięte.', 1],
    [t(r, 12, 31), 'Sylwester', 'Tłum na Times Square, o północy opada świetlna kula.'],
  ].map(([d, n, o, w]) => ({ d, n, o, w: !!w })); };
  /* Obszar: n = Nowy Jork i okolica, u = reszta Ameryki, s = świat. */
  const historia = `
1921-09-01|s|Londyn|Radni idą do więzienia|Aresztowania radnych biednej dzielnicy Poplar, którzy odmówili ściągania podatków.
1921-09-03|u|Blair Mountain, Wirginia Zachodnia|Koniec bitwy górników|Wojsko federalne przerywa wielodniową walkę tysięcy uzbrojonych górników z siłami szeryfa.
1921-09-06|n|Nowy Jork|Gazeta ujawnia tajemnice Klanu|„New York World” zaczyna trzytygodniowy cykl o Ku Klux Klanie.
1921-09-07|u|Blaine, granica z Kanadą|Otwarcie Łuku Pokoju|Uroczystość na stulecie pokoju między Stanami a Kanadą.
1921-09-10|n|Port w Nowym Jorku|Strzelanina na greckim liniowcu|Agenci szukający narkotyków wchodzą na „King Alexander”. Ranni i ponad 300 zatrzymanych.
1921-09-10|u|San Antonio, Teksas|Wielka powódź|Woda zalewa śródmieście. W całym Teksasie ginie ponad 200 osób.
1921-09-11|u|Chester, Pensylwania|Zawala się kładka|Ludzie tłoczą się, by zobaczyć akcję ratunkową na rzece. Giną 34 osoby.
1921-09-12|u|San Francisco|„Fatty” Arbuckle w areszcie|Gazety piszą o aresztowaniu. Gwiazdor komedii podejrzany o śmierć aktorki Virginii Rappe. Największy skandal Hollywood.
1921-09-13|u|Wichita, Kansas|Otwarcie White Castle|Pierwszy lokal późniejszej sieci z małymi hamburgerami.
1921-09-19|u|Springfield, Massachusetts|Rusza stacja radiowa WBZ|Jedna z pierwszych amerykańskich stacji z licencją na audycje dla wszystkich.
1921-09-21|s|Oppau, Niemcy|Wybuch fabryki nawozów|Eksploduje silos z tysiącami ton nawozu. Ponad 500 zabitych, miasto w gruzach.
1921-10-01|n|Nowy Jork|Strajk dokerów|Robotnicy portowi przerywają pracę.
1921-10-01|u|Elsinore, Utah|Trzęsienie ziemi|Kolejny silny wstrząs w ciągu kilku dni uszkadza domy.
1921-10-04|n|Long Branch, New Jersey|Śmierć lotniczki kaskaderki|Madeline Davis ginie, próbując przejść z pędzącego samochodu do samolotu.
1921-10-04|s|Londyn|Zamieszki bezrobotnych|Starcia pochodu z policją.
1921-10-05|n|Polo Grounds, Manhattan|Początek World Series|Giants grają z Yankees. Pierwsze finały baseballu relacjonowane przez radio.
1921-10-05|s|Paryż|Zderzenie pociągów w tunelu|Pożar w ciemności, 33 zabitych.
1921-10-06|n|Nowy Jork|Premiera „Bombo”|Broadwayowska rewia z Alem Jolsonem.
1921-10-08|u|Pittsburgh, Pensylwania|Pierwszy mecz futbolu w radiu|Stacja KDKA nadaje relację na żywo z Forbes Field.
1921-10-11|s|Londyn|Rozmowy o Irlandii|Rząd brytyjski zaczyna rokowania z irlandzkimi delegatami.
1921-10-13|n|Polo Grounds, Manhattan|Giants mistrzami|Wygrywają z Yankees 1:0 i całe finały 5:3.
1921-10-16|n|Buffalo, stan Nowy Jork|Babe Ruth łamie zakaz|Gra w pokazowym meczu, za co grozi mu zawieszenie.
1921-10-19|s|Lizbona|Krwawa noc|Zbuntowani żołnierze i marynarze mordują premiera i kilku polityków.
1921-10-19|s|Paryż|Bomba w przesyłce|Paczka wybucha w domu ambasadora Stanów Zjednoczonych.
1921-10-21|u|Los Angeles|Premiera „Szejka”|Film, który robi z Rudolpha Valentina bożyszcze.
1921-10-23|s|Budaörs, Węgry|Klęska byłego cesarza|Wojska rządowe zatrzymują pod Budapesztem próbę powrotu Karola Habsburga na tron.
1921-10-24|n|Nowy Jork|Napad na ciężarówkę pocztową|Banda Geralda Chapmana zabiera gotówkę i papiery warte ponad 2 miliony dolarów.
1921-10-25|n|Nowy Jork|Umiera Bat Masterson|Dawny szeryf z Dzikiego Zachodu, teraz dziennikarz sportowy, umiera przy redakcyjnym biurku.
1921-10-25|u|Zatoka Tampa, Floryda|Huragan|Silny sztorm zalewa miasta nad zatoką.
1921-10-26|u|Chicago|Otwarcie Chicago Theatre|Ogromny, bogato zdobiony pałac kinowy.
1921-10-31|u|Saint Louis|Zabójstwo Williama Egana|Szef gangu Egan’s Rats zastrzelony przed swoim barem.
1921-11-01|u|Kansas City|Zjazd Legionu Amerykańskiego|Wielkie spotkanie weteranów i początek budowy pomnika wojny.
1921-11-03|n|Weehawken, New Jersey|Wielki pożar nabrzeży|Płoną doki i tory kolejowe naprzeciw Manhattanu.
1921-11-04|s|Tokio|Zabójstwo premiera Japonii|Hara Takashi zasztyletowany na dworcu.
1921-11-05|n|Rocky Point, Long Island|Najsilniejsza radiostacja świata|Otwarcie ogromnego zespołu anten do łączności przez ocean.
1921-11-08|n|Nowy Jork|Wybory burmistrza|John Hylan wygrywa ponownie, dostaje ponad 64 procent głosów.
1921-11-09|s|Rzym|Powstaje partia Mussoliniego|Faszyści tworzą partię, robotnicy odpowiadają strajkiem.
1921-11-11|u|Arlington pod Waszyngtonem|Pogrzeb Nieznanego Żołnierza|Przemawia prezydent Harding. Głos płynie linią telefoniczną do głośników w Nowym Jorku i San Francisco.
1921-11-12|u|Waszyngton|Konferencja rozbrojeniowa|Mocarstwa zaczynają rozmowy o ograniczeniu flot.
1921-11-13|n|Town Hall, Manhattan|Aresztowanie Margaret Sanger|Policja przerywa spotkanie o kontroli urodzeń.
1921-11-14|n|Nowy Jork|Strajk szwaczek i krawców|Pracownicy odzieżowi nie zgadzają się na płacę od sztuki.
1921-11-14|s|Meksyk|Bomba w bazylice Guadalupe|Ładunek ukryty w kwiatach niszczy ołtarz, a obraz zostaje cały.
1921-11-20|s|Malabar, Indie|Tragedia w wagonie|Kilkudziesięciu uwięzionych powstańców dusi się w zamkniętym wagonie.
1921-11-26|s|Atlantyk, statek z Nowego Jorku do Hawany|Znika bohater wojenny|Pułkownik Charles Whittlesey, dowódca „Zaginionego Batalionu”, w nocy skacze ze statku.
1921-11-27|u|Bismarck, Dakota Północna|Marszałek Foch u Siuksów|Francuski dowódca spotyka się z wodzami i dostaje honorowe imię.
1921-11-27|n|Newark, New Jersey|Muzyka taneczna w radiu|Orkiestra Vincenta Lopeza zaczyna cotygodniowe audycje w stacji WJZ.
1921-11-30|s|Wersal|Wyrok na „Sinobrodego”|Henri Landru skazany za zabicie dziesięciu kobiet i chłopca.
1921-12-01|s|Wiedeń|Zamieszki głodowe|Tłum rozbija sklepy i hotele po podwyżkach cen.
1921-12-01|u|Hampton Roads, Wirginia|Pierwszy lot na helu|Sterowiec marynarki C-7 leci bez łatwopalnego wodoru.
1921-12-05|u|Woodmont pod Filadelfią|Katastrofa kolejowa|Zderzenie pociągów, ponad 20 zabitych.
1921-12-06|s|Londyn|Traktat o Irlandii|Powstanie Wolne Państwo Irlandzkie. Umowa dzieli samych Irlandczyków.
1921-12-07|u|Chicago|Zamieszki w rzeźniach|Strajk robotników kończy się strzałami i ofiarami.
1921-12-12|u|Franklin, Kansas|Marsz kobiet górników|Żony strajkujących przepędzają łamistrajków. Przyjeżdża Gwardia Narodowa.
1921-12-16|u|Chicago|Prokofiew gra nowy koncert|Prawykonanie III koncertu fortepianowego z kompozytorem przy fortepianie.
1921-12-24|u|Arkansas, Luizjana, Missisipi|Tornada w Wigilię|Giną 44 osoby.
1921-12-25|u|Atlanta, Georgia|Debs wychodzi z więzienia|Prezydent skraca karę przywódcy socjalistów.
1921-12-30|n|Mineola, Long Island|Rekord długości lotu|Stinson i Bertaud lądują po ponad 26 godzinach w mroźnym powietrzu.
1922-01-02|u|Pasadena, Kalifornia|Rose Bowl bez punktów|Mecz kończy się wynikiem 0:0.
1922-01-05|s|Południowa Georgia|Śmierć Shackletona|Badacz Antarktydy umiera na statku na początku nowej wyprawy.
1922-01-06|u|Filadelfia i Camden|Początek budowy mostu przez Delaware|Ma być jednym z największych na świecie.
1922-01-07|s|Dublin|Irlandia przyjmuje traktat|Niewielka większość, 64 do 57 głosów.
1922-01-09|n|Broadway|Premiera „Tego, którego biją po twarzy”|Ponura sztuka o cyrkowym klaunie.
1922-01-11|n|Nowy Jork|Premiera „Szalonych żon”|Głośny i bardzo drogi film Ericha von Stroheima.
1922-01-11|s|Toronto|Pierwszy zastrzyk insuliny|Dostaje go czternastoletni Leonard Thompson. Oczyszczony lek pomoże mu 23 stycznia.
1922-01-22|s|Rzym|Umiera papież Benedykt XV|Tłumy na placu Świętego Piotra, zaczynają się przygotowania do konklawe.
1922-01-28|u|Waszyngton|Zawala się dach kina Knickerbocker|Po ogromnej śnieżycy ginie prawie sto osób.
1922-02-01|u|Los Angeles|Zabójstwo reżysera|William Desmond Taylor znaleziony martwy w domu. Sprawa nigdy nie została wyjaśniona.
1922-02-02|s|Paryż|Ukazuje się „Ulisses”|Pierwszy egzemplarz powieści Joyce’a w witrynie księgarni.
1922-02-04|s|Chauri Chaura, Indie|Spalony posterunek|Tłum zabija 22 policjantów, a Gandhi przerywa swoją kampanię.
1922-02-06|s|Rzym|Wybór papieża Piusa XI|Konklawe wskazuje kardynała Achille Rattiego.
1922-02-06|u|Waszyngton|Traktat morski|Mocarstwa ograniczają liczbę pancerników.
1922-02-19|n|Newark, New Jersey|Przedstawienie na żywo w radiu|Stacja WJZ nadaje występ z udziałem publiczności.
1922-02-20|n|Broadway|„For Goodness Sake”|Premiera rewii z piosenkami Gershwina.
1922-02-21|u|Norfolk, Wirginia|Katastrofa sterowca „Roma”|Zahacza o linie wysokiego napięcia i płonie, giną 34 osoby.
1922-02-28|s|Kair|Niepodległość Egiptu|Wielka Brytania kończy protektorat, ale zachowuje duże wpływy.
1922-03-04|s|Berlin|Premiera „Nosferatu”|Pierwszy pokaz filmu o wampirze w sali przy ogrodzie zoologicznym.
1922-03-28|s|Afryka Północna i Atlantyk|Zaćmienie Słońca|Obrączkowe, najlepiej widoczne w Afryce.
1922-03-31|s|Hinterkaifeck, Bawaria|Morderstwo na farmie|Sześć zabitych osób. Sprawca nieznany do dziś, ciała znaleziono dopiero 4 kwietnia.
1922-04-01|u|Zagłębia węglowe|Strajk pół miliona górników|Kopalnie stają w 26 stanach.
1922-04-01|s|Madera|Śmierć ostatniego cesarza Austrii|Karol I umiera na wygnaniu.
1922-04-03|s|Moskwa|Stalin sekretarzem generalnym|Obejmuje nowe stanowisko w partii.
1922-04-09|n|Nowy Jork|Przyjeżdża Arthur Conan Doyle|Twórca Sherlocka Holmesa zaczyna cykl wykładów o duchach i życiu po śmierci.
1922-04-10|s|Genua|Konferencja 34 państw|Rozmowy o odbudowie Europy, po raz pierwszy z Rosją sowiecką.
1922-04-12|u|San Francisco|Uniewinnienie Arbuckle’a|Koniec trzeciego procesu, przysięgli przepraszają aktora.
1922-04-14|u|Waszyngton|Afera Teapot Dome|Prasa ujawnia tajną dzierżawę państwowych złóż ropy.
1922-04-16|s|Rapallo, Włochy|Umowa Niemiec z Rosją|Zaskoczenie dla uczestników konferencji w Genui.
1922-04-18|s|Monastir, Jugosławia|Wybuch składu amunicji|Ginie co najmniej 400 osób.
1922-04-27|u|Waszyngton|Odsłonięcie pomnika Granta|W setną rocznicę urodzin generała.
1922-05-05|n|Bronx|Rusza budowa stadionu Yankees|Źródła podają 5 albo 6 maja.
1922-05-06|u|Kirvin, Teksas|Lincz|Tłum pali żywcem trzech czarnych mężczyzn wyciągniętych z aresztu.
1922-05-14|u|Sedro-Woolley, Waszyngton|Ucieka cyrkowy słoń|Tusko demoluje miasteczko i okoliczne farmy.
1922-05-16|n|Port w Nowym Jorku|Pierwszy rejs „Majestica”|Przypływa największy liniowiec świata.
1922-05-20|s|Ujście kanału La Manche|Zatonięcie liniowca „Egypt”|Zderzenie we mgle, około stu ofiar. Na dnie zostaje ładunek złota.
1922-05-21|s|Mount Everest|Rekord wysokości|Mallory i towarzysze wchodzą powyżej 8100 metrów.
1922-05-23|n|Madison Square Garden|Krwawy bój bokserski|Harry Greb odbiera tytuł Gene’owi Tunneyowi.
1922-05-30|u|Waszyngton|Odsłonięcie pomnika Lincolna|Wielka uroczystość, publiczność podzielona według koloru skóry.
1922-05-30|u|Indianapolis|Wyścig 500 mil|Wygrywa Jimmy Murphy.
1922-06-07|s|Mount Everest|Lawina|Ginie siedmiu Szerpów, wyprawa wraca.
1922-06-11|n|Nowy Jork i okolica|Gwałtowna burza|Kilkadziesiąt ofiar, w Bronksie przewraca się diabelski młyn.
1922-06-11|n|Nowy Jork|„Nanuk z Północy” w kinach|Pełnometrażowy film dokumentalny o życiu Inuitów.
1922-06-14|u|Baltimore|Prezydent w radiu|Przemówienie Hardinga nadaje zwykła stacja.
1922-06-15|n|Arverne, Queens|Pożar nadmorskiej dzielnicy|Około 10 tysięcy ludzi traci dach nad głową.
1922-06-21|u|Herrin, Illinois|Masakra łamistrajków|Strajkujący górnicy zabijają około dwudziestu robotników kopalni.
1922-06-22|s|Londyn|Zabójstwo marszałka Wilsona|Zastrzelony przed domem przez dwóch członków IRA.
1922-06-24|s|Berlin|Zabójstwo ministra Rathenaua|Zamachowcy ostrzeliwują jego odkryty samochód.
1922-06-28|s|Dublin|Irlandzka wojna domowa|Wojsko rządowe ostrzeliwuje sądy Four Courts zajęte przez przeciwników traktatu.
1922-07-04|u|Gettysburg, Pensylwania|Pokazowa bitwa|Piechota morska ćwiczy z nowoczesną bronią na oczach 50 tysięcy widzów.
1922-07-14|s|Paryż|Zamach na prezydenta|Anarchista strzela podczas parady, ale chybia.
1922-07-14|n|Zoo w Bronksie|Żywy dziobak|Pierwszy pokazywany w Ameryce. Zdycha 1 września.
1922-07-25|n|Nowy Jork|Stacja WBAY|Radio, w którym każdy może wykupić czas na antenie.
1922-08-02|s|Shantou, Chiny|Tajfun|Zabija co najmniej 60 tysięcy ludzi.
1922-08-04|u|Cała Ameryka|Milkną telefony|Przez minutę na czas pogrzebu Alexandra Grahama Bella.
1922-08-05|u|Sulphur Springs, Missouri|Zderzenie pociągów|34 zabitych.
1922-08-08|u|Chicago|Louis Armstrong dołącza do Kinga Olivera|Pierwszy wieczór w Lincoln Gardens.
1922-08-14|s|Loch Maree, Szkocja|Zatruta wycieczka|Ośmioro gości hotelu umiera po kanapkach z pastą z kaczki.
1922-08-17|n|Nowy Jork|Naloty na lokale|Agenci prohibicji szukają piersiówek w restauracjach i klubach.
1922-08-22|s|Hrabstwo Cork, Irlandia|Ginie Michael Collins|Dowódca wojsk rządowych zastrzelony w zasadzce.
1922-08-24|u|Mer Rouge, Luizjana|Porwanie przez Klan|Zamaskowani ludzie zatrzymują samochody. Ciała dwóch ofiar znajdą się w jeziorze w grudniu.
1922-08-26|s|Kamczatka|Tonie krążownik „Niitaka”|Sztorm zabiera prawie 300 marynarzy.
1922-08-27|u|Jackson, Kalifornia|Pożar w kopalni złota Argonaut|47 górników uwięzionych pod ziemią. Ratownicy dotrą do nich 19 września, za późno.
1922-08-28|n|Nowy Jork|Pierwsza reklama w radiu|Stacja WEAF zachwala mieszkania w Jackson Heights w Queensie.
1922-08-31|u|Chicago|Aresztowanie Ala Capone|Po pijanemu powoduje wypadek i grozi bronią. Jeszcze mało kto go zna.
1922-09-09|s|Smyrna, Turcja|Turcy zajmują miasto|Greckie wojsko już odpłynęło, na nabrzeżu tysiące uchodźców.
1922-09-13|n|Mulberry Bend, Manhattan|Zamieszki o słomkowe kapelusze|Bandy młodych zrywają ludziom letnie kapelusze i depczą je. Bijatyki trwają osiem dni.
1922-09-13|s|Smyrna, Turcja|Wielki pożar|Płonie dzielnica ormiańska i grecka, ludzie uciekają do wody.
1922-09-14|n|Franklin Township koło New Brunswick, New Jersey|Morderstwo pastora i chórzystki|Zabici Edward Hall i Eleanor Mills. Ciała znalezione 16 września pod drzewem, wokół nich podarte listy.
1922-09-21|s|Ocean Indyjski i Australia|Całkowite zaćmienie Słońca|Astronomowie sprawdzają teorię Einsteina.
1922-10-02|n|Ellis Island|Zatrzymana Isadora Duncan|Tancerka i jej mąż, poeta Jesienin, czekają dobę na wpuszczenie do kraju.
1922-10-04|n|Polo Grounds, Manhattan|Początek World Series|Znów Giants i Yankees, relacja radiowa Grantlanda Rice’a.
1922-10-05|n|Polo Grounds, Manhattan|Przerwany mecz|Sędziowie kończą przy remisie z powodu ciemności, kibice są wściekli.
1922-10-08|n|Polo Grounds, Manhattan|Giants znów mistrzami|Wygrywają z Yankees bez porażki.
1922-10-14|u|Statki na wodach Stanów|Koniec alkoholu na pokładach|Wchodzą w życie przepisy, które obejmują też obce liniowce.
1922-10-23|n|Nowy Jork|Podpalona kamienica|W pożarze ginie 15 osób.
1922-10-28|s|Włochy|Marsz na Rzym|Faszyści zajmują miasta i ruszają na stolicę. Mussolini wkrótce zostaje premierem.
1922-10-28|u|Chicago|Mecz słyszany w wielu miastach|Princeton wygrywa z Chicago 21:18, relacja idzie do stacji po drugiej stronie kraju.
1922-11-04|s|Dolina Królów, Egipt|Schody do grobowca|Ekipa Howarda Cartera odkrywa pierwszy stopień.
1922-11-06|u|Spangler, Pensylwania|Wybuch w kopalni|Ginie ponad 70 górników.
1922-11-11|s|Vallenar, Chile|Potężne trzęsienie ziemi|Po nim fala morska, co najmniej tysiąc ofiar.
1922-11-14|s|Londyn|Rusza BBC|Pierwsze wiadomości radiowe.
1922-11-17|s|Konstantynopol|Ucieka ostatni sułtan|Mehmed VI odpływa na brytyjskim okręcie.
1922-11-22|u|Dolomite, Alabama|Wybuch w kopalni|Ginie ponad 80 górników.
1922-11-25|s|Dublin|Egzekucja Erskine’a Childersa|Autor powieści szpiegowskiej i przeciwnik traktatu.
1922-11-26|s|Dolina Królów, Egipt|Carter zagląda do grobu Tutanchamona|Przez małą dziurę przy świecy widzi złoto.
1922-11-28|n|Times Square|Napis na niebie|Samolot dymem pisze pierwszą taką reklamę nad miastem.
1922-12-06|s|Dublin|Powstaje Wolne Państwo Irlandzkie|Nowa flaga zastępuje brytyjską.
1922-12-08|u|Astoria, Oregon|Pożar miasta|Płonie śródmieście zbudowane na drewnianych palach.
1922-12-09|n|Newark, New Jersey|Radio słychać za oceanem|Audycję stacji WJZ odbierają w Europie.
1922-12-16|s|Warszawa|Zabójstwo prezydenta Narutowicza|Zastrzelony w Zachęcie kilka dni po objęciu urzędu.
1922-12-18|u|Denver, Kolorado|Napad przed mennicą|Bandyci zabierają 200 tysięcy dolarów w nowych banknotach.
1922-12-18|u|Dayton, Ohio|Lot śmigłowca|Dziwna maszyna o czterech wirnikach unosi się nad ziemię.
1922-12-30|s|Moskwa|Powstaje Związek Radziecki|Zjazd zatwierdza połączenie republik.`.trim().split('\n').map(l => { const [d, g, m, n, o] = l.split('|'); return { d, g, m, n, o }; });
  /* Księżyc. Chwile nowiu, kwadr i pełni liczone wzorami Jeana Meeusa („Astronomical Algorithms”, rozdz. 49, główne poprawki),
     potem zamienione na czas zegarowy w Nowym Jorku, z ówczesnym czasem letnim. k: 0 nów, 1 pierwsza kwadra, 2 pełnia, 3 ostatnia kwadra. */
  const FAZY = ['nów', 'pierwsza kwadra', 'pełnia', 'ostatnia kwadra'], MIEDZY = ['przybywa, sierp', 'przybywa, ponad połowa', 'ubywa, ponad połowa', 'ubywa, sierp'];
  const chwila = q => { const k = q / 4, f = ((q % 4) + 4) % 4, T = k / 1236.85, sn = x => Math.sin(x * Math.PI / 180), cs = x => Math.cos(x * Math.PI / 180), E = 1 - .002516 * T;
    const M = 2.5534 + 29.1053567 * k, m = 201.5643 + 385.81693528 * k + .0107582 * T * T, F = 160.7108 + 390.67050284 * k - .0016118 * T * T, O = 124.7746 - 1.56375588 * k;
    let j = 2451550.09766 + 29.530588861 * k + .00015437 * T * T;
    if (f % 2) { j += -.62801 * sn(m) + .17172 * E * sn(M) - .01183 * E * sn(m + M) + .00862 * sn(2 * m) + .00804 * sn(2 * F) + .00454 * E * sn(m - M) + .00204 * E * E * sn(2 * M) - .0018 * sn(m - 2 * F) - .0007 * sn(m + 2 * F) - .0004 * sn(3 * m) - .00034 * E * sn(2 * m - M) + .00032 * E * sn(M + 2 * F) + .00032 * E * sn(M - 2 * F) - .00028 * E * E * sn(m + 2 * M) + .00027 * E * sn(2 * m + M) - .00017 * sn(O);
      const W = .00306 - .00038 * E * cs(M) + .00026 * cs(m) - .00002 * cs(m - M) + .00002 * cs(m + M) + .00002 * cs(2 * F); j += f === 1 ? W : -W; }
    else j += (f ? -.40614 : -.4072) * sn(m) + (f ? .17302 : .17241) * E * sn(M) + (f ? .01614 : .01608) * sn(2 * m) + (f ? .01043 : .01039) * sn(2 * F) + (f ? .00734 : .00739) * E * sn(m - M) - (f ? .00515 : .00514) * E * sn(m + M) + (f ? .00209 : .00208) * E * E * sn(2 * M) - .00111 * sn(m - 2 * F) - .00057 * sn(m + 2 * F) + .00056 * E * sn(2 * m + M) - .00042 * sn(3 * m) + .00042 * E * sn(M + 2 * F) + .00038 * E * sn(M - 2 * F) - .00024 * E * sn(2 * m - M) - .00017 * sn(O);
    return (j - 2440587.5) * 864e5 - 22e3; };
  const nyj = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const miejsc = ms => nyj.format(ms + 3e4).replace(',', '').split(' ');
  /* Dzień '1921-09-16' daje {n nazwa, k faza główna tego dnia albo -1, g jej godzina, o jaka część tarczy świeci wieczorem, r czy przybywa}. */
  const pamK = new Map();
  const ksiezyc = d => { if (pamK.has(d)) return pamK.get(d);
    const w = Date.parse(d + 'T00:00Z') + 26 * 36e5; let q = Math.floor((w - Date.UTC(2000, 0, 6, 18)) / 864e5 / 29.530588861 * 4) + 2; while (chwila(q) > w) q--;
    const a = chwila(q), b = chwila(q + 1), f = (q % 4 + 4) % 4, kat = (f + (w - a) / (b - a)) * 90; let k = -1, g = '';
    for (const x of [q, q + 1]) { const [dz, go] = miejsc(chwila(x)); if (dz === d) { k = (x % 4 + 4) % 4; g = go; } }
    const wy = { n: k < 0 ? MIEDZY[f] : FAZY[k], k, g, o: (1 - Math.cos(kat * Math.PI / 180)) / 2, r: kat < 180 }; pamK.set(d, wy); return wy; };
  return { swieta, historia, ksiezyc };
})();
