# Poker Game Implementation - Status & Analysis

## 1. Terminologia: Match vs Hand (Mano)

### Situazione Attuale
- **Match** nel database rappresenta attualmente **UNA SINGOLA MANO** di poker
- Questo è un po' confuso perché normalmente:
  - **Tournament** = Torneo completo
  - **Match** = Partita tra giocatori (può contenere molte mani)
  - **Hand** = Singola mano di poker (preflop → river → showdown)

### Raccomandazione
Dovremmo rinominare per chiarezza:
- `Match` → `Hand` (rappresenta una singola mano)
- Aggiungere `Game` o `Table` per rappresentare una sessione di gioco con più mani

## 2. Dati Salvati - Analisi Completezza

### ✅ Dati Attualmente Salvati (nel modello Match/Hand)
```python
pot = DecimalField              # Piatto corrente
community_cards = JSONField     # Carte comuni [\"AH\", \"KD\", ...]
deck_state = JSONField          # Carte rimanenti nel mazzo
player_states = JSONField       # Stato di ogni giocatore
current_turn = ForeignKey       # Di chi è il turno
round_name = CharField          # preflop/flop/turn/river/showdown
winner = ForeignKey             # Vincitore finale
```

### ✅ Dati nel player_states (per ogni giocatore)
```python
{
  "player_id": {
    "hand": ["AH", "KD"],           # Carte del giocatore
    "chips": 1000,                  # Stack corrente
    "current_bet": 50,              # Puntata corrente nel round
    "folded": False,                # Se ha foldato
    "name": "Alice"                 # Nome (ridondante)
  }
}
```

### ❌ Dati MANCANTI per Tracciamento Completo

#### A. Storia delle Azioni
**Problema**: Non salviamo la sequenza di azioni
**Necessario**:
```python
action_history = JSONField  # Lista di tutte le azioni
# Esempio:
[
  {"player": "Alice", "action": "bet", "amount": 50, "round": "preflop"},
  {"player": "Bob", "action": "call", "amount": 50, "round": "preflop"},
  {"player": "Alice", "action": "check", "round": "flop"},
  ...
]
```

#### B. Posizioni e Blinds
**Problema**: Non tracciamo dealer button, small blind, big blind
**Necessario**:
```python
dealer_position = IntegerField       # Indice del dealer
small_blind_amount = DecimalField    # Importo SB
big_blind_amount = DecimalField      # Importo BB
small_blind_player = ForeignKey      # Chi paga SB
big_blind_player = ForeignKey        # Chi paga BB
```

#### C. Puntate per Round
**Problema**: `current_bet` viene sovrascritto, perdiamo la storia
**Necessario**: Tracciare puntate per ogni round
```python
# In player_states:
{
  "player_id": {
    "hand": [...],
    "chips": 1000,
    "bets_by_round": {
      "preflop": 50,
      "flop": 0,
      "turn": 100,
      "river": 0
    },
    "total_invested": 150,  # Totale messo nel piatto
    "folded": False,
    "folded_at_round": null  # In quale round ha foldato
  }
}
```

#### D. Side Pots
**Problema**: Non gestiamo all-in e side pots
**Necessario**:
```python
pots = JSONField  # Lista di piatti (main + side pots)
# Esempio:
[
  {"amount": 300, "eligible_players": ["1", "2", "3"]},
  {"amount": 100, "eligible_players": ["2", "3"]}  # Side pot
]
```

#### E. Timing e Metadata
**Problema**: Non tracciamo quando succedono le cose
**Necessario**:
```python
started_at = DateTimeField
ended_at = DateTimeField
duration_seconds = IntegerField
```

## 3. Implementazione Attuale - Cosa Funziona

### ✅ Implementato
1. **Distribuzione Carte**
   - Mazzo completo (52 carte)
   - Shuffle randomico
   - Deal 2 carte per giocatore
   - Salvataggio stato mazzo

2. **Gestione Round**
   - Progressione: preflop → flop → turn → river
   - Distribuzione carte comuni (3-1-1)
   - Cambio round_name

3. **Azioni Base**
   - Bet (con controllo chips)
   - Fold
   - Check
   - Call (implementato come bet)

4. **Gestione Turni**
   - Ciclo tra giocatori
   - current_turn tracking

5. **Valutazione Mani**
   - HandEvaluator con ranking base
   - Confronto mani al showdown
   - Assegnazione vincitore

6. **Gestione Piatto**
   - Accumulo puntate
   - Distribuzione al vincitore

### ⚠️ Implementato ma Semplificato

1. **Valutazione Mani**
   - **Problema**: L'evaluator è molto basico
   - **Manca**: 
     - Valutazione precisa di tutte le combinazioni
     - Kicker comparison
     - Gestione Ace-low straight
   - **Soluzione**: Usare libreria `treys` o `deuces`

2. **Gestione Turni**
   - **Problema**: Logica troppo semplice (solo ciclo)
   - **Manca**:
     - Riconoscimento fine betting round (tutti check/call)
     - Gestione giocatori foldati
     - Skip automatico giocatori all-in

3. **Betting Logic**
   - **Problema**: Non distingue bet/raise/call correttamente
   - **Manca**:
     - Min bet/raise validation
     - Max bet (pot limit, no limit)
     - All-in detection

## 4. Cosa Dobbiamo Implementare

### Priorità ALTA (Core Gameplay)

#### 4.1 Blinds e Ante
```python
# In Match model:
small_blind = DecimalField(default=5)
big_blind = DecimalField(default=10)
ante = DecimalField(default=0)

# In start_game:
def post_blinds(match):
    # Identificare SB e BB in base al dealer button
    # Detrarre chips
    # Aggiungere al pot
    # Aggiungere a action_history
```

#### 4.2 Betting Round Completo
```python
def is_betting_round_complete(match):
    # Tutti hanno agito almeno una volta
    # Tutti hanno puntato lo stesso importo O hanno foldato O sono all-in
    # Return True/False

def get_next_active_player(match, current_player):
    # Skip giocatori foldati
    # Skip giocatori all-in
    # Return next player
```

#### 4.3 Action History
```python
action_history = JSONField(default=list)

def record_action(match, player_id, action_type, amount=0):
    match.action_history.append({
        'player_id': player_id,
        'action': action_type,  # 'fold', 'check', 'call', 'bet', 'raise'
        'amount': amount,
        'round': match.round_name,
        'timestamp': datetime.now().isoformat()
    })
    match.save()
```

#### 4.4 Migliorare HandEvaluator
**Opzione 1**: Implementare manualmente (complesso)
**Opzione 2**: Usare libreria esistente
```python
# Installare: pip install treys
from treys import Card, Evaluator

evaluator = Evaluator()
board = [Card.new('Ah'), Card.new('Kd'), Card.new('Jc')]
hand = [Card.new('Qs'), Card.new('Ts')]
score = evaluator.evaluate(board, hand)
```

### Priorità MEDIA (Funzionalità Avanzate)

#### 4.5 Side Pots
```python
def calculate_pots(match):
    # Ordinare giocatori per chips invested
    # Creare main pot
    # Creare side pots per all-in
    # Return lista di pots con eligible players
```

#### 4.6 All-In Management
```python
# In player_states:
"is_all_in": False

def handle_all_in(match, player_id):
    state = match.player_states[player_id]
    state['is_all_in'] = True
    # Calcolare side pots
    # Aggiornare pot structure
```

#### 4.7 Multi-Hand Support
```python
# Nuovo modello:
class Game(models.Model):
    tournament = ForeignKey(Tournament)
    players = ManyToManyField(Player)
    current_hand = ForeignKey('Hand', null=True)
    hands_played = IntegerField(default=0)
    dealer_button_position = IntegerField(default=0)

class Hand(models.Model):  # Rinominare Match
    game = ForeignKey(Game)
    hand_number = IntegerField()
    # ... tutti i campi attuali di Match
```

### Priorità BASSA (Nice to Have)

#### 4.8 Statistiche
```python
# In Player model:
hands_played = IntegerField(default=0)
hands_won = IntegerField(default=0)
total_winnings = DecimalField(default=0)
biggest_pot = DecimalField(default=0)
```

#### 4.9 Replay/History
```python
def get_hand_replay(hand_id):
    # Ricostruire la mano step-by-step
    # Usare action_history
    # Return lista di stati
```

#### 4.10 Timer/Clock
```python
time_bank = IntegerField(default=30)  # secondi per azione
time_used = IntegerField(default=0)
```

## 5. Difficoltà e Considerazioni

### 🔴 DIFFICILE
1. **Side Pots**: Logica complessa, molti edge cases
2. **Hand Evaluation**: Implementazione da zero è error-prone
3. **Betting Logic**: Molte regole (min raise, pot limit, etc.)

### 🟡 MEDIA
1. **Blinds**: Logica chiara ma richiede attenzione
2. **Turn Management**: Gestire folded/all-in players
3. **Multi-Hand**: Ristrutturazione database

### 🟢 FACILE
1. **Action History**: Solo logging
2. **Statistiche**: Semplici calcoli
3. **Timing**: Metadata aggiuntivi

## 6. Raccomandazioni Immediate

### Step 1: Rinominare e Ristrutturare
```python
# Creare migration per rinominare Match → Hand
# Aggiungere Game model
```

### Step 2: Aggiungere Campi Essenziali
```python
# In Hand model:
action_history = JSONField(default=list)
small_blind = DecimalField(default=5)
big_blind = DecimalField(default=10)
dealer_button_position = IntegerField(default=0)
```

### Step 3: Migliorare Betting Logic
```python
# Implementare:
- is_betting_round_complete()
- get_next_active_player()
- validate_action()
- calculate_min_raise()
```

### Step 4: Integrare Libreria per Hand Evaluation
```bash
pip install treys
```

### Step 5: Testare con Simulazioni
```python
# Creare test cases per:
- Heads-up (2 players)
- Multi-way (3+ players)
- All-in scenarios
- Side pots
```

## 7. Conclusione

**Stato Attuale**: Abbiamo un MVP funzionante per singole mani semplici.

**Cosa Manca per Produzione**:
- Blinds obbligatori
- Betting logic completa
- Side pots
- Hand evaluation robusta
- Multi-hand support

**Prossimi Passi Consigliati**:
1. Aggiungere action_history (facile, molto utile)
2. Implementare blinds (necessario)
3. Migliorare betting round logic (importante)
4. Integrare treys per hand evaluation (raccomandato)
5. Ristrutturare per multi-hand (quando necessario)
