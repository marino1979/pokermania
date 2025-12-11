import os
import sys
import django

# Setup Django environment
backend_path = os.path.join(os.path.dirname(__file__), 'backend')
sys.path.insert(0, backend_path)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'pokermania_backend.settings')
django.setup()

from poker.models import Player, Tournament, Match
from poker.engine import Deck, Card
from poker.views import MatchViewSet
from rest_framework.test import APIRequestFactory

def print_state(match, title):
    print(f"\n--- {title} ---")
    print(f"Round: {match.round_name}")
    print(f"Pot: {match.pot}")
    print(f"Community Cards: {match.community_cards}")
    print("Players:")
    for pid, state in match.player_states.items():
        p = Player.objects.get(id=pid)
        print(f"  {p.name}: Hand={state['hand']}, Chips={state['chips']}, Bet={state['current_bet']}, Folded={state['folded']}")

def simulate():
    print("Setting up demo match...")
    
    # Create Players
    p1, _ = Player.objects.get_or_create(name="Alice", nickname="Ace")
    p2, _ = Player.objects.get_or_create(name="Bob", nickname="Bluffer")
    
    # Create Tournament
    t, _ = Tournament.objects.get_or_create(name="Demo Tournament", buy_in=100, date="2025-01-01 12:00:00")
    
    # Create Match
    match = Match.objects.create(tournament=t)
    match.players.add(p1, p2)
    match.save()
    
    print(f"Created Match {match.id} with {p1.name} and {p2.name}")
    
    # Instantiate ViewSet to use its logic
    view = MatchViewSet()
    view.action_map = {'post': 'start_game'}
    view.request = APIRequestFactory().post('/')
    view.format_kwarg = None
    
    # 1. Start Game
    print("\n>>> Starting Game...")
    # We can't easily call view.start_game directly with a mock request without more setup, 
    # so let's replicate the logic or use the view properly.
    # Let's try to use the logic directly for simulation simplicity and clarity.
    
    deck = Deck()
    match.deck_state = [str(c) for c in deck.cards]
    
    player_states = {}
    for player in [p1, p2]:
        hand = [str(c) for c in deck.deal(2)]
        player_states[str(player.id)] = {
            'hand': hand,
            'chips': 1000,
            'current_bet': 0,
            'folded': False,
            'name': player.name
        }
    
    match.player_states = player_states
    match.deck_state = [str(c) for c in deck.cards]
    match.pot = 0
    match.community_cards = []
    match.round_name = 'preflop'
    match.current_turn = p1
    match.save()
    
    print_state(match, "PREFLOP")
    
    # 2. Alice Bets
    print(f"\n>>> {p1.name} Bets 50")
    state = match.player_states[str(p1.id)]
    state['chips'] -= 50
    state['current_bet'] += 50
    match.pot = float(match.pot) + 50
    match.player_states[str(p1.id)] = state
    match.current_turn = p2
    match.save()
    
    print_state(match, "AFTER BET")
    
    # 3. Bob Calls
    print(f"\n>>> {p2.name} Calls 50")
    state = match.player_states[str(p2.id)]
    state['chips'] -= 50
    state['current_bet'] += 50
    match.pot = float(match.pot) + 50
    match.player_states[str(p2.id)] = state
    match.current_turn = p1 # Back to P1
    match.save()
    
    # Next Round: Flop
    print("\n>>> Dealing FLOP...")
    deck_cards = match.deck_state
    # Burn 1 (simulate)
    # Deal 3
    flop = deck_cards[-3:]
    match.community_cards.extend(flop)
    match.deck_state = deck_cards[:-3]
    match.round_name = 'flop'
    match.save()
    
    print_state(match, "FLOP")
    
    # 4. Check Check
    print("\n>>> Both Check")
    # Turn
    print("\n>>> Dealing TURN...")
    deck_cards = match.deck_state
    turn = deck_cards[-1]
    match.community_cards.append(turn)
    match.deck_state = deck_cards[:-1]
    match.round_name = 'turn'
    match.save()
    
    print_state(match, "TURN")
    
    # River
    print("\n>>> Dealing RIVER...")
    deck_cards = match.deck_state
    river = deck_cards[-1]
    match.community_cards.append(river)
    match.deck_state = deck_cards[:-1]
    match.round_name = 'river'
    match.save()
    
    print_state(match, "RIVER")
    
    print("\nSimulation Complete!")

if __name__ == "__main__":
    simulate()
