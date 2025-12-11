from django.core.management.base import BaseCommand
from django.utils import timezone
from poker.models import Player, Tournament, Match
from poker.engine import Deck
from datetime import datetime


class Command(BaseCommand):
    help = 'Simulates a poker game to test the engine'

    def print_state(self, match, title):
        self.stdout.write(f"\n{'='*60}")
        self.stdout.write(f"{title}")
        self.stdout.write(f"{'='*60}")
        self.stdout.write(f"Round: {match.round_name.upper()}")
        self.stdout.write(f"Pot: €{match.pot}")
        self.stdout.write(f"Community Cards: {match.community_cards}")
        self.stdout.write(f"Dealer Position: {match.dealer_position}")
        self.stdout.write(f"Current Turn: {match.current_turn.name if match.current_turn else 'None'}")
        self.stdout.write(f"\nPlayers:")
        for pid, state in match.player_states.items():
            p = Player.objects.get(id=pid)
            status_flags = []
            if state['folded']: status_flags.append('FOLDED')
            if state.get('is_all_in', False): status_flags.append('ALL-IN')
            if state.get('is_sit_out', False): status_flags.append('SIT-OUT')
            
            status = f" [{', '.join(status_flags)}]" if status_flags else ""
            odds = f" (Win: {state.get('win_probability', 0)}%)" if not state['folded'] else ""
            time_bank = f" [TB: {state.get('time_bank', 30)}s]"
            
            self.stdout.write(f"  {p.name}: Hand={state['hand']}, Chips=€{state['chips']}, Bet=€{state['current_bet']}{odds}{time_bank}{status}")
        
        if match.action_history:
            self.stdout.write(f"\nRecent Actions:")
            for action in match.action_history[-5:]:
                p = Player.objects.get(id=action['player_id'])
                amt_str = f" €{action['amount']}" if action['amount'] > 0 else ""
                self.stdout.write(f"  [{action['round']}] {p.name}: {action['action']}{amt_str}")

    def handle(self, *args, **options):
        self.stdout.write("\n" + "="*60)
        self.stdout.write("POKER GAME SIMULATION - Advanced Features")
        self.stdout.write("="*60)
        
        # Create Players
        p1, _ = Player.objects.get_or_create(name="Alice", nickname="Ace")
        p2, _ = Player.objects.get_or_create(name="Bob", nickname="Bluffer")
        p3, _ = Player.objects.get_or_create(name="Charlie", nickname="The Rock")
        
        # Create Tournament
        t, _ = Tournament.objects.get_or_create(
            name="Demo Tournament",
            defaults={'buy_in': 100, 'date': datetime.now()}
        )
        
        # Create Match
        match = Match.objects.create(tournament=t, small_blind=5, big_blind=10)
        match.players.add(p1, p2, p3)
        match.save()
        
        # Start Game
        self.stdout.write("\n>>> Starting Game...")
        
        # We need to use the ViewSet logic to get odds calculated
        # Since we can't easily call the viewset action from command without request mocking,
        # we'll manually trigger the calculation helper we added to views.py?
        # No, we can just instantiate the viewset and call helper methods if we import them,
        # OR we can replicate the setup logic here using the new OddsCalculator directly.
        
        deck = Deck()
        match.deck_state = [str(c) for c in deck.cards]
        
        player_states = {}
        for player in [p1, p2, p3]:
            hand = [str(c) for c in deck.deal(2)]
            player_states[str(player.id)] = {
                'hand': hand,
                'chips': 1000,
                'current_bet': 0,
                'folded': False,
                'is_all_in': False,
                'is_sit_out': False,
                'time_bank': 30,
                'win_probability': 0,
                'name': player.name
            }
        
        match.player_states = player_states
        match.deck_state = [str(c) for c in deck.cards]
        match.pot = 0
        match.community_cards = []
        match.round_name = 'preflop'
        match.action_history = []
        match.dealer_position = 0
        match.last_action_timestamp = timezone.now()
        
        # Calculate Initial Odds
        from poker.engine import OddsCalculator
        active_hands = {pid: state['hand'] for pid, state in player_states.items()}
        odds = OddsCalculator.calculate_odds([], active_hands, match.deck_state, simulations=500)
        for pid, win_prob in odds.items():
            match.player_states[pid]['win_probability'] = win_prob
            
        # Post blinds manually
        players_list = [p1, p2, p3]
        sb_idx = 1
        bb_idx = 2
        
        # SB
        sb_player = players_list[sb_idx]
        sb_state = match.player_states[str(sb_player.id)]
        sb_state['chips'] -= 5
        sb_state['current_bet'] = 5
        match.pot = 5
        match.player_states[str(sb_player.id)] = sb_state
        match.action_history.append({
            'player_id': str(sb_player.id), 'action': 'small_blind', 'amount': 5, 'round': 'preflop', 'timestamp': datetime.now().isoformat()
        })
        
        # BB
        bb_player = players_list[bb_idx]
        bb_state = match.player_states[str(bb_player.id)]
        bb_state['chips'] -= 10
        bb_state['current_bet'] = 10
        match.pot = 15
        match.player_states[str(bb_player.id)] = bb_state
        match.action_history.append({
            'player_id': str(bb_player.id), 'action': 'big_blind', 'amount': 10, 'round': 'preflop', 'timestamp': datetime.now().isoformat()
        })
        
        match.current_turn = p1
        match.save()
        
        self.print_state(match, "PREFLOP (With Win Odds)")
        
        # Test Sit Out
        self.stdout.write(f"\n>>> {p3.name} toggles SIT OUT")
        state = match.player_states[str(p3.id)]
        state['is_sit_out'] = True
        match.player_states[str(p3.id)] = state
        match.save()
        
        # Alice calls
        self.stdout.write(f"\n>>> {p1.name} Calls €10")
        state = match.player_states[str(p1.id)]
        state['chips'] -= 10
        state['current_bet'] = 10
        match.pot = 25
        match.player_states[str(p1.id)] = state
        match.current_turn = p2
        match.save()
        
        # Bob checks
        self.stdout.write(f"\n>>> {p2.name} Checks")
        match.current_turn = p3 # Should be Charlie
        match.save()
        
        # Charlie is Sit Out -> Should Auto Fold (Simulating View Logic)
        self.stdout.write(f"\n>>> {p3.name} is SIT OUT -> Auto Folding...")
        state = match.player_states[str(p3.id)]
        state['folded'] = True
        match.player_states[str(p3.id)] = state
        match.action_history.append({
            'player_id': str(p3.id), 'action': 'fold (sit-out)', 'amount': 0, 'round': 'preflop', 'timestamp': datetime.now().isoformat()
        })
        match.save()
        
        # Flop
        self.stdout.write("\n>>> Dealing FLOP...")
        deck_cards = match.deck_state
        flop = deck_cards[-3:]
        match.community_cards.extend(flop)
        match.deck_state = deck_cards[:-3]
        match.round_name = 'flop'
        
        # Recalculate Odds
        active_hands = {pid: state['hand'] for pid, state in match.player_states.items() if not state['folded']}
        odds = OddsCalculator.calculate_odds(match.community_cards, active_hands, match.deck_state, simulations=500)
        for pid, win_prob in odds.items():
            match.player_states[pid]['win_probability'] = win_prob
            
        match.save()
        
        self.print_state(match, "FLOP (New Odds)")
        
        self.stdout.write("\n>>> Both players check...")
        # Simplified: just move to turn
        
        # Turn
        self.stdout.write("\n>>> Dealing TURN...")
        deck_cards = match.deck_state
        turn = deck_cards[-1]
        match.community_cards.append(turn)
        match.deck_state = deck_cards[:-1]
        match.round_name = 'turn'
        match.save()
        
        self.print_state(match, "TURN")
        
        # River
        self.stdout.write("\n>>> Dealing RIVER...")
        deck_cards = match.deck_state
        river = deck_cards[-1]
        match.community_cards.append(river)
        match.deck_state = deck_cards[:-1]
        match.round_name = 'river'
        match.save()
        
        self.print_state(match, "RIVER")
        
        self.stdout.write("\n" + "="*60)
        self.stdout.write("SIMULATION COMPLETE!")
        self.stdout.write("="*60)
        self.stdout.write(f"\nMatch ID: {match.id}")
        self.stdout.write(f"Total Actions Recorded: {len(match.action_history)}")
        self.stdout.write(f"View in admin: http://localhost:8000/admin/poker/match/{match.id}/")
