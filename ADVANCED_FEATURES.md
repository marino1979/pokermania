# Advanced Poker Features - Implementation Guide

## Overview
This document describes the three advanced features implemented for the PokerMania application:
1. **Time Limit & Time Bank**
2. **Sit Out Mode**
3. **Win Odds Calculator (TV Style)**

---

## 1. ⏱️ Time Limit & Time Bank

### Description
Players have a limited time (30 seconds) to make their action. They can request additional time using their "time bank".

### Implementation Details

#### Database Fields
- `Match.last_action_timestamp` (DateTimeField): Tracks when the last action was taken

#### Player State Fields
```json
{
  "time_bank": 30  // Seconds of extra time available
}
```

### API Endpoints

#### Request Time Extension
```http
POST /api/matches/{id}/request_time/
Content-Type: application/json

{
  "player_id": 1
}
```

**Response:**
- Success: Returns updated match state
- Error 400: "Not your turn" or "No time bank remaining"

### How It Works
1. Each player starts with 30 seconds of time bank
2. When a player's turn starts, `last_action_timestamp` is updated
3. Frontend can calculate elapsed time: `now() - last_action_timestamp`
4. If player requests time, they use 30 seconds from their time bank
5. The timestamp is reset, giving them a fresh 30-second window

### Frontend Integration
```javascript
// Calculate time remaining
const timeElapsed = (Date.now() - new Date(match.last_action_timestamp)) / 1000;
const timeRemaining = 30 - timeElapsed;

// Show time bank button if player has time available
if (playerState.time_bank > 0 && timeRemaining < 5) {
  showTimeBankButton();
}
```

---

## 2. 🪑 Sit Out Mode

### Description
Players can toggle "sit out" mode to temporarily step away from the game. While sitting out:
- They automatically fold (or check if possible) when it's their turn
- They still pay blinds when required
- They remain in the game but don't actively play

### Implementation Details

#### Player State Fields
```json
{
  "is_sit_out": false  // Boolean flag
}
```

### API Endpoints

#### Toggle Sit Out
```http
POST /api/matches/{id}/toggle_sit_out/
Content-Type: application/json

{
  "player_id": 1
}
```

**Response:**
- Success: Returns updated match state with toggled `is_sit_out` flag
- Error 400: "Player not in match"

### How It Works
1. Player calls `toggle_sit_out` endpoint
2. `is_sit_out` flag is toggled in player state
3. When it's their turn, `_check_auto_actions()` is called
4. If sitting out:
   - If they can check (current_bet == player_current_bet): Auto-check
   - Otherwise: Auto-fold
5. Action is recorded with "(sit-out)" suffix
6. Turn automatically advances to next player

### Backend Logic
```python
def _check_auto_actions(self, match):
    """Check if current player needs to auto-fold (sit out)"""
    if not match.current_turn:
        return

    state = match.player_states[str(match.current_turn.id)]
    
    if state.get('is_sit_out', False):
        current_bet = self._get_current_bet(match)
        player_bet = state.get('current_bet', 0)
        
        if current_bet == player_bet:
            # Auto-check
            self._record_action(match, match.current_turn.id, 'check (sit-out)', 0)
        else:
            # Auto-fold
            state['folded'] = True
            match.player_states[str(match.current_turn.id)] = state
            self._record_action(match, match.current_turn.id, 'fold (sit-out)', 0)
        
        self._next_turn(match)
        # ... continue checking next player
```

---

## 3. 📊 Win Odds Calculator (TV Style)

### Description
Calculate and display real-time win probabilities for each player, similar to what you see on televised poker. Odds are recalculated after each betting round (preflop, flop, turn, river).

### Implementation Details

#### Algorithm: Monte Carlo Simulation
The `OddsCalculator` class uses Monte Carlo simulation to estimate win probabilities:
1. Takes current community cards and player hands
2. Randomly deals remaining community cards 1000 times
3. Evaluates each simulation to determine winner
4. Calculates win percentage for each player

#### Player State Fields
```json
{
  "win_probability": 45.2  // Percentage (0-100)
}
```

### Engine Class

#### OddsCalculator
```python
from poker.engine import OddsCalculator

# Calculate odds
odds = OddsCalculator.calculate_odds(
    community_cards=['AH', 'KD', 'QC'],  # Current board
    player_hands={
        '1': ['AS', 'KH'],  # Player 1's hand
        '2': ['2D', '7C']   # Player 2's hand
    },
    deck_cards=remaining_deck,  # Remaining cards
    simulations=1000  # Number of simulations (default: 1000)
)

# Result: {'1': 78.5, '2': 21.5}
```

### When Odds Are Calculated
Odds are automatically recalculated:
1. **Preflop**: After cards are dealt
2. **Flop**: After 3 community cards are revealed
3. **Turn**: After 4th community card
4. **River**: After 5th community card

### Performance
- **1000 simulations**: ~100-200ms (recommended for production)
- **500 simulations**: ~50-100ms (good for testing)
- **10000 simulations**: ~1-2s (very accurate, use for analytics)

### Frontend Display
```javascript
// Display odds for each player
{players.map(player => (
  <div key={player.id}>
    <span>{player.name}</span>
    {!player.folded && (
      <span className="odds">
        Win: {player.win_probability}%
      </span>
    )}
  </div>
))}
```

### Admin/Spectator Mode
For admin or spectator views, you can show:
- Win probability bars (like on TV)
- Hand strength indicators
- Equity percentages

Example visualization:
```
Alice (AA): ████████████████ 78.5%
Bob (72o):  ████ 21.5%
```

---

## Testing

### Run Simulation
```powershell
.\venv\Scripts\python backend\manage.py simulate_game
```

This will demonstrate:
- Win odds calculation at preflop and flop
- Sit-out auto-folding
- Time bank tracking

### Expected Output
```
============================================================
PREFLOP (With Win Odds)
============================================================
Round: PREFLOP
Pot: €15
Community Cards: []

Players:
  Alice: Hand=['AH', 'KH'], Chips=€1000, Bet=€0 (Win: 35.2%) [TB: 30s]
  Bob: Hand=['QD', 'JC'], Chips=€995, Bet=€5 (Win: 32.1%) [TB: 30s]
  Charlie: Hand=['2D', '7C'], Chips=€990, Bet=€10 (Win: 32.7%) [TB: 30s]

>>> Charlie toggles SIT OUT
>>> Charlie is SIT OUT -> Auto Folding...

============================================================
FLOP (New Odds)
============================================================
Round: FLOP
Pot: €25
Community Cards: ['AS', 'KS', '3H']

Players:
  Alice: Hand=['AH', 'KH'], Chips=€990, Bet=€10 (Win: 89.3%) [TB: 30s]
  Bob: Hand=['QD', 'JC'], Chips=€995, Bet=€5 (Win: 10.7%) [TB: 30s]
  Charlie: Hand=['2D', '7C'], Chips=€990, Bet=€10 [TB: 30s] [FOLDED, SIT-OUT]
```

---

## API Summary

### New Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/matches/{id}/request_time/` | POST | Request time extension |
| `/api/matches/{id}/toggle_sit_out/` | POST | Toggle sit-out mode |

### Updated Response Fields

#### Match Object
```json
{
  "last_action_timestamp": "2025-11-22T22:00:00Z",
  "player_states": {
    "1": {
      "hand": ["AH", "KH"],
      "chips": 990,
      "current_bet": 10,
      "folded": false,
      "is_all_in": false,
      "is_sit_out": false,
      "time_bank": 30,
      "win_probability": 78.5,
      "name": "Alice"
    }
  }
}
```

---

## Future Enhancements

### Time Limit
- [ ] Configurable time limits per tournament
- [ ] Time bank refills (e.g., +30s every 10 hands)
- [ ] Different time limits for different betting rounds
- [ ] Auto-fold when time expires

### Sit Out
- [ ] Auto sit-out after X hands of inactivity
- [ ] Sit out for specific number of hands
- [ ] Return from sit-out notification

### Odds Calculator
- [ ] Cache results for identical board states
- [ ] Show hand strength categories (strong, medium, weak)
- [ ] Display outs and pot odds
- [ ] Historical odds tracking for analysis

---

## Notes

### Performance Considerations
- Odds calculation runs on the backend to prevent cheating
- Use lower simulation counts (500) for faster response times
- Consider caching odds for identical game states

### Security
- Never send hole cards to clients who shouldn't see them
- Odds are calculated server-side only
- Time limits are enforced server-side

### UX Recommendations
- Show countdown timer prominently
- Highlight time bank button when time is low
- Use color coding for odds (green = good, red = bad)
- Animate odds changes between rounds
