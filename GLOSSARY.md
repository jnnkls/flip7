# Flip7 Tracker

Scorekeeping for the physical card game Flip 7: who played, which scoring cards they held each round, and who won. German UI terms are given in parentheses.

## Language

### People and games

**Player** (Spieler):
A person who takes part in games, identified by name, colour and emoji.
_Avoid_: User, Nutzer, account, profile

**Archived player** (archivierter Spieler):
A player who can no longer join new games but stays visible in past ones.
_Avoid_: Deleted player

**Game** (Spiel):
A sequence of rounds between a fixed set of players, ending when a winner is decided. At most one game is running at a time.
_Avoid_: Match, session, Partie

**Round** (Runde):
One deal of the game, in which every player ends up with exactly one result.
_Avoid_: Turn, hand

**Seat order** (Sitzreihenfolge):
The clockwise order of the players at the table, fixed when a game starts.

**Dealer** (Geber):
The player who deals a round. The role passes to the next player in seat order each round.

**Winner** (Gewinner):
The player with the sole highest total once at least one player has reached 200 points at the end of a round. A tie at the top means another round for everyone.

**Placement** (Platzierung):
A player's rank at the end of a game. Equal totals below first place share a rank (1, 2, 2, 4).

**Rematch** (Revanche):
A new game started with the same players as the one just finished.

**History** (Historie):
All finished games with all their rounds. Discarded games are not part of it.

### Cards and results

**Number card** (Zahlenkarte):
A card from 0 to 12. Only these count toward a Flip 7.

**Modifier card** (Bonuskarte):
One of +2, +4, +6, +8, +10 or ×2. Changes the score but never causes a bust.

**Action card** (Aktionskarte):
Freeze, Flip Three or Second Chance. Has no effect on scoring and is not recorded.

**Result** (Ergebnis):
What one player achieved in one round: either a set of number and modifier cards, or a bust.
_Avoid_: Entry, hand, score

**Empty result** (leeres Ergebnis):
A result with no cards and 0 points that is not a bust, for example when someone else gets an early Flip 7.

**Bust** (Verzockt):
A result worth 0 points because the player drew a number they already had. The cards held are not recorded.

**Flip 7**:
A result with seven different number cards, worth 15 extra points. It ends the round, so there is at most one per round.

**Round score** (Rundenpunkte):
Sum of number cards, doubled by ×2, plus the +2 to +10 modifiers, plus 15 for a Flip 7.

**Total** (Punktestand):
The sum of a player's round scores in a game.
