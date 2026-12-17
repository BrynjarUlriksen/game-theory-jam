import { meanTheory } from "../lib/mean-recap";
import { foodRules, foodTheory } from "../lib/matvalg";
import type { ScoreRule } from "@/lib/evening";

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
  /** Stable reference to worked math when the exercises change order. */
  theorySlot?: 1 | 2;
  scoreRule?: "dilemmaRepeated" | "dilemma";
  /** What happens, as told to the players. */
  body: string;
  /** The game-theory concept the round teaches. */
  principle: string;
  /** What the theory predicts vs what usually happens. */
  theory: string;
  /** The same situation in consulting/corporate life. */
  case?: string;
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
    theme: "Gjentatte spill + dominant strategi",
    summary: "Kan du stole på den som sitter overfor deg? Dere spiller fangens dilemma i par.",
    round1: {
      game: "Fangens dilemma, gjentatt",
      play: "1v1",
      medium: "app",
      scoreRule: "dilemmaRepeated",
      theorySlot: 2,
      body: "Sett dere sammen to og to. Snakk sammen, og velg så samarbeid eller svik i skjul.\nBegge samarbeider: 3 hver. Begge sviker: 1 hver. Én sviker: 5 til svikeren, 0 til den andre.\nSpillederen kan beholde parene, bytte par eller stoppe. Gevinstene summeres.",
      principle: "Gjentatte spill",
      theory: "Svik kan gi mer nå, men koste deg samarbeid neste gang. Hva var et løfte verdt da dere kunne møtes igjen?",
    },
    round2: {
      game: "Alle mot alle",
      play: "rundbord",
      medium: "app",
      scoreRule: "dilemma",
      theorySlot: 1,
      body: "Velg samarbeid eller svik i skjul én gang mot hver av de andre.\nBegge samarbeider: 3 hver. Begge sviker: 1 hver. Én sviker: 5 til svikeren, 0 til den andre.",
      principle: "Dominant strategi",
      theory: "I én enkelt duell gir svik høyere gevinst uansett hva den andre velger. Begge sviker i den eneste Nash-likevekten. Påvirket det som skjedde tidligere i kveld, hvem du stolte på?",
    },
  },
  {
    id: "felleskassen",
    title: "Felleskassen",
    theme: "Pareto-optimalitet + atferdsøkonomi",
    summary: "Alle får sjetonger og velger hvor mye de legger i en felles pott.",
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
    summary: "Hvor lite kan du tilby før den andre sier nei? Vi deler godteri, og så spiller vi etablert mot nykommer.",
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
    summary: "Kan vi treffe samme svar uten å snakke sammen? Etterpå blir det straffespark.",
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
    summary: "Vi byr på et glass med mynter, og så handler vi bruktbiler uten å vite hva vi kjøper.",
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
    summary: "Forhandling 1 mot 1. Først om pris, så om pris og leveringstid samtidig.",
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
    summary: "Lag på tre deler en gevinst. Etterpå stemmer vi over lunsjsted.",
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
    summary: "To plattformer. Velg én og se hvor de andre havner.",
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
  /** How the one answer per player is ranked. */
  scoreRule: ScoreRule | "matvalg";
  /** Optional per-player points computed after game-specific outcomes resolve. */
  fixedPoints?: Record<string, number>;
  /** How this game contributes to the season score. */
  points: "bonus" | "none";
  /** Optional event result. Null means the event has not happened yet. */
  outcome?: boolean | null;
};

/** Between-meeting games. Each player submits one answer in /meg. */
export const mellomspillTemplates: MellomspillTemplate[] = [
  {
    name: "3/4 av snittet (0–1000)",
    rules: "Velg et tall fra 0 til 1000. Den/de som kommer nærmest 3/4 av snittet, vinner.",
    scoreRule: "snitt34",
    points: "bonus",
    principle: "Iterert eliminering",
    theory: meanTheory,
    before: 1,
  },
  {
    name: "Matvalg",
    rules: foodRules,
    scoreRule: "matvalg",
    points: "bonus",
    principle: "Strategisk stemmegivning",
    theory: foodTheory,
    before: 2,
  },
  {
    name: "Tusenbeinet",
    rules: "Velg runden du ville stoppet i, fra 1 til 10. Svaret ditt sammenlignes med alle andres. I hvert par stopper den med lavest runde først: den får 3/4 av potten, den andre 1/4. Velger dere samme runde, får begge 1/4. Potten dobles fra 2 i runde 1.",
    scoreRule: "centipede",
    points: "bonus",
    principle: "Bakoverinduksjon",
    theory: "I runde 10 stopper du, så motparten stopper i 9, du i 8, og så videre. Subspillperfekt likevekt: stopp i runde 1. Nesten ingen gjør det, og de som venter, tjener mer (Rosenthal).",
    before: 3,
  },
  {
    name: "Stein, saks, papir",
    rules: "Velg stein, saks eller papir. Svaret ditt spilles én gang mot hver andres svar. Flest seire vinner.",
    scoreRule: "rps",
    points: "bonus",
    principle: "Blandet strategi",
    theory: "Ingen ren likevekt: alt kan slås. Eneste Nash-likevekt er 1/3 på hver. Mønstre blir straffet av de som gjetter dem.",
    before: 4,
  },
  {
    name: "Alle betaler",
    rules: "By 0–100 på en premie verdt 100. Alle betaler budet sitt. Høyeste bud vinner; ved likt høyeste bud deles premien. Høyest netto gevinst vinner.",
    scoreRule: "allPay",
    points: "bonus",
    principle: "All-pay-auksjon",
    theory: "Ingen ren likevekt: by du b, lønner det seg for noen å by b + 1. Med 12 stk byr hver i snitt 100/12, og samlet betaler budgiverne hele premien.",
    before: 5,
  },
  {
    name: "Krav",
    rules: "Krev 0–100 av 100. Svaret ditt sammenlignes med alle andres. Mot hver person får dere kravet deres hvis kravene til sammen er 100 eller mindre, ellers får dere 0. Høyest samlet gevinst vinner.",
    scoreRule: "nashDemand",
    points: "bonus",
    principle: "Nash demand game",
    theory: "Alle par der kravene summerer til nøyaktig 100, er Nash-likevekter. Teorien velger ikke. 50/50 er fokuspunktet de fleste lander på.",
    before: 6,
  },
  {
    name: "Forfremmelsen",
    rules: "Bruk 0–10 timer på innsats. Premien er 20. Sjansen din for å vinne er innsatsen din delt på all innsats. Gevinst minus innsats avgjør plasseringen.",
    scoreRule: "tullock",
    points: "bonus",
    principle: "Tullock-konkurranse",
    theory: "Likevekt: hver bruker 20 · (n − 1)/n². Med 12 stk: ca 1,5 time hver, til sammen 18,3 av premien på 20. Over 90 % brennes opp i innsats.",
    before: 7,
  },
  {
    name: "Reisedilemmaet",
    rules: "Velg et heltall fra 2 til 100. Svaret ditt sammenlignes med alle andres. For hvert par får laveste tall tallet sitt + 2, og høyeste tall laveste tall − 2. Like tall gir begge tallet. Høyest samlet gevinst vinner.",
    scoreRule: "traveler",
    points: "bonus",
    principle: "Iterert dominans vs Pareto",
    theory: "100 er aldri best: 99 slår det. Da er 99 aldri best, og så videre ned til 2. Eneste Nash-likevekt er (2, 2), selv om (100, 100) er bedre for alle (Basu).",
    before: 8,
  },
  {
    name: "Hjort eller hare",
    rules: "Velg hjort eller hare. Hjort gir 3 poeng hvis minst halvparten velger hjort, ellers 0. Hare gir alltid 1. Høyest gevinst vinner.",
    scoreRule: "stagHunt",
    points: "bonus",
    principle: "Stag hunt",
    theory: "To rene likevekter: alle hjort (3) og alle hare (1). Hjort er Pareto-best, hare er tryggest. Samme struktur som bankrun.",
    before: 9,
  },
  {
    name: "Pølsebua",
    rules: "Velg en plass fra 0 til 100 på en strand. Kundene er jevnt fordelt. Hver kunde går til nærmeste bua; ved lik avstand deles kunden. Flest kunder vinner.",
    scoreRule: "hotelling",
    points: "bonus",
    principle: "Hotelling",
    theory: "Med to buer er eneste likevekt at begge står på 50. Med mange buer finnes ingen ren likevekt. Derfor ligner partier og produkter på hverandre.",
    before: 10,
  },
  {
    name: "Hvor sikker er du?",
    rules: "Hvor stor er sjansen for minst én sekser på fire terningkast? Svar med en prosent fra 0 til 100. Vi bruker forventet Brier-score, som belønner svar nær den faktiske sannsynligheten.",
    scoreRule: "brier",
    points: "bonus",
    outcome: null,
    principle: "Proper scoring rule",
    theory: "Minst én sekser på fire kast har sannsynlighet 1 − (5/6)⁴ ≈ 51,8 %. Med utfallet fasit gir Brier-score lavest forventet tap når du oppgir sannsynligheten du faktisk tror på.",
    before: 11,
  },
  {
    name: "Fredagspils",
    rules: "Velg gå eller bli hjemme. Hvis under 60 % velger å gå, får de som går 2 poeng og de hjemme 1. Hvis minst 60 % går, får de som går 0 og de hjemme 1.",
    scoreRule: "pub",
    points: "bonus",
    outcome: null,
    principle: "Minoritetsspill (El Farol)",
    theory: "Ingen symmetrisk ren likevekt: går alle, er det kjipt, og blir alle hjemme, burde du gått. Folk må lære og tilpasse seg (Arthur).",
    before: 12,
  },
  {
    name: "Laveste unike tall",
    rules: "Velg et positivt heltall fra 1 til 1000. Laveste tall som bare én har valgt, vinner.",
    scoreRule: "lowestUnique",
    points: "bonus",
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

const theoryText = (r: Round) => [r.principle, r.theory, r.case && `Case: ${r.case}`].filter(Boolean).join("\n");

/**
 * Standard evening agenda from a template. One step per screen:
 * velkommen → oppgave → spill → resultat → teori → oppgave 2 → spill 2 → resultat 2 → vinner → ledertavle.
 * The first step reveals closed between-meeting games; no submissions on the projector. Theory and round 2 are secret, so nobody sees answers before playing.
 */
export function agendaFromTemplate(t: GameTemplate) {
  const base = { body: null, theory: null, secret: false, play: null, medium: null, theoryRef: null, round: null, recapId: null };
  const r1 = { play: t.round1.play, medium: t.round1.medium, round: 1 };
  const r2 = { play: t.round2.play, medium: t.round2.medium, round: 2 };
  return [
    { ...base, order: 0, time: "17:00", kind: "mellomspill", title: "Mellomspill" },
    { ...base, order: 1, time: "17:20", kind: "intro", title: "Velkommen", body: t.summary },
    { ...base, order: 2, time: "17:30", kind: "oppgave", title: `Oppgave: ${t.round1.game}`, body: t.round1.body, ...r1 },
    { ...base, order: 3, time: "17:40", kind: "spill", title: `Spill: ${t.round1.game}`, ...r1 },
    { ...base, order: 4, time: "18:00", kind: "resultat", title: "Resultat", ...r1 },
    {
      ...base,
      order: 5,
      time: "18:10",
      kind: "teori",
      title: `Teori: ${t.round1.principle}`,
      theory: theoryText(t.round1),
      theoryRef: `${t.id}:${t.round1.theorySlot ?? 1}`,
      secret: true,
    },
    { ...base, order: 6, time: "18:35", kind: "oppgave", title: `Oppgave: ${t.round2.game}`, body: t.round2.body, secret: true, ...r2 },
    { ...base, order: 7, time: "18:40", kind: "spill", title: `Spill: ${t.round2.game}`, secret: true, ...r2 },
    { ...base, order: 8, time: "19:00", kind: "resultat", title: "Resultat", secret: true, ...r2 },
    {
      ...base, order: 9, time: "19:05", kind: "teori", title: `Teori: ${t.round2.principle}`,
      theory: theoryText(t.round2), theoryRef: `${t.id}:${t.round2.theorySlot ?? 2}`, secret: true,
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
    theoryRef: `${t.id}:${t.round1.theorySlot ?? 1}`,
  };
}

/** Games for a meeting from a template. */
export function gamesFromTemplate(t: GameTemplate) {
  return [t.round1, t.round2].map((r, i) => ({
    name: r.game,
    mode: gameModeFor(r),
    scoreRule: r.scoreRule ?? null,
    order: i + 1,
    rulesText: r.body,
    play: r.play,
    medium: r.medium,
  }));
}
