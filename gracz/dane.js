/* Listy do podmiany. Zmiana tego pliku nie wymaga ruszania reszty kreatora.
   Rzut k100 działa z listą dowolnej długości: przy 100 pozycjach wynik 37 to 37. pozycja,
   przy krótszej liście każda pozycja dostaje równy przedział wyników. */
window.DANE = {
  /* ZASTĘPCZE: data w grze, od której liczy się wiek */
  czas: { rok: 1925, miesiac: 10, dzien: 1 },

  /* ZASTĘPCZE: listy poda Strażnik */
  imiona: {
    Kobieta: ['Ada', 'Agnes', 'Alice', 'Bertha', 'Clara', 'Dorothy', 'Edith', 'Elsie', 'Esther', 'Florence', 'Grace', 'Hazel', 'Helen', 'Ida', 'Josephine', 'Mabel', 'Martha', 'Nora', 'Rose', 'Ruth'],
    Mężczyzna: ['Albert', 'Arthur', 'Charles', 'Clarence', 'Earl', 'Edgar', 'Edward', 'Ernest', 'Frank', 'George', 'Harold', 'Henry', 'Jack', 'Joseph', 'Leo', 'Louis', 'Oscar', 'Samuel', 'Thomas', 'Walter'],
  },
  nazwiska: ['Adams', 'Baker', 'Bishop', 'Brennan', 'Carter', 'Cole', 'Doyle', 'Fisher', 'Gallagher', 'Hayes', 'Hughes', 'Keller', 'Miller', 'Novak', 'O’Brien', 'Porter', 'Reed', 'Sullivan', 'Turner', 'Ward'],

  /* ZASTĘPCZE: własne propozycje, po 10 pozycji na rzut k10 */
  ideologia: ['Wierzy w Boga i codziennie się modli', 'Nie wierzy w nic, czego nie da się sprawdzić', 'Wierzy w naukę i postęp', 'Wierzy w przeznaczenie i znaki', 'Biedni muszą trzymać się razem', 'Każdy radzi sobie sam', 'Władza zawsze kłamie', 'Dług trzeba spłacić, dobry i zły', 'Zmarli patrzą na żywych', 'Krzywdy słabszych nie wolno zostawić bez odpowiedzi'],
  osoba: ['Matka albo ojciec', 'Brat albo siostra', 'Dziecko, z którym nie ma kontaktu', 'Dawna miłość', 'Mąż albo żona', 'Przyjaciel z dzieciństwa', 'Ktoś, kto uratował mu życie', 'Ktoś, kogo zawiódł', 'Nauczyciel albo mistrz zawodu', 'Towarzysz z ulicy'],
  miejsce: ['Dom rodzinny', 'Dawne miejsce pracy', 'Kościół albo kaplica', 'Grób bliskiej osoby', 'Szkoła albo biblioteka', 'Park i jedna konkretna ławka', 'Dworzec', 'Kąt, w którym teraz śpi', 'Jadłodajnia dla ubogich', 'Nabrzeże'],

  /* ZASTĘPCZE: listę zawodów poda Strażnik.
     n: nazwa
     a: brak = Wykształcenie ×4; inaczej Wykształcenie ×2 + najwyższa z tych cech ×2
     f: stałe umiejętności zawodowe
     c: umiejętności do wyboru: '*' dowolna, 'T' kontakty międzyludzkie, 'P' broń palna, albo własna lista */
  zawody: [
    { n: 'Włóczęga', a: ['WYG', 'ZR', 'S'], f: ['Wspinaczka', 'Skakanie', 'Nasłuchiwanie', 'Nawigacja', 'Ukrywanie'], c: ['T', '*', '*'] },
    { n: 'Antykwariusz', f: ['Wycena', 'Historia', 'Korzystanie z bibliotek', 'Spostrzegawczość'], c: [['Sztuka/Rzemiosło'], ['Język obcy'], 'T', '*'] },
    { n: 'Duchowny', f: ['Księgowość', 'Historia', 'Korzystanie z bibliotek', 'Nasłuchiwanie', 'Psychologia'], c: [['Język obcy'], 'T', '*'] },
    { n: 'Dziennikarz', f: ['Sztuka/Rzemiosło (fotografia)', 'Historia', 'Korzystanie z bibliotek', 'Język ojczysty', 'Psychologia'], c: ['T', '*', '*'] },
    { n: 'Farmer', a: ['ZR', 'S'], f: ['Sztuka/Rzemiosło (uprawa roli)', 'Prowadzenie samochodu', 'Mechanika', 'Wiedza o naturze', 'Obsługa ciężkiego sprzętu', 'Tropienie'], c: ['T', '*'] },
    { n: 'Inżynier', f: ['Sztuka/Rzemiosło (rysunek techniczny)', 'Korzystanie z bibliotek', 'Mechanika', 'Obsługa ciężkiego sprzętu', 'Nauka (inżynieria)', 'Nauka (fizyka)'], c: ['*', '*'] },
    { n: 'Lekarz', f: ['Pierwsza pomoc', 'Język obcy (łacina)', 'Medycyna', 'Psychologia', 'Nauka (biologia)', 'Nauka (farmacja)'], c: ['*', '*'] },
    { n: 'Muzyk', a: ['ZR', 'MOC'], f: ['Nasłuchiwanie', 'Psychologia'], c: [['Sztuka/Rzemiosło'], 'T', '*', '*', '*', '*'] },
    { n: 'Pisarz', f: ['Sztuka/Rzemiosło (literatura)', 'Historia', 'Korzystanie z bibliotek', 'Język ojczysty', 'Psychologia'], c: [['Wiedza o naturze', 'Okultyzm'], ['Język obcy'], '*'] },
    { n: 'Prawnik', f: ['Księgowość', 'Prawo', 'Korzystanie z bibliotek', 'Psychologia'], c: ['T', 'T', '*', '*'] },
    { n: 'Prywatny detektyw', a: ['ZR', 'S'], f: ['Sztuka/Rzemiosło (fotografia)', 'Charakteryzacja', 'Prawo', 'Korzystanie z bibliotek', 'Psychologia', 'Spostrzegawczość'], c: ['T', '*'] },
    { n: 'Przestępca', a: ['ZR', 'S'], f: ['Psychologia', 'Spostrzegawczość', 'Ukrywanie'], c: ['T', ...Array(4).fill(['Wycena', 'Charakteryzacja', 'Walka wręcz (bijatyka)', 'Broń palna (krótka)', 'Broń palna (karabin/strzelba)', 'Ślusarstwo', 'Mechanika', 'Zręczne palce'])] },
    { n: 'Śledczy policyjny', a: ['ZR', 'S'], f: ['Prawo', 'Nasłuchiwanie', 'Psychologia', 'Spostrzegawczość'], c: [['Sztuka/Rzemiosło (aktorstwo)', 'Charakteryzacja'], 'P', 'T', '*'] },
    { n: 'Wykładowca', f: ['Korzystanie z bibliotek', 'Język ojczysty', 'Psychologia'], c: [['Język obcy'], '*', '*', '*', '*'] },
    { n: 'Żołnierz', a: ['ZR', 'S'], f: ['Unik', 'Walka wręcz (bijatyka)', 'Ukrywanie'], c: [['Wspinaczka', 'Pływanie'], 'P', ['Sztuka przetrwania'], ...Array(2).fill(['Pierwsza pomoc', 'Mechanika', 'Język obcy'])] },
  ],
};
