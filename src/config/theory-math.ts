import type { TheoryMath } from "@/lib/theory";

// Worked theory per round, keyed by template id and round number.
// Every number here is checked in src/lib/theory.test.ts.

export const roundMath: Record<string, { 1: TheoryMath; 2: TheoryMath }> = {
  "svik-eller-samarbeid": {
    1: {
      matrices: [
        {
          rowLabel: "Du",
          colLabel: "Motspiller",
          rows: ["Samarbeid", "Svik"],
          cols: ["Samarbeid", "Svik"],
          cells: [
            [[3, 3], [0, 5]],
            [[5, 0], [1, 1]],
          ],
          mode: "nash",
        },
      ],
      steps: [
        "Motspiller samarbeider: svik gir deg 5, samarbeid 3. Svik er best.",
        "Motspiller svikter: svik gir deg 1, samarbeid 0. Svik er best.",
        "Svik er best uansett. Det er en strengt dominant strategi, og den gjelder for begge.",
        "Nash-likevekt: (Svik, Svik) = (1, 1). Ingen tjener på å bytte alene.",
        "(Samarbeid, Samarbeid) = (3, 3) er bedre for begge. Likevekten er ikke Pareto-optimal.",
      ],
    },
    2: {
      steps: [
        "Regneeksempel: Samme par fortsetter med sannsynlighet δ = 5/6. I kveld bestemmer spillederen når vi stopper og bytter par.",
        "Strategi: samarbeid til motspilleren svikter, svik for alltid etterpå (grim trigger).",
        "Samarbeid hele veien: 3 + 3δ + 3δ² + … = 3/(1 − δ) = 18.",
        "Svik nå: 5 i dag, så 1 per runde: 5 + δ/(1 − δ) = 5 + 5 = 10.",
        "18 > 10, så samarbeid er en likevekt. Generelt holder det når 3/(1 − δ) ≥ 5 + δ/(1 − δ), altså δ ≥ 1/2.",
        "Med kjent siste runde: svik i siste runde, da også i nest siste, og så videre. Bakoverinduksjon gir svik hele veien.",
      ],
    },
  },

  felleskassen: {
    1: {
      matrices: [
        {
          rowLabel: "Du",
          colLabel: "De 9 andre",
          rows: ["Gir 0", "Gir 10"],
          cols: ["Gir 0", "Gir alt (90)"],
          cells: [
            [[10], [28]],
            [[2], [20]],
          ],
          mode: "plain",
          highlight: [
            [0, 0],
            [0, 1],
          ],
          caption: "Din gevinst, N = 10",
        },
      ],
      steps: [
        "Gevinst: 10 − g + 2 · (sum av alle bidrag) / N.",
        "Én sjetong til fra deg: −1 + 2/N. Med N = 10: −1 + 0,2 = −0,8.",
        "Å gi 0 er strengt dominant. Nash-likevekt: ingen gir, alle får 10.",
        "Alle gir alt: alle får 2 · 100 / 10 = 20. Pareto-bedre for alle, men ingen likevekt.",
        "Gir de andre alt og du 0, får du 28. Derfor faller samarbeidet.",
      ],
    },
    2: {
      steps: [
        "Straff koster deg 1 og gir deg ingenting tilbake. I siste runde straffer ingen rasjonell spiller.",
        "Da er trusselen tom i nest siste runde også. Bakoverinduksjon: ingen straffer, ingen gir. Samme likevekt som før.",
        "I eksperimentene straffer folk likevel, og bidragene går opp (Fehr og Gächter, 2000).",
        "Modell som forklarer det, ulikhetsaversjon (Fehr–Schmidt): nytte = egen gevinst − α · (det du har mindre enn andre) − β · (det du har mer enn andre).",
        "Med høy nok α er det verdt 1 sjetong å ta 3 fra en gratispassasjer. Da kan samarbeid holde.",
      ],
    },
  },

  kakefordeling: {
    1: {
      matrices: [
        {
          rowLabel: "Tilbud",
          colLabel: "Mottaker",
          rows: ["0", "1", "3", "5"],
          cols: ["Ja", "Nei"],
          cells: [
            [[10, 0], [0, 0]],
            [[9, 1], [0, 0]],
            [[7, 3], [0, 0]],
            [[5, 5], [0, 0]],
          ],
          mode: "plain",
          highlight: [[1, 0]],
          caption: "(forslagsstiller, mottaker). Rød: subspillperfekt likevekt.",
        },
      ],
      steps: [
        "Løs bakfra. Steg 2, mottaker: ja gir x, nei gir 0. Ja er best for alle x ≥ 1.",
        "Steg 1, forslagsstiller: vet at alt fra 1 blir godtatt. Beholder mest med tilbudet 1: (9, 1).",
        "Subspillperfekt likevekt: tilby 1, godta alt fra 1.",
        "\"Jeg sier nei til under 5\" gir også en Nash-likevekt (tilby 5). Men når 2 først er tilbudt, er nei en tom trussel. Den er ikke subspillperfekt.",
        "I eksperimenter tilbyr folk ofte 40–50 %, og tilbud under ca 20 % blir ofte avslått.",
      ],
    },
    2: {
      matrices: [
        {
          rowLabel: "Nykommer",
          colLabel: "Etablert",
          rows: ["Inn", "Ut"],
          cols: ["Dele", "Priskrig"],
          cells: [
            [[4, 4], [-2, -2]],
            [[0, 10], [0, 10]],
          ],
          mode: "nash",
        },
      ],
      steps: [
        "Matrisen har to Nash-likevekter: (Inn, Dele) og (Ut, Priskrig).",
        "(Ut, Priskrig) hviler på en trussel. Men går nykommeren inn, gir priskrig −2 og dele 4. Den etablerte deler.",
        "Bakoverinduksjon: Inn → Dele. Nykommer sammenligner Inn = 4 med Ut = 0 og går inn.",
        "Eneste subspillperfekte likevekt: (Inn, Dele). Trusselen er ikke troverdig (Selten).",
        "Vil du gjøre trusselen troverdig, må du binde deg på forhånd, typ bygge overkapasitet så priskrig blir billigere enn å dele.",
      ],
    },
  },

  tankelesing: {
    1: {
      matrices: [
        {
          rowLabel: "Du",
          colLabel: "Den andre",
          rows: ["Torget", "Bryggen"],
          cols: ["Torget", "Bryggen"],
          cells: [
            [[1, 1], [0, 0]],
            [[0, 0], [1, 1]],
          ],
          mode: "nash",
        },
      ],
      steps: [
        "To rene Nash-likevekter: (Torget, Torget) og (Bryggen, Bryggen).",
        "En blandet likevekt til: begge velger hvert sted med sannsynlighet 1/2. Dere treffer hverandre bare halve tiden.",
        "Teorien sier ikke hvilken likevekt dere havner i.",
        "Fokuspunkt (Schelling): svaret alle tror at alle andre tror er naturlig. Det velger likevekten.",
      ],
    },
    2: {
      matrices: [
        {
          rowLabel: "Skytter",
          colLabel: "Keeper",
          rows: ["Venstre", "Høyre"],
          cols: ["Venstre", "Høyre"],
          cells: [
            [[0, 1], [1, 0]],
            [[1, 0], [0, 1]],
          ],
          mode: "nash",
          caption: "Spillet i kveld: 1 = poeng",
        },
        {
          rowLabel: "Skytter",
          colLabel: "Keeper",
          rows: ["Venstre", "Høyre"],
          cols: ["Venstre", "Høyre"],
          cells: [
            [[40, 60], [80, 20]],
            [[100, 0], [60, 40]],
          ],
          mode: "nash",
          caption: "Med ekte tall: sjanse for mål / redning i %",
        },
      ],
      steps: [
        "Nullsum: det skytteren vinner, taper keeperen. Ingen celle der begge spiller beste svar, så ingen ren likevekt.",
        "Spillet i kveld er symmetrisk. Likevekt: begge velger 50/50.",
        "Med ekte tall gjør keeper skytteren likegyldig. Hopper keeper venstre med sannsynlighet p: skyt venstre gir 40p + 80(1 − p), skyt høyre gir 100p + 60(1 − p). Like når p = 1/4.",
        "Skytter gjør keeper likegyldig. Skyter venstre med sannsynlighet q: keeper venstre gir mål 40q + 100(1 − q), keeper høyre gir 80q + 60(1 − q). Like når q = 1/2.",
        "Likevekt: skytter 50/50, keeper hopper venstre 25 % av gangene. Sjanse for mål: 70 % uansett.",
        "Du blander for å gjøre motparten likegyldig, ikke fordi du selv er det (minimax, von Neumann).",
      ],
    },
  },

  myntglasset: {
    1: {
      matrices: [
        {
          rowLabel: "Antall budgivere",
          colLabel: "",
          rows: ["2", "5", "10", "20"],
          cols: ["Vinnerens snittfeil", "By under gjett med minst"],
          cells: [
            [["+10 kr"], ["10 kr"]],
            [["+20 kr"], ["20 kr"]],
            [["+25 kr"], ["25 kr"]],
            [["+27 kr"], ["27 kr"]],
          ],
          mode: "plain",
          caption: "Feil jevnt mellom −30 og +30 kr: 30 · (n − 1)/(n + 1)",
        },
      ],
      steps: [
        "Glasset har verdi V. Hver gjetter V + feil, der feilen er mellom −30 og +30 kr og 0 i snitt.",
        "Hver gjetning alene er riktig i snitt. Men vinneren er den som gjettet høyest.",
        "Den høyeste av n slike feil er i snitt 30 · (n − 1)/(n + 1). Med 10 stk: 30 · 9/11 ≈ 25 kr for høyt.",
        "By du det du gjetter, taper vinneren i snitt ca 25 kr. Det er vinnerens forbannelse.",
        "Riktig: by under gjettet ditt, og mer under jo flere som byr. Å vinne er dårlig nytt om verdien.",
        "Til sammenligning, privat verdi og førstepris: med n budgivere og verdier jevnt fordelt er likevektsbudet b(v) = v · (n − 1)/n. Med 10 stk: by 90 % av verdien.",
      ],
    },
    2: {
      matrices: [
        {
          rowLabel: "Pris",
          colLabel: "",
          rows: ["100", "60", "20"],
          cols: ["Snittkvalitet som selges", "Verdi for kjøper"],
          cells: [
            [[50], [75]],
            [[30], [45]],
            [[10], [15]],
          ],
          mode: "plain",
          caption: "Verdi for kjøper er alltid 0,75 · pris",
        },
      ],
      steps: [
        "Bilen er verdt q for selger, jevnt mellom 0 og 100, og 1,5 · q for kjøper. Hver handel ville gitt gevinst.",
        "Kjøper byr p. Bare selgere med q ≤ p selger, så snittkvaliteten blir p/2.",
        "Verdien for kjøper blir 1,5 · p/2 = 0,75 · p. Det er mindre enn p for alle priser over 0.",
        "Likevekt: p = 0, ingen handel. Markedet kollapser selv om all handel ville lønt seg (Akerlof).",
        "Løsning: noe som avslører kvaliteten. Garanti, tilstandsrapport, referanser.",
      ],
    },
  },

  handelen: {
    1: {
      matrices: [
        {
          rowLabel: "Din grense",
          colLabel: "Motpartens grense",
          rows: ["20", "40", "60"],
          cols: ["20", "40", "60"],
          cells: [
            [[50, 50], [40, 60], [30, 70]],
            [[60, 40], [50, 50], [40, 60]],
            [[70, 30], [60, 40], ["–", "–"]],
          ],
          mode: "plain",
          caption: "Nash-løsningen (du, motpart). –: grensene summerer til over 100, ingen avtale.",
        },
      ],
      steps: [
        "Smertegrensene a og b er det dere får uten avtale.",
        "Nash-forhandlingsløsningen maksimerer (x − a) · (y − b) der x + y = 100.",
        "Svar: x = a + (100 − a − b)/2. Hver får sin grense pluss halvparten av overskuddet.",
        "a = 20, b = 40: overskudd 40. Du får 40, motparten 60.",
        "Øker a til 40: overskudd 20. Du får 50, motparten 50. Bedre alternativ gir bedre avtale.",
        "Er a + b > 100, finnes ingen avtale som er bedre for begge. Da er nei riktig.",
      ],
    },
    2: {
      matrices: [
        {
          rowLabel: "Pris",
          colLabel: "Levering",
          rows: ["Lav", "Middels", "Høy"],
          cols: ["Rask", "Middels", "Treg"],
          cells: [
            [[8, 0], [7, 4], [6, 8]],
            [[5, 3], [4, 7], [3, 11]],
            [[2, 6], [1, 10], [0, 14]],
          ],
          mode: "pareto",
          caption: "(kunde, leverandør) i poeng",
        },
      ],
      steps: [
        "Kunden bryr seg mest om pris (6 poeng fra beste til verste), leverandøren mest om levering (8 poeng).",
        "Møtes dere på midten, får dere (Middels, Middels) = (4, 7).",
        "Lav pris + treg levering gir (6, 8). Bedre for begge. Midten var ikke Pareto-optimal.",
        "Gi på det du bryr deg minst om, få på det du bryr deg mest om. Pris alene er nullsum, to saker er positiv sum.",
      ],
    },
  },

  ansettelsen: {
    1: {
      matrices: [
        {
          rowLabel: "Kandidat",
          colLabel: "",
          rows: ["Sterk", "Svak"],
          cols: ["Med sertifikat", "Uten"],
          cells: [
            [[16], [10]],
            [[8], [10]],
          ],
          mode: "plain",
          highlight: [
            [0, 0],
            [1, 1],
          ],
          caption: "Gevinst for kandidaten: lønn − kostnad",
        },
      ],
      steps: [
        "Sterk er verdt 20 for arbeidsgiver, svak 10. Sertifikatet koster 4 for sterk og 12 for svak.",
        "Arbeidsgiverne tror: sertifikat = sterk. Lønn 20 med, 10 uten.",
        "Sterk: 20 − 4 = 16 > 10, kjøper. Svak: 20 − 12 = 8 < 10, kjøper ikke. Troen stemmer, så det er en separerende likevekt.",
        "Betingelse: kostnad for svak > lønnsforskjellen (10) > kostnad for sterk.",
        "Koster det 4 for alle, kjøper svak også (16 > 10). Signalet sier ingenting, og lønna blir snittet. Det er pooling.",
      ],
    },
    2: {
      steps: [
        "Suksess gir sjefen 30. Høy innsats: suksess 5/6, koster konsulenten 3. Lav innsats: suksess 1/2, koster 0.",
        "Fast lønn: lav innsats er best for konsulenten. Sjefen får 1/2 · 30 = 15.",
        "Bonus b ved suksess. Høy innsats lønner seg når 5/6 · b − 3 ≥ 1/2 · b, altså b ≥ 9. Det er insentivbetingelsen.",
        "Med b = 9: sjefen får 5/6 · (30 − 9) = 17,5. Konsulenten får 5/6 · 9 − 3 = 4,5.",
        "Kunne sjefen sett innsatsen, betaler hen 3 for høy innsats og får 5/6 · 30 − 3 = 22.",
        "22 − 17,5 = 4,5 er prisen for at innsatsen er skjult.",
      ],
    },
  },

  "gruppa-bestemmer": {
    1: {
      matrices: [
        {
          rowLabel: "Rekkefølge",
          colLabel: "Tilfører",
          rows: ["A B C", "A C B", "B A C", "B C A", "C A B", "C B A"],
          cols: ["A", "B", "C"],
          cells: [
            [[10], [50], [30]],
            [[10], [50], [30]],
            [[60], [0], [30]],
            [[60], [0], [30]],
            [[40], [50], [0]],
            [[60], [30], [0]],
          ],
          mode: "plain",
          caption: "Snitt: A 40, B 30, C 20",
        },
      ],
      steps: [
        "Verdier: A alene 10, B og C alene 0. AB 60, AC 40, BC 30, alle tre 90.",
        "Shapley-verdien: snittet av det du tilfører, over alle rekkefølger dere kan komme inn i.",
        "A: (10 + 10 + 60 + 60 + 40 + 60)/6 = 40. B: 30. C: 20. Sum 90.",
        "Kjernen: ingen gruppe kan få mer alene. A + B = 70 ≥ 60, A + C = 60 ≥ 40, B + C = 50 ≥ 30. Shapley er i kjernen her.",
      ],
    },
    2: {
      matrices: [
        {
          rowLabel: "Antall",
          colLabel: "Rangering",
          rows: ["6 stk", "5 stk", "4 stk"],
          cols: ["1.", "2.", "3."],
          cells: [
            [["Pasta"], ["Sushi"], ["Kebab"]],
            [["Kebab"], ["Sushi"], ["Pasta"]],
            [["Sushi"], ["Kebab"], ["Pasta"]],
          ],
          mode: "plain",
        },
      ],
      steps: [
        "Flertall: Pasta 6, Kebab 5, Sushi 4. Pasta vinner.",
        "To runder: Pasta mot Kebab. 9 foretrekker Kebab. Kebab vinner.",
        "Borda (2–1–0 poeng): Pasta 12, Kebab 14, Sushi 19. Sushi vinner.",
        "Én mot én: Sushi slår Pasta 9–6 og Kebab 10–5. Sushi er Condorcet-vinner, men taper med flertall.",
        "Samme stemmer, tre regler, tre vinnere. Arrow: med tre eller flere alternativer finnes ingen regel som oppfyller alle rimelige krav samtidig.",
      ],
    },
  },

  bankrun: {
    1: {
      matrices: [
        {
          rowLabel: "Du",
          colLabel: "En typisk annen",
          rows: ["Vent", "Ta ut"],
          cols: ["Vent", "Ta ut"],
          cells: [
            [[15, 15], [0, 10]],
            [[10, 0], [6, 6]],
          ],
          mode: "nash",
        },
      ],
      steps: [
        "Andre venter: vent gir 15, ta ut 10. Vent er best.",
        "Andre tar ut: vent gir 0, ta ut 6. Ta ut er best.",
        "To rene Nash-likevekter: (Vent, Vent) = (15, 15) og (Ta ut, Ta ut) = (6, 6). Vent er Pareto-best.",
        "Blandet likevekt: tror du andelen q venter, gir vent 15q og ta ut 10q + 6(1 − q). Like når q = 6/11 ≈ 55 %.",
        "Tror du færre enn 55 % venter, tar du ut. Da faller andelen, og troen blir selvoppfyllende.",
        "Risikodominans (Harsanyi–Selten): å avvike fra (Vent, Vent) koster 15 − 10 = 5, å avvike fra (Ta ut, Ta ut) koster 6 − 0 = 6. Ta ut er tryggere, så panikk er lett å havne i.",
      ],
    },
    2: {
      matrices: [
        {
          rowLabel: "Du",
          colLabel: "En typisk annen",
          rows: ["Vent", "Ta ut"],
          cols: ["Vent", "Ta ut"],
          cells: [
            [[15, 15], [12, 10]],
            [[10, 12], [10, 10]],
          ],
          mode: "nash",
        },
      ],
      steps: [
        "Andre venter: vent 15 mot ta ut 10. Andre tar ut: vent 12 mot ta ut 10.",
        "Vent er nå strengt dominant. Eneste Nash-likevekt: (Vent, Vent).",
        "I likevekt tar ingen ut, så garantien koster staten 0.",
        "Garantien virker ved å fjerne den dårlige likevekten, ikke ved å betale ut (Diamond–Dybvig).",
      ],
    },
  },

  plattform: {
    1: {
      matrices: [
        {
          rowLabel: "Andre på A",
          colLabel: "Du velger",
          rows: ["0", "3", "5", "6", "9", "11"],
          cols: ["A", "B"],
          cells: [
            [[1], [22]],
            [[7], [16]],
            [[11], [12]],
            [[13], [10]],
            [[19], [4]],
            [[23], [0]],
          ],
          mode: "plain",
          highlight: [[0, 1], [1, 1], [2, 1], [3, 0], [4, 0], [5, 0]],
          caption: "12 spillere. A gir 2 · (andre på A) + 1, B gir 2 · (andre på B). Rød: beste svar.",
        },
      ],
      steps: [
        "Med a av de 11 andre på A: A gir 2a + 1, B gir 2(11 − a).",
        "Velg A når 2a + 1 ≥ 22 − 2a, altså a ≥ 6. Tipping-punktet er 6 av 11.",
        "To Nash-likevekter: alle på A (23 hver) og alle på B (22 hver). Alle på A er Pareto-best.",
        "Står 6 på B, velger alle resten B. Den dårligste plattformen vinner hvis den kommer først.",
      ],
    },
    2: {
      matrices: [
        {
          rowLabel: "Nr. på B",
          colLabel: "",
          rows: ["1", "2", "3", "4", "5", "6"],
          cols: ["A gir", "B gir", "Subsidie som trengs"],
          cells: [
            [[23], [0], [23]],
            [[21], [2], [19]],
            [[19], [4], [15]],
            [[17], [6], [11]],
            [[15], [8], [7]],
            [[13], [10], [3]],
          ],
          mode: "plain",
          caption: "Fra alle på A. Nr. 7 og videre velger B uten subsidie.",
        },
      ],
      steps: [
        "Start: alle på A. Spiller nr. k som går til B, ser k − 1 på B og 12 − k på A.",
        "A gir 2(12 − k) + 1, B gir 2(k − 1). Subsidien må dekke forskjellen: 27 − 4k.",
        "De 6 første koster 23 + 19 + 15 + 11 + 7 + 3 = 78 poeng. Etter det er B beste svar for alle.",
        "Å gjøre B dominant for alle krever 23 til hver: 276. Det er mye billigere å betale de første.",
      ],
    },
  },

  "liars-dice": {
    1: {
      matrices: [
        {
          rowLabel: "Minst",
          colLabel: "",
          rows: ["1", "2", "3", "4", "5", "6"],
          cols: ["Sjanse blant 15 ukjente"],
          cells: [[["94 %"]], [["74 %"]], [["47 %"]], [["23 %"]], [["9 %"]], [["3 %"]]],
          mode: "plain",
          caption: "4 spillere à 5 terninger: du ser dine 5, 15 er ukjente. Antall av en verdi ~ Bin(15, 1/6).",
        },
      ],
      steps: [
        "Forventet antall av én verdi blant de ukjente: 15/6 = 2,5. Legg til det du har selv.",
        "Si løgn når sjansen for at budet stemmer, er under 50 %. Begge tap koster én terning.",
        "Bayes: sjansen for at en spiller har minst to seksere, er 20 %. Si at de med to seksere byr på seksere 80 % av gangene, og de uten bløffer 20 % av gangene.",
        "Etter et bud på seksere: P(minst to | bud) = 0,8 · 0,20 / (0,8 · 0,20 + 0,2 · 0,80) ≈ 49 %. Budet flyttet troen fra 20 % til 49 %.",
        "Bløffer du aldri, kan alle lese budene dine. Bløffer du alltid, tror ingen på deg. Likevekten blander.",
      ],
    },
    2: {
      matrices: [
        {
          rowLabel: "Minst",
          colLabel: "",
          rows: ["1", "2", "3", "4", "5", "6"],
          cols: ["15 ukjente", "14 ukjente"],
          cells: [
            [["94 %"], ["92 %"]],
            [["74 %"], ["70 %"]],
            [["47 %"], ["42 %"]],
            [["23 %"], ["19 %"]],
            [["9 %"], ["7 %"]],
            [["3 %"], ["2 %"]],
          ],
          mode: "plain",
          caption: "Makker viser én terning: 14 ukjente igjen.",
        },
      ],
      steps: [
        "Du trenger minst 4 seksere blant de ukjente: 23 %.",
        "Makker viser en sekser. Nå trenger du minst 3 blant 14: 42 %. Én terning nesten doblet sjansen.",
        "Et bud er billig prat: det koster ingenting, og alle hører det.",
        "Crawford–Sobel: billig prat virker bare så langt avsender og mottaker vil det samme. Makker vil det samme som deg, motstanderne vil det motsatte.",
        "Det finnes alltid en likevekt der ingen tror på noe (babbling). Et lag må finne signaler makker forstår, men som motstanderne ikke kan bruke.",
      ],
    },
  },

  bots: {
    1: {
      matrices: [
        {
          rowLabel: "Du",
          colLabel: "Motspiller",
          rows: ["Tit-for-tat", "Alltid svik", "Alltid samarbeid"],
          cols: ["Tit-for-tat", "Alltid svik", "Alltid samarbeid"],
          cells: [
            [[15, 15], [4, 9], [15, 15]],
            [[9, 4], [5, 5], [25, 0]],
            [[15, 15], [0, 25], [15, 15]],
          ],
          mode: "nash",
          caption: "5 runder fangens dilemma (3/0/5/1).",
        },
      ],
      steps: [
        "Tit-for-tat mot alltid svik: 0 + 1 + 1 + 1 + 1 = 4 mot 5 + 1 + 1 + 1 + 1 = 9.",
        "To Nash-likevekter blant disse tre: (TFT, TFT) og (Svik, Svik). Alltid samarbeid blir utnyttet.",
        "Én av hver, alle mot alle og mot seg selv: svik 39, TFT 34, samarbeid 30. Svik vinner.",
        "3 TFT, 1 svik, 1 samarbeid: TFT 64, samarbeid 60, svik 57. TFT vinner. Hvem som er med, avgjør.",
        "Axelrod: vinnerne svikter aldri først, straffer svik, tilgir raskt og er enkle å lese.",
      ],
    },
    2: {
      matrices: [
        {
          rowLabel: "Andel TFT",
          colLabel: "",
          rows: ["0 %", "10 %", "1/7 ≈ 14 %", "50 %", "100 %"],
          cols: ["TFT får", "Svik får"],
          cells: [
            [["4,0"], ["5,0"]],
            [["5,1"], ["5,4"]],
            [["5,6"], ["5,6"]],
            [["9,5"], ["7,0"]],
            [["15,0"], ["9,0"]],
          ],
          mode: "plain",
          caption: "Bare TFT og alltid svik. TFT: 11x + 4. Svik: 4x + 5.",
        },
      ],
      steps: [
        "Med andel x TFT: TFT får 15x + 4(1 − x) = 11x + 4. Svik får 9x + 5(1 − x) = 4x + 5.",
        "TFT gjør det bedre når 7x > 1, altså x > 1/7. Over det tar TFT over, under det tar svik over.",
        "ESS: S er evolusjonært stabil hvis u(S, S) > u(T, S) for alle andre T, eller = og u(S, T) > u(T, T).",
        "Alltid svik: u(Svik, Svik) = 5 > 4 og > 0. Svik er ESS.",
        "TFT: u(TFT, TFT) = 15 = u(Samarbeid, TFT), og u(TFT, Samarbeid) = 15 = u(Samarbeid, Samarbeid). Ikke strengt ESS: alltid samarbeid kan snike seg inn, og da kan svik komme tilbake.",
      ],
    },
  },
};

/** Math for an agenda/game reference like "svik-eller-samarbeid:2". */
export function mathFor(ref: string | null | undefined): TheoryMath | null {
  if (!ref) return null;
  const [id, n] = ref.split(":");
  const r = roundMath[id];
  return r && (n === "1" || n === "2") ? r[n] : null;
}
