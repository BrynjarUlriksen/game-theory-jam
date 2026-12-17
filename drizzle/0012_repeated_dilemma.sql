ALTER TABLE "dilemma_move" ADD COLUMN "turn" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "game" ADD COLUMN "dilemma_turn" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "dilemma_move" DROP CONSTRAINT "dilemma_move_game_id_player_id_opponent_id_pk";--> statement-breakpoint
ALTER TABLE "dilemma_move" ADD CONSTRAINT "dilemma_move_game_id_player_id_opponent_id_turn_pk" PRIMARY KEY("game_id","player_id","opponent_id","turn");--> statement-breakpoint
-- Keep game IDs and agenda slots. Never reinterpret existing moves, results or assignments.
DO $$
DECLARE
  mid integer;
  old_intro constant text := 'Samarbeide eller svike? Vi spiller fangens dilemma, først én gang og så om igjen.';
  old_single constant text := 'Alle møter alle. Velg samarbeid eller svik i skjul.
Begge samarbeider: 3 hver. Begge svik: 1 hver. Én sviker: 5 til svikeren, 0 til den andre.';
  old_pairs constant text := 'Samme spill mot samme person. Etter hver runde kaster vi terning: 6 betyr slutt. Dere får snakke sammen.';
  old_single_theory constant text := 'Dominant strategi
Svik gir mer uansett hva den andre gjør. Da svikter begge og får 1, når begge kunne fått 3. (Svik, svik) er eneste Nash-likevekt.
Case: To konsulenthus på samme anbud. Begge kutter pris og sitter igjen med null margin.';
  old_pairs_theory constant text := 'Gjentatte spill
Når ingen vet hvilken runde som er den siste, kan samarbeid være en likevekt. Svik i dag blir straffet i morgen. Tit-for-tat vant Axelrods turnering: start snilt, gjør det motparten gjorde sist.
Case: Fast kunde vs engangsoppdrag. Med en fast kunde lønner det seg ikke å ta for mye betalt i dag.';
  intro constant text := 'Kan du stole på den som sitter overfor deg? Dere spiller fangens dilemma i par.';
  pairs constant text := 'Sett dere sammen to og to. Snakk sammen, og velg så samarbeid eller svik i skjul.
Begge samarbeider: 3 hver. Begge sviker: 1 hver. Én sviker: 5 til svikeren, 0 til den andre.
Spillederen kan beholde parene, bytte par eller stoppe. Gevinstene summeres.';
  finale constant text := 'Velg samarbeid eller svik i skjul én gang mot hver av de andre.
Begge samarbeider: 3 hver. Begge sviker: 1 hver. Én sviker: 5 til svikeren, 0 til den andre.';
  pairs_theory constant text := 'Gjentatte spill
Svik kan gi mer nå, men koste deg samarbeid neste gang. Hva var et løfte verdt da dere kunne møtes igjen?';
  finale_theory constant text := 'Dominant strategi
I én enkelt duell gir svik høyere gevinst uansett hva den andre velger. Begge sviker i den eneste Nash-likevekten. Påvirket det som skjedde tidligere i kveld, hvem du stolte på?';
BEGIN
  SELECT id INTO mid FROM meeting WHERE number=1 AND status='planlagt' AND current_agenda_item_id IS NULL
    AND theory_ref='svik-eller-samarbeid:1' AND theme='Dominant strategi + gjentatte spill'
    AND summary=old_intro AND rules=old_single AND theory=old_single_theory FOR UPDATE;
  IF mid IS NULL THEN RETURN; END IF;

  PERFORM id FROM game WHERE meeting_id=mid FOR UPDATE;
  IF (SELECT count(*) FROM game WHERE meeting_id=mid AND kind='kveld') <> 2 OR
    (SELECT count(DISTINCT g."order") FROM game g WHERE meeting_id=mid AND kind='kveld'
      AND status='planlagt' AND medium='app' AND mode='mobil' AND groups IS NULL AND game_master_id IS NULL
      AND ((g."order"=1 AND name='Fangens dilemma' AND play='rundbord' AND score_rule='dilemma' AND rules_text=old_single)
        OR (g."order"=2 AND name='Fangens dilemma, gjentatt' AND play='1v1' AND score_rule IS NULL AND rules_text=old_pairs))
      AND NOT EXISTS (SELECT 1 FROM game_player WHERE game_id=g.id)
      AND NOT EXISTS (SELECT 1 FROM dilemma_move WHERE game_id=g.id)
      AND NOT EXISTS (SELECT 1 FROM game_score WHERE game_id=g.id)
      AND NOT EXISTS (SELECT 1 FROM result WHERE game_id=g.id)) <> 2 THEN RETURN; END IF;

  -- Match the original content, not item numbers: earlier seeds used a different offset.
  PERFORM id FROM agenda_item WHERE meeting_id=mid FOR UPDATE;
  IF (SELECT count(*) FROM agenda_item WHERE meeting_id=mid AND kind IN ('intro','oppgave','spill','resultat','teori')) <> 8 OR
    (SELECT count(DISTINCT (kind,round)) FROM agenda_item WHERE meeting_id=mid AND (
      (kind='intro' AND body=old_intro) OR
      (kind='teori' AND title='Teori: Dominant strategi' AND theory=old_single_theory AND theory_ref='svik-eller-samarbeid:1' AND secret) OR
      (medium='app' AND ((round=1 AND play='rundbord' AND NOT secret AND (
        (kind='oppgave' AND title='Oppgave: Fangens dilemma' AND body=old_single) OR
        (kind='spill' AND title='Spill: Fangens dilemma') OR (kind='resultat' AND theory IS NULL))) OR
      (round=2 AND play='1v1' AND secret AND (
        (kind='oppgave' AND title='Oppgave: Fangens dilemma, gjentatt' AND body=old_pairs) OR
        (kind='spill' AND title='Spill: Fangens dilemma, gjentatt') OR
        (kind='resultat' AND theory=old_pairs_theory AND theory_ref='svik-eller-samarbeid:2'))))))) <> 8 THEN RETURN; END IF;

  UPDATE meeting SET theme='Gjentatte spill + dominant strategi', summary=intro, rules=pairs,
    theory=pairs_theory, theory_ref='svik-eller-samarbeid:2' WHERE id=mid;
  UPDATE game SET "order"=1, score_rule='dilemmaRepeated', rules_text=pairs WHERE meeting_id=mid AND kind='kveld' AND play='1v1';
  UPDATE game SET "order"=2, name='Alle mot alle', rules_text=finale WHERE meeting_id=mid AND kind='kveld' AND play='rundbord';
  IF EXISTS (SELECT 1 FROM agenda_item WHERE meeting_id=mid AND kind='intro' AND time='17:00') AND
     EXISTS (SELECT 1 FROM agenda_item WHERE meeting_id=mid AND kind='mellomspill' AND time IN ('17:00','17:20')) THEN
    UPDATE agenda_item SET time='17:00' WHERE meeting_id=mid AND kind='mellomspill' AND time='17:20';
    UPDATE agenda_item SET time='17:20' WHERE meeting_id=mid AND kind='intro';
  END IF;
  UPDATE agenda_item SET body=intro WHERE meeting_id=mid AND kind='intro';
  UPDATE agenda_item SET title='Teori: Gjentatte spill', theory=pairs_theory, theory_ref='svik-eller-samarbeid:2'
    WHERE meeting_id=mid AND kind='teori';
  UPDATE agenda_item SET play=CASE round WHEN 1 THEN '1v1' ELSE 'rundbord' END,
    title=CASE WHEN kind='resultat' THEN title ELSE (CASE kind WHEN 'oppgave' THEN 'Oppgave: ' ELSE 'Spill: ' END) ||
      (CASE round WHEN 1 THEN 'Fangens dilemma, gjentatt' ELSE 'Alle mot alle' END) END,
    body=CASE WHEN kind<>'oppgave' THEN body WHEN round=1 THEN pairs ELSE finale END,
    theory=CASE WHEN kind='resultat' AND round=2 THEN finale_theory ELSE theory END,
    theory_ref=CASE WHEN kind='resultat' AND round=2 THEN 'svik-eller-samarbeid:1' ELSE theory_ref END
    WHERE meeting_id=mid AND round IN (1,2) AND kind IN ('oppgave','spill','resultat');
END $$;
