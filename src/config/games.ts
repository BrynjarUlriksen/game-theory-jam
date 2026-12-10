// Game library. The season covers 16 core game-theory concepts, two per evening
// (round 1 + round 2), each tied to a case from our industry. Format (who plays
// whom) and medium (how answers are given) are shown everywhere a game appears.
// Round 2 is always the secret twist.

export const plays = {
  rundbord: "Alle mot alle, 1 mot 1",
  "1v1": "1 mot 1",
  alle: "Alle samtidig",
  lag: "Lag mot lag",
  tur: "Tur rundt bordet",
} as const;
export type Play = keyof typeof plays;

export const media = {
  app: "Mobil + storskjerm",
  papir: "Penn og papir",
  bord: "Ved bordet",
  muntlig: "Muntlig",
} as const;
export type Medium = keyof typeof media;

export type Round = {
  game: string;
  play: Play;
  medium: Medium;
  /** What happens, as told to the players. */
  body: string;
  /** The game-theory concept the round teaches. */
  principle: string;
  /** What the theory predicts vs what usually happens. */
  theory: string;
  /** The same situation in consulting/corporate life. */
  case: string;
};

export type GameTemplate = {
  id: string;
  title: string;
  theme: string;
  /** Short pitch for the meeting page. */
  summary: string;
  round1: Round;
  round2: Round;
};

export const gameTemplates: GameTemplate[] = [
  {
    id: "svik-eller-samarbeid",
    title: "Svik eller samarbeid",
    theme: "Dominant strategi + gjentatte spill",
    summary: "Når lønner det seg å samarbeide, og når lønner det seg å svike? Vi spiller fangens dilemma og ser hvorfor smarte folk ender opp med det dårligste for begge.",
    round1: {
      game: "Fangens dilemma",
      play: "rundbord",
      medium: "app",
      body: "Alle møter alle. Velg samarbeid eller svik i skjul.\nBegge samarbeider: 3 hver. Begge svik: 1 hver. Én sviker: 5 til svikeren, 0 til den andre.",
      principle: "Dominant strategi",
      theory: "Svik gir mer uansett hva den andre gjør. Da svikter begge og får 1, når begge kunne fått 3. (Svik, svik) er eneste Nash-likevekt.",
      case: "To konsulenthus på samme anbud. Begge kutter pris og sitter igjen med null margin.",
    },
    round2: {
      game: "Fangens dilemma, gjentatt",
      play: "1v1",
      medium: "app",
      body: "Samme spill mot samme person. Etter hver runde kaster vi terning: 6 betyr slutt. Dere får snakke sammen.",
      principle: "Gjentatte spill",
      theory: "Når ingen vet hvilken runde som er den siste, kan samarbeid være en likevekt. Svik i dag blir straffet i morgen. Tit-for-tat vant Axelrods turnering: start snilt, gjør det motparten gjorde sist.",
      case: "Fast kunde vs engangsoppdrag. Med en fast kunde lønner det seg ikke å ta for mye betalt i dag.",
    },
  },
  {
    id: "felleskassen",
    title: "Felleskassen",
    theme: "Pareto-optimalitet + atferdsøkonomi",
    summary: "Alle tjener på at alle bidrar, men hver enkelt tjener på å la være. Vi spiller om en felles pott og ser hvor lenge samarbeidet holder.",
    round1: {
      game: "Felleskassen",
      play: "alle",
      medium: "app",
      body: "Alle får 10 sjetonger. Legg så mange du vil i potten, i skjul. Potten dobles og deles likt. 5 runder.",
      principle: "Pareto-optimalitet",
      theory: "Hver sjetong du gir, gir deg tilbake 2/N. Med flere enn to er det under 1, så å gi 0 er dominant. Likevekten er at ingen gir. Alle gir alt er Pareto-optimalt: alle får mer. Likevekt og best for alle er ikke det samme.",
      case: "Felles kodebase og dokumentasjon. Alle tjener på det, ingen vil bruke tiden.",
    },
    round2: {
      game: "Felleskassen med straff",
      play: "alle",
      medium: "app",
      body: "Samme spill, men etter hver runde ser du hva alle ga. Du kan betale 1 sjetong for å ta 3 fra noen.",
      principle: "Atferdsøkonomi",
      theory: "Straff koster deg noe, så en rasjonell spiller straffer aldri. Det vet alle, så ingenting endrer seg. I praksis straffer folk likevel, og bidragene går opp (Fehr og Gächter, 2000). Folk er ikke bare ute etter egen gevinst.",
      case: "Si fra i code review. Noen tar kostnaden, og det holder standarden oppe.",
    },
  },
  {
    id: "kakefordeling",
    title: "Kakefordeling",
    theme: "Bakoverinduksjon + troverdige trusler",
    summary: "Hvor lite kan du tilby før den andre sier nei? Vi deler godteri og tester om trusler faktisk er verdt noe.",
    round1: {
      game: "Ultimatumspillet",
      play: "rundbord",
      medium: "app",
      body: "To og to. Én foreslår hvordan 10 godteribiter deles. Den andre sier ja eller nei. Nei: ingen får noe. Bytt roller.",
      principle: "Bakoverinduksjon",
      theory: "Løs spillet bakfra. Mottakeren bør si ja til alt over 0, så du bør tilby 1. Det er den subspillperfekte likevekten. I praksis avslår folk alt under ca 3.",
      case: "\"Take it or leave it\" på timepris. Kunden kan presse, men et for lavt tilbud blir avslått.",
    },
    round2: {
      game: "Inngangsspillet",
      play: "1v1",
      medium: "papir",
      body: "Én er etablert i markedet, den andre vurderer å gå inn. Den etablerte sier hva den vil gjøre. Så velger nykommeren inn eller ut, og den etablerte velger priskrig eller dele.\nUte: 0 til nykommer, 10 til etablert. Inne + dele: 4 hver. Inne + priskrig: -2 hver.",
      principle: "Troverdige trusler",
      theory: "Priskrig er en trussel. Men når nykommeren først er inne, tjener den etablerte mer på å dele (4) enn på priskrig (-2). Trusselen er tom, og nykommeren bør gå inn. Bare subspillperfekte likevekter tar hensyn til det (Selten).",
      case: "Konkurrent som truer med å dumpe prisen hvis dere byr på kunden deres.",
    },
  },
  {
    id: "tankelesing",
    title: "Tankelesing",
    theme: "Koordinering + blandede strategier",
    summary: "Kan vi treffe det samme svaret uten å snakke sammen? Og når er det best å være helt uforutsigbar?",
    round1: {
      game: "Schelling-punkter",
      play: "alle",
      medium: "app",
      body: "10 spørsmål. Svar det samme som flest mulig, uten å snakke sammen.\nTyp: Hvor møtes vi i Bergen uten avtale? Velg et tall fra 1 til 100.",
      principle: "Koordinering og fokuspunkter",
      theory: "Alle svar er en Nash-likevekt hvis alle velger det samme. Teorien sier ikke hvilken. Fokuspunkter (Schelling) gjør at folk likevel treffer: noen svar bare skiller seg ut.",
      case: "Hvilket verktøy teamet ender på uten at noen bestemmer. Den første som foreslår noe, vinner ofte.",
    },
    round2: {
      game: "Straffespark",
      play: "1v1",
      medium: "app",
      body: "Skytter mot keeper, 10 spark, bytt roller. Skytter velger venstre eller høyre. Keeper velger venstre eller høyre.\nMål: 1 poeng til skytter. Redning: 1 poeng til keeper.",
      principle: "Blandede strategier og nullsum",
      theory: "Det ene sitt poeng er det andre sitt tap, så spillet er nullsum. Ingen fast strategi er en likevekt: velger du alltid venstre, blir du lest. Likevekten er å blande, slik at motparten ikke tjener på å gjette. Proffene gjør faktisk omtrent dette (Palacios-Huerta).",
      case: "Tilfeldige kontroller og revisjoner. Er de forutsigbare, virker de ikke.",
    },
  },
  {
    id: "myntglasset",
    title: "Myntglasset",
    theme: "Auksjoner + asymmetrisk informasjon",
    summary: "Vi byr på et glass med mynter. Den som vinner, er ofte den som tok mest feil.",
    round1: {
      game: "Forseglet bud",
      play: "alle",
      medium: "papir",
      body: "Et glass med mynter går rundt bordet. Skriv bud på en lapp. Høyeste bud vinner glasset og betaler budet sitt.\nVinneren rangeres på gevinst, resten på hvor nærme de gjettet verdien.",
      principle: "Auksjonsteori og vinnerens forbannelse",
      theory: "Alle byr på det samme glasset, men gjetter ulikt. Den som gjetter høyest, vinner. Derfor vinner ofte den som tok mest feil. I likevekt byr du under ditt eget gjett.",
      case: "Fastprisanbud. Den som vinner, har ofte priset jobben for lavt.",
    },
    round2: {
      game: "Bruktbilmarkedet",
      play: "lag",
      medium: "papir",
      body: "Selgerne trekker et kort med bilens kvalitet. Bare selgeren ser det. Kjøperne byr uten å vite kvaliteten. 3 runder.",
      principle: "Asymmetrisk informasjon (Akerlof)",
      theory: "Kjøperne byr for snittkvaliteten. Da trekker de beste bilene seg, snittet faller, og budene faller. Markedet kan kollapse til bare dårlige biler.",
      case: "Innleie uten referanser. Kunden byr lavt, og de beste takker nei.",
    },
  },
  {
    id: "handelen",
    title: "Handelen",
    theme: "BATNA + positiv sum",
    summary: "Forhandling 1 mot 1. Hvem får mest, og hvorfor? Og når kan begge vinne?",
    round1: {
      game: "Del 100 kr",
      play: "1v1",
      medium: "muntlig",
      body: "To og to. Hver får en lapp med sin hemmelige smertegrense. 3 minutter. Ingen avtale: begge får bare smertegrensen.",
      principle: "Forhandling og BATNA",
      theory: "Nash-forhandlingsløsningen: hver får sitt alternativ uten avtale, pluss halvparten av det som er igjen. Den som har best alternativ (BATNA), får mest.",
      case: "Timepris med et annet oppdrag i bakhånd.",
    },
    round2: {
      game: "To saker",
      play: "1v1",
      medium: "muntlig",
      body: "Kunde mot leverandør. Forhandle om pris og leveringstid samtidig. Hver har en hemmelig poengtabell for begge sakene. 5 minutter.",
      principle: "Nullsum vs positiv sum",
      theory: "Pris alene er nullsum: det ene sitt pluss er det andre sitt minus. Med to saker som dere verdsetter ulikt, kan begge få mer ved å gi på det de bryr seg minst om. Pareto-forbedring.",
      case: "Kundeavtale med mer enn pris: oppstart, team, betalingsbetingelser.",
    },
  },
  {
    id: "ansettelsen",
    title: "Ansettelsen",
    theme: "Signalisering + moral hazard",
    summary: "Hvordan viser du at du er god, og hvordan får sjefen deg til å jobbe når ingen ser på?",
    round1: {
      game: "Sertifikatet",
      play: "lag",
      medium: "papir",
      body: "Kandidatene trekker en hemmelig type: sterk eller svak. De kan kjøpe et sertifikat, som er billig for sterke og dyrt for svake. Arbeidsgiverne ser bare sertifikatet og byr lønn.",
      principle: "Signalisering (Spence)",
      theory: "Sertifikatet gjør deg ikke bedre, men det skiller typene. I en separerende likevekt kjøper bare de sterke det, og arbeidsgiverne kan stole på signalet. Blir det billig for alle, sier det ingenting.",
      case: "Sertifiseringer på CV-en. Verdien er at de er krevende å ta.",
    },
    round2: {
      game: "Sjef og konsulent",
      play: "1v1",
      medium: "papir",
      body: "Sjefen velger kontrakt: fast lønn eller provisjon. Konsulenten velger innsats i skjul, og høy innsats koster. Resultat: terning + innsats.\nSjefen ser bare resultatet.",
      principle: "Moral hazard",
      theory: "Med fast lønn er lav innsats best for konsulenten. Provisjon gir innsats, men da bærer konsulenten risikoen for terningen. En god kontrakt må gjøre det lønnsomt å jobbe og verdt å takke ja.",
      case: "Provisjon og fakturerte timer for konsulenter.",
    },
  },
  {
    id: "gruppa-bestemmer",
    title: "Gruppa bestemmer",
    theme: "Kooperativ spillteori + sosiale valg",
    summary: "Hvordan deler en gruppe gevinsten, og hvem vinner en avstemning? Svaret avhenger av reglene.",
    round1: {
      game: "Konsortiet",
      play: "lag",
      medium: "muntlig",
      body: "Lag på tre. Et kort viser hva hver kombinasjon av dere kan vinne. Forhandle om hvordan gevinsten deles. Alle må være enige.",
      principle: "Kooperativ spillteori (Shapley)",
      theory: "En deling er i kjernen hvis ingen gruppe tjener på å bryte ut. Shapley-verdien gir hver det de i snitt tilfører. Vi sammenligner forhandlingen med det.",
      case: "Konsortium på et offentlig anbud. Hvem skal ha hvor mye?",
    },
    round2: {
      game: "Lunsjvalget",
      play: "alle",
      medium: "app",
      body: "Ranger 5 lunsjsteder. Vi teller med flertall, to runder og Borda.",
      principle: "Sosiale valg (Arrow)",
      theory: "Samme stemmer gir ulik vinner med ulik telleregel. Gruppa kan like A over B, B over C og C over A (Condorcet). Arrow viste at ingen telleregel oppfyller alle rimelige krav.",
      case: "Prioritering i backlog. Den som velger regelen, velger ofte vinneren.",
    },
  },

  // Evenings 9–12.
  {
    id: "bankrun",
    title: "Bankrun",
    theme: "Flere likevekter",
    summary: "Alle har penger i banken. Ta ut nå, eller stole på at de andre venter?",
    round1: {
      game: "Ta ut eller vent",
      play: "alle",
      medium: "app",
      body: "Alle har 10 i banken. Vent og få 15, hvis færre enn halvparten tar ut. Ta ut og få 10.\nTar halvparten eller flere ut, har ikke banken nok: de som tar ut får 6, de som venter får 0.",
      principle: "Flere likevekter",
      theory: "Både alle venter og alle tar ut er likevekter. Hvilken dere havner i, avhenger av hva du tror andre gjør. Frykt alene kan velte en sunn bank.",
      case: "Silicon Valley Bank i 2023.",
    },
    round2: {
      game: "Med innskuddsgaranti",
      play: "alle",
      medium: "app",
      body: "Samme spill, men staten garanterer: de som venter får minst 12, og de som tar ut får alltid 10.",
      principle: "Å fjerne en likevekt",
      theory: "Med garanti er det aldri dårligere å vente. Bankrunet er ikke lenger en likevekt, og garantien trenger nesten aldri brukes.",
      case: "Innskuddsgarantien i Norge.",
    },
  },
  {
    id: "plattform",
    title: "Plattformkrigen",
    theme: "Nettverkseffekter",
    summary: "To plattformer. Den beste vinner ikke alltid.",
    round1: {
      game: "A eller B",
      play: "alle",
      medium: "app",
      body: "Velg plattform A eller B. Du får 2 poeng per person på samme plattform som deg. A gir 1 ekstra poeng. 5 runder, vi viser fordelingen etter hver runde.",
      principle: "Koordinering med nettverkseffekter",
      theory: "Begge plattformene er en likevekt. Den som får et lite forsprang, vinner alt, selv om den er dårligere.",
      case: "Teams vs Slack.",
    },
    round2: {
      game: "Med subsidier",
      play: "alle",
      medium: "app",
      body: "Én spiller eier B og kan gi bort poeng til de som velger B.",
      principle: "Å flytte likevekten",
      theory: "Det lønner seg å betale for de første brukerne, fordi de trekker resten med seg.",
      case: "Gratis kreditter fra skyleverandører.",
    },
  },
  {
    id: "liars-dice",
    title: "Løgn og terninger",
    theme: "Bayesiansk oppdatering",
    summary: "Bløff og sannsynlighet med terninger.",
    round1: {
      game: "Liar's dice",
      play: "tur",
      medium: "bord",
      body: "Alle kaster fem terninger i skjul. By på hvor mange av en verdi som ligger på bordet. Neste må by høyere eller si løgn. Taper du, mister du en terning.",
      principle: "Bayesiansk oppdatering",
      theory: "Forventet antall av en verdi er antall terninger delt på 6. Hvert bud sier noe om hånda til den som byr, og du oppdaterer det du tror.",
      case: "Les kunden. Hva betyr budsjettet de oppgir?",
    },
    round2: {
      game: "Liar's dice i lag",
      play: "lag",
      medium: "bord",
      body: "Lag på to. Før hver runde kan dere vise makkeren én terning.",
      principle: "Billig prat",
      theory: "Når makkeren byr, sender hen et signal til deg, men også til motstanderne. Et signal som ikke koster noe, er lett å fake.",
      case: "Pitch med flere fra samme firma. Alt dere sier til hverandre, hører kunden også.",
    },
  },
  {
    id: "bots",
    title: "Botturneringen",
    theme: "Evolusjonær spillteori",
    summary: "Skriv en strategi og la den spille mot alle de andre.",
    round1: {
      game: "Skriv en strategi",
      play: "rundbord",
      medium: "papir",
      body: "Skriv strategien din for gjentatt fangens dilemma som enkle regler på en lapp. Spillelederen kjører alle mot alle.",
      principle: "Axelrods turnering",
      theory: "Vinnerne svikter aldri først, straffer svik, tilgir raskt og er enkle å forstå.",
      case: "AI-agenter som forhandler med hverandre.",
    },
    round2: {
      game: "Evolusjon",
      play: "rundbord",
      medium: "papir",
      body: "Flere generasjoner. Strategier som scorer godt, får flere kopier i neste runde.",
      principle: "Evolusjonært stabile strategier",
      theory: "En strategi er stabil hvis ingen ny strategi kan vokse fram når den dominerer. Snille strategier holder stand bare hvis de også straffer.",
      case: "Hvilken kultur overlever i et selskap. Det som belønnes, sprer seg.",
    },
  },
];

export type MellomspillTemplate = {
  name: string;
  rules: string;
  principle: string;
  /** Equilibrium and what it teaches, shown after the game closes. */
  theory: string;
  /** Played before this meeting. Null = reserve. */
  before: number | null;
};

/** Between-meeting games: all play at the same time in the app. Each warms up the next evening's theme. */
export const mellomspillTemplates: MellomspillTemplate[] = [
  {
    name: "3/4 av snittet (0–1000)",
    rules: "Velg et tall fra 0 til 1000. Den/de som kommer nærmest 3/4 av snittet, vinner.",
    principle: "Iterert eliminering",
    theory: "Over 750 kan aldri vinne. Da kan ikke over 562 vinne, og så videre. Eneste Nash-likevekt er 0. Snittet sier hvor mange steg gruppa faktisk tenker.",
    before: 1,
  },
  {
    name: "Reisedilemmaet",
    rules: "Velg et heltall fra 2 til 100. Du møter alle. Lavest tall får tallet sitt + 2, høyest får det laveste tallet − 2. Likt: begge får tallet. Høyest sum vinner.",
    principle: "Iterert dominans vs Pareto",
    theory: "100 er aldri best: 99 slår det. Da er 99 aldri best, og så videre ned til 2. Eneste Nash-likevekt er (2, 2), selv om (100, 100) er bedre for alle (Basu).",
    before: 2,
  },
  {
    name: "Tusenbeinet",
    rules: "Potten er 2 i runde 1 og dobles hver runde, opp til runde 10. Velg runden du tar potten. Du møter alle. Den som stopper først, får 3/4 av potten, den andre 1/4. Likt: 1/4 hver. Høyest sum vinner.",
    principle: "Bakoverinduksjon",
    theory: "I runde 10 stopper du, så motparten stopper i 9, du i 8, og så videre. Subspillperfekt likevekt: stopp i runde 1. Nesten ingen gjør det, og de som venter, tjener mer (Rosenthal).",
    before: 3,
  },
  {
    name: "Stein, saks, papir",
    rules: "Send inn 10 trekk på rad. Du møter alle, trekk for trekk. Flest seire totalt vinner.",
    principle: "Blandet strategi",
    theory: "Ingen ren likevekt: alt kan slås. Eneste Nash-likevekt er 1/3 på hver. Mønstre, typ stein først, blir straffet av de som gjetter dem.",
    before: 4,
  },
  {
    name: "Alle betaler",
    rules: "By 0–100 på en premie verdt 100. Høyeste bud vinner premien, men alle betaler budet sitt. Poeng: premie − bud. Likt: nærmest gjett på vinnerbudet.",
    principle: "All-pay-auksjon",
    theory: "Ingen ren likevekt: by du b, lønner det seg for noen å by b + 1. Med 12 stk byr hver i snitt 100/12, og samlet betaler budgiverne hele premien.",
    before: 5,
  },
  {
    name: "Krav",
    rules: "Krev en andel av 100. Du møter alle. Summerer kravene til 100 eller mindre, får begge kravet sitt. Ellers får begge 0. Høyest sum vinner.",
    principle: "Nash demand game",
    theory: "Alle par der kravene summerer til nøyaktig 100, er Nash-likevekter. Teorien velger ikke. 50/50 er fokuspunktet de fleste lander på.",
    before: 6,
  },
  {
    name: "Forfremmelsen",
    rules: "Bruk 0–10 timer på innsats. Premien er 20. Sjansen for å vinne er dine timer delt på alle timer. Poeng: 20 · sjansen − timer.",
    principle: "Tullock-konkurranse",
    theory: "Likevekt: hver bruker 20 · (n − 1)/n². Med 12 stk: ca 1,5 time hver, til sammen 18,3 av premien på 20. Over 90 % brennes opp i innsats.",
    before: 7,
  },
  {
    name: "Pizzavalget",
    rules: "Ranger 4 pizzaer. Vi teller med Borda. Den som rangerte nærmest gruppas resultat, vinner. Vinnerpizzaen blir bestilt.",
    principle: "Aggregering av preferanser",
    theory: "To mål kolliderer: å få din pizza og å treffe gruppa. Borda kan manipuleres ved å sette favorittens nærmeste konkurrent sist.",
    before: 8,
  },
  {
    name: "Hjort eller hare",
    rules: "Velg hjort eller hare, og gjett hvor mange som velger hjort. Hjort gir 3 hvis minst halvparten velger hjort, ellers 0. Hare gir alltid 1. Likt: nærmest gjett.",
    principle: "Stag hunt",
    theory: "To rene likevekter: alle hjort (3) og alle hare (1). Hjort er Pareto-best, hare er tryggest. Samme struktur som bankrun.",
    before: 9,
  },
  {
    name: "Pølsebua",
    rules: "Velg en plass fra 0 til 100 på en strand. Kundene er spredt jevnt og går til nærmeste bu. Deler noen plass, deler de kundene. Flest kunder vinner.",
    principle: "Hotelling",
    theory: "Med to buer er eneste likevekt at begge står på 50. Med mange buer finnes ingen ren likevekt. Derfor ligner partier og produkter på hverandre.",
    before: 10,
  },
  {
    name: "Hvor sikker er du?",
    rules: "5 spørsmål om sannsynlighet, typ: minst én sekser på 4 kast? Svar med en prosent. Vi måler med Brier-score: (svar − fasit)². Lavest sum vinner.",
    principle: "Proper scoring rule",
    theory: "Med Brier-score lønner det seg å oppgi det du faktisk tror. Minst én sekser på 4 kast: 1 − (5/6)⁴ ≈ 52 %. Svarer du 52 %, er forventet straff 0,250. Svarer du 100 %, er den 0,482.",
    before: 11,
  },
  {
    name: "Fredagspils",
    rules: "Velg gå eller hjemme, og gjett hvor mange som går. Under 60 % går: de som går får 2, hjemme 1. Ellers får de som går 0, hjemme 1. Likt: nærmest gjett.",
    principle: "Minoritetsspill (El Farol)",
    theory: "Ingen symmetrisk ren likevekt: går alle, er det kjipt, og blir alle hjemme, burde du gått. Folk må lære og tilpasse seg (Arthur).",
    before: 12,
  },
  {
    name: "Laveste unike tall",
    rules: "Velg et positivt heltall. Laveste tall som bare én har valgt, vinner.",
    principle: "Blandet strategi",
    theory: "Ingen ren likevekt. I likevekt velger alle små tall oftest, men med fallende sannsynlighet.",
    before: null,
  },
];

export const season = gameTemplates;

export function getTemplate(id: string) {
  return gameTemplates.find((t) => t.id === id);
}

export const gameModeFor = (r: Round) => (r.medium === "app" ? ("mobil" as const) : ("manuell" as const));

const theoryText = (r: Round) => `${r.principle}\n${r.theory}\nCase: ${r.case}`;

/**
 * Standard evening agenda from a template. One step per screen:
 * velkommen → mellomspill → oppgave → spill → resultat → teori → oppgave 2 → spill 2 → resultat 2 → vinner → ledertavle.
 * Theory and round 2 are secret, so nobody sees the answer before playing.
 */
export function agendaFromTemplate(t: GameTemplate) {
  const base = { body: null, theory: null, secret: false, play: null, medium: null, theoryRef: null, round: null };
  const r1 = { play: t.round1.play, medium: t.round1.medium, round: 1 };
  const r2 = { play: t.round2.play, medium: t.round2.medium, round: 2 };
  return [
    { ...base, order: 1, time: "17:00", kind: "intro", title: "Velkommen", body: t.summary },
    { ...base, order: 2, time: "17:20", kind: "mellomspill", title: "Mellomspill" },
    { ...base, order: 3, time: "17:30", kind: "oppgave", title: `Oppgave: ${t.round1.game}`, body: t.round1.body, ...r1 },
    { ...base, order: 4, time: "17:40", kind: "spill", title: `Spill: ${t.round1.game}`, ...r1 },
    { ...base, order: 5, time: "18:00", kind: "resultat", title: "Resultat", ...r1 },
    {
      ...base,
      order: 6,
      time: "18:10",
      kind: "teori",
      title: `Teori: ${t.round1.principle}`,
      theory: theoryText(t.round1),
      theoryRef: `${t.id}:1`,
      secret: true,
    },
    { ...base, order: 7, time: "18:35", kind: "oppgave", title: `Oppgave: ${t.round2.game}`, body: t.round2.body, secret: true, ...r2 },
    { ...base, order: 8, time: "18:40", kind: "spill", title: `Spill: ${t.round2.game}`, secret: true, ...r2 },
    {
      ...base,
      order: 9,
      time: "19:00",
      kind: "resultat",
      title: "Resultat",
      theory: theoryText(t.round2),
      theoryRef: `${t.id}:2`,
      secret: true,
      ...r2,
    },
    { ...base, order: 10, time: "19:10", kind: "vinner", title: "Dagens vinner" },
    { ...base, order: 11, time: "19:15", kind: "ledertavle", title: "Ledertavle" },
  ];
}

/** Public meeting info from a template: only round 1, since round 2 is secret. */
export function meetingInfoFromTemplate(t: GameTemplate) {
  return {
    title: t.title,
    theme: t.theme,
    summary: t.summary,
    rules: t.round1.body,
    theory: theoryText(t.round1),
    theoryRef: `${t.id}:1`,
  };
}

/** Games for a meeting from a template. */
export function gamesFromTemplate(t: GameTemplate) {
  return [t.round1, t.round2].map((r, i) => ({
    name: r.game,
    mode: gameModeFor(r),
    order: i + 1,
    rulesText: r.body,
    play: r.play,
    medium: r.medium,
  }));
}
