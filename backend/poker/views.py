from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone
from datetime import timedelta
from .models import Player, Tournament, Match
from .serializers import PlayerSerializer, TournamentSerializer, MatchSerializer
from .engine import Deck, HandEvaluator, Card, OddsCalculator

class PlayerViewSet(viewsets.ModelViewSet):
    queryset = Player.objects.all()
    serializer_class = PlayerSerializer

class TournamentViewSet(viewsets.ModelViewSet):
    queryset = Tournament.objects.all()
    serializer_class = TournamentSerializer

class MatchViewSet(viewsets.ModelViewSet):
    queryset = Match.objects.all()
    serializer_class = MatchSerializer

    def create(self, request, *args, **kwargs):
        print(f"DEBUG: create match data: {request.data}")
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        
        # Handle players M2M
        players = request.data.get('players', [])
        print(f"DEBUG: players to add: {players}")
        if players:
            match = Match.objects.get(pk=serializer.data['id'])
            match.players.set(players)
            match.save()
            print(f"DEBUG: Match {match.id} players count: {match.players.count()}")
            
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)


    def _record_action(self, match, player_id, action_type, amount=0):
        """Record an action in the action history"""
        player_state = match.player_states.get(str(player_id), {})
        player_name = player_state.get('name', 'Unknown')
        current_stack = player_state.get('chips', 0)
        
        match.action_history.append({
            'player_id': str(player_id),
            'player_name': player_name,
            'action': action_type,
            'amount': float(amount),
            'stack': float(current_stack),
            'round': match.round_name,
            'timestamp': timezone.now().isoformat()
        })
        match.last_action_timestamp = timezone.now()

    def _calculate_odds(self, match):
        """Calculate win probability for active players"""
        # TEMPORARILY DISABLED: Too slow for synchronous requests
        # Will be implemented as async background task
        return
        
        active_hands = {}
        for pid, state in match.player_states.items():
            if not state['folded']:
                active_hands[pid] = state['hand']
        
        if len(active_hands) < 2:
            return
            
        odds = OddsCalculator.calculate_odds(
            match.community_cards,
            active_hands,
            match.deck_state,
            simulations=10000  # High accuracy
        )
        
        # Update player states with odds
        for pid, win_prob in odds.items():
            match.player_states[pid]['win_probability'] = win_prob

    def _post_blinds(self, match):
        """Post small and big blinds"""
        players = list(match.players.all())
        if len(players) < 2:
            return
        
        if len(players) == 2:
            sb_idx = match.dealer_position
            bb_idx = (match.dealer_position + 1) % len(players)
        else:
            sb_idx = (match.dealer_position + 1) % len(players)
            bb_idx = (match.dealer_position + 2) % len(players)
        
        sb_player = players[sb_idx]
        bb_player = players[bb_idx]
        
        # Post small blind
        sb_state = match.player_states[str(sb_player.id)]
        sb_amount = min(float(match.small_blind), sb_state['chips'])
        sb_state['chips'] -= sb_amount
        sb_state['current_bet'] = sb_amount
        match.pot = float(match.pot) + sb_amount
        match.player_states[str(sb_player.id)] = sb_state
        self._record_action(match, sb_player.id, 'small_blind', sb_amount)
        
        # Post big blind
        bb_state = match.player_states[str(bb_player.id)]
        bb_amount = min(float(match.big_blind), bb_state['chips'])
        bb_state['chips'] -= bb_amount
        bb_state['current_bet'] = bb_amount
        match.pot = float(match.pot) + bb_amount
            
        match.pot = float(match.pot) + bb_amount
        match.player_states[str(bb_player.id)] = bb_state
        self._record_action(match, bb_player.id, 'big_blind', bb_amount)
        
        # First to act
        players_list = list(match.players.all())
        first_to_act_idx = (bb_idx + 1) % len(players_list)
        match.current_turn = players_list[first_to_act_idx]
        
        # Check if first player is sitting out OR is a bot
        self._check_auto_actions(match)

    def _check_auto_actions(self, match):
        """Handle auto-actions for sit-out players and bots"""
        if not match.current_turn:
            return

        player_id = str(match.current_turn.id)
        state = match.player_states.get(player_id, {})
        
        # Check if player is a bot
        # DISABLED: User wants to control all players manually
        is_bot = False  # match.current_turn.is_bot
        
        if state.get('is_sit_out', False) or is_bot:
            current_bet = self._get_current_bet(match)
            player_bet = state.get('current_bet', 0)
            to_call = current_bet - player_bet
            player_chips = state.get('chips', 0)
            
            action_type = 'fold'
            amount = 0
            
            if is_bot:
                # Simple Bot Logic
                if to_call == 0:
                    action_type = 'check'
                elif to_call <= player_chips * 0.1: # Call if cheap (<= 10% of stack)
                    action_type = 'call'
                    amount = to_call
                else:
                    action_type = 'fold'
            else:
                # Sit-out logic (Auto-check or Fold)
                if to_call == 0:
                    action_type = 'check'
                else:
                    action_type = 'fold'
            
            # Execute action
            if action_type == 'check':
                self._record_action(match, match.current_turn.id, 'check (auto)', 0)
            elif action_type == 'call':
                state['chips'] -= amount
                state['current_bet'] += amount
                match.pot = float(match.pot) + amount
                match.player_states[player_id] = state
                self._record_action(match, match.current_turn.id, 'call (auto)', amount)
            elif action_type == 'fold':
                state['folded'] = True
                match.player_states[player_id] = state
                self._record_action(match, match.current_turn.id, 'fold (auto)', 0)
            
            # Move to next turn
            self._next_turn(match)

    @action(detail=True, methods=['post'])
    def start_game(self, request, pk=None):
        match = self.get_object()
        if match.players.count() < 2:
            return Response({'error': 'Not enough players'}, status=status.HTTP_400_BAD_REQUEST)
        
        deck = Deck()
        match.deck_state = [str(c) for c in deck.cards]
        
        player_states = {}
        starting_chips = request.data.get('starting_chips', 1000)
        
        for player in match.players.all():
            hand = [str(c) for c in deck.deal(2)]
            player_states[str(player.id)] = {
                'hand': hand,
                'chips': starting_chips,
                'current_bet': 0,
                'folded': False,
                'is_all_in': False,
                'is_sit_out': False,
                'time_bank': 30, # Initial time bank seconds
                'win_probability': 0,
                'name': player.name
            }
        
        match.player_states = player_states
        match.deck_state = [str(c) for c in deck.cards]
        match.pot = 0
        match.community_cards = []
        match.round_name = 'preflop'
        match.action_history = []
        match.last_action_timestamp = timezone.now()
        
        match.small_blind = request.data.get('small_blind', 5)
        match.big_blind = request.data.get('big_blind', 10)
        match.dealer_position = request.data.get('dealer_position', 0)
        
        # Log dealer and blinds positions
        players_list = list(match.players.all())
        dealer_player = players_list[match.dealer_position]
        
        if len(players_list) == 2:
            sb_idx = match.dealer_position
            bb_idx = (match.dealer_position + 1) % len(players_list)
        else:
            sb_idx = (match.dealer_position + 1) % len(players_list)
            bb_idx = (match.dealer_position + 2) % len(players_list)
        
        sb_player = players_list[sb_idx]
        bb_player = players_list[bb_idx]
        
        match.action_history.append({
            'type': 'game_info',
            'dealer': dealer_player.name,
            'small_blind_player': sb_player.name,
            'big_blind_player': bb_player.name,
            'timestamp': timezone.now().isoformat()
        })
        
        # Calculate initial odds
        self._calculate_odds(match)
        
        self._post_blinds(match)
        
        match.save()
        return Response(MatchSerializer(match).data)

    @action(detail=True, methods=['post'])
    def toggle_sit_out(self, request, pk=None):
        match = self.get_object()
        player_id = request.data.get('player_id')
        
        if not player_id:
            return Response({'error': 'Player ID required'}, status=status.HTTP_400_BAD_REQUEST)
            
        state = match.player_states.get(str(player_id))
        if not state:
             return Response({'error': 'Player not in match'}, status=status.HTTP_400_BAD_REQUEST)
             
        state['is_sit_out'] = not state.get('is_sit_out', False)
        match.player_states[str(player_id)] = state
        match.save()
        
        # If it's their turn, trigger auto-action
        if str(match.current_turn.id) == str(player_id):
            self._check_auto_actions(match)
            
        return Response(MatchSerializer(match).data)

    @action(detail=True, methods=['post'])
    def request_time(self, request, pk=None):
        match = self.get_object()
        player_id = request.data.get('player_id')
        
        if str(match.current_turn.id) != str(player_id):
            return Response({'error': 'Not your turn'}, status=status.HTTP_400_BAD_REQUEST)
            
        state = match.player_states.get(str(player_id))
        time_bank = state.get('time_bank', 0)
        
        if time_bank <= 0:
            return Response({'error': 'No time bank remaining'}, status=status.HTTP_400_BAD_REQUEST)
            
        # Add 30 seconds extension
        state['time_bank'] -= 30
        if state['time_bank'] < 0: state['time_bank'] = 0
        
        # Update timestamp to give them more time
        # Effectively we just reset the 'last_action_timestamp' so the countdown restarts?
        # Or we just track that they used it. For now, let's just track usage.
        # The frontend will use 'last_action_timestamp' to show countdown.
        # If we want to extend the allowed time, we don't change timestamp, but the frontend logic needs to know.
        # Simpler: Reset timestamp to now, effectively giving them a fresh 30s (standard turn time)
        match.last_action_timestamp = timezone.now()
        match.player_states[str(player_id)] = state
        match.save()
        
        return Response(MatchSerializer(match).data)

    def _get_current_bet(self, match):
        max_bet = 0
        for state in match.player_states.values():
            if not state['folded']:
                max_bet = max(max_bet, state.get('current_bet', 0))
        return max_bet

    def _is_betting_round_complete(self, match):
        active_players = [p for p in match.player_states.values() 
                         if not p['folded'] and not p.get('is_all_in', False)]
        
        if len(active_players) <= 1:
            return True
        
        current_bet = self._get_current_bet(match)
        for state in active_players:
            if state.get('current_bet', 0) != current_bet:
                return False
        
        # Count only non-blind actions (call, check, bet, raise, fold)
        round_actions = [a for a in match.action_history 
                        if a.get('round') == match.round_name 
                        and a.get('action') not in ['small_blind', 'big_blind']]
        
        # Everyone must have acted (excluding blinds)
        if len(round_actions) < len(active_players):
            return False
            
        return True

    @action(detail=True, methods=['post'])
    def player_action(self, request, pk=None):
        match = self.get_object()
        player_id = request.data.get('player_id')
        action_type = request.data.get('type')
        amount = request.data.get('amount', 0)
        
        if not player_id:
            return Response({'error': 'Player ID required'}, status=status.HTTP_400_BAD_REQUEST)
            
        if str(match.current_turn.id) != str(player_id):
            return Response({'error': 'Not your turn'}, status=status.HTTP_400_BAD_REQUEST)

        # Check time limit (30s)
        # time_elapsed = (timezone.now() - match.last_action_timestamp).total_seconds()
        # if time_elapsed > 30:
        #    # Strict enforcement? Or just warning?
        #    # For MVP, let's allow it but maybe flag it?
        #    pass

        player_state = match.player_states.get(str(player_id))
        current_bet = self._get_current_bet(match)
        player_current_bet = player_state.get('current_bet', 0)
        to_call = current_bet - player_current_bet
        
        if action_type == 'fold':
            player_state['folded'] = True
            self._record_action(match, player_id, 'fold', 0)
            
        elif action_type == 'check':
            if to_call > 0:
                return Response({'error': 'Cannot check, must call or fold'}, status=status.HTTP_400_BAD_REQUEST)
            self._record_action(match, player_id, 'check', 0)
            
        elif action_type == 'call':
            call_amount = min(to_call, player_state['chips'])
            player_state['chips'] -= call_amount
            player_state['current_bet'] += call_amount
            match.pot = float(match.pot) + call_amount
            if player_state['chips'] == 0: player_state['is_all_in'] = True
            self._record_action(match, player_id, 'call', call_amount)
            
        elif action_type in ['bet', 'raise']:
            bet_amount = float(amount)
            if bet_amount > player_state['chips']:
                return Response({'error': 'Not enough chips'}, status=status.HTTP_400_BAD_REQUEST)
            
            # Determine if this is a bet or raise
            # Bet = first aggressive action in the round (current_bet == 0 or only blinds)
            # Raise = aggressive action after a bet/raise
            
            # Check if there's been a bet this round (excluding blinds)
            round_actions = [a for a in match.action_history if a.get('round') == match.round_name]
            has_bet_this_round = any(a.get('action') in ['bet', 'raise'] for a in round_actions)
            
            if current_bet == 0 or (match.round_name == 'preflop' and not has_bet_this_round):
                # This is a BET
                actual_action = 'bet'
                min_amount = float(match.big_blind)
                if bet_amount < min_amount and bet_amount < player_state['chips']:
                    return Response({'error': f'Minimum bet is {min_amount}'}, status=status.HTTP_400_BAD_REQUEST)
            else:
                # This is a RAISE
                actual_action = 'raise'
                # Minimum raise = current_bet + last_raise_amount (or big_blind if first raise)
                # For simplicity: min_raise = current_bet + big_blind
                min_raise = current_bet + float(match.big_blind)
                total_to_put = bet_amount  # This is the TOTAL amount player is putting in
                if total_to_put < min_raise and bet_amount < player_state['chips']:
                    return Response({'error': f'Minimum raise to {min_raise}'}, status=status.HTTP_400_BAD_REQUEST)
            
            player_state['chips'] -= bet_amount
            player_state['current_bet'] += bet_amount
            match.pot = float(match.pot) + bet_amount
            if player_state['chips'] == 0: player_state['is_all_in'] = True
            self._record_action(match, player_id, actual_action, bet_amount)
        
        match.player_states[str(player_id)] = player_state
        print(f"DEBUG: Action {action_type} completed for player {player_id}")
        
        self._next_turn(match)
        print(f"DEBUG: Next turn set to {match.current_turn}")
        
        if self._is_betting_round_complete(match):
            print(f"DEBUG: Betting round complete, moving to next round")
            self._next_round(match)
        
        match.save()
        return Response(MatchSerializer(match).data)

    def _next_turn(self, match):
        players = list(match.players.all())
        current_idx = players.index(match.current_turn)
        
        # Check if all remaining players are all-in or folded
        active_players = [p for p in match.player_states.values() 
                         if not p['folded']]
        players_can_act = [p for p in active_players if not p.get('is_all_in', False)]
        
        # If 0 players can act (all are all-in), go straight to showdown
        if len(players_can_act) == 0:
            # Deal remaining cards and go to showdown
            while match.round_name != 'showdown':
                self._next_round(match)
            return
        
        for i in range(1, len(players) + 1):
            next_idx = (current_idx + i) % len(players)
            next_player = players[next_idx]
            state = match.player_states[str(next_player.id)]
            
            if not state['folded'] and not state.get('is_all_in', False):
                match.current_turn = next_player
                # Check if this player is sitting out
                self._check_auto_actions(match)
                return

    def _next_round(self, match):
        print(f"DEBUG: _next_round called. Current round: {match.round_name}")
        deck_cards = match.deck_state
        
        for pid, state in match.player_states.items():
            state['current_bet'] = 0
            match.player_states[pid] = state
        
        if match.round_name == 'preflop':
            match.round_name = 'flop'
            if len(deck_cards) >= 3:
                print(f"DEBUG: Dealing FLOP. Deck size before: {len(deck_cards)}")
                match.community_cards.extend(deck_cards[-3:])
                match.deck_state = deck_cards[:-3]
                print(f"DEBUG: Flop dealt. Community cards: {match.community_cards}")
            
        elif match.round_name == 'flop':
            match.round_name = 'turn'
            if len(deck_cards) >= 1:
                print(f"DEBUG: Dealing TURN. Deck size before: {len(deck_cards)}")
                match.community_cards.append(deck_cards[-1])
                match.deck_state = deck_cards[:-1]
            
        elif match.round_name == 'turn':
            match.round_name = 'river'
            if len(deck_cards) >= 1:
                match.community_cards.append(deck_cards[-1])
                match.deck_state = deck_cards[:-1]
            
        elif match.round_name == 'river':
            match.round_name = 'showdown'
            self._evaluate_winner(match)
            return
        
        # Recalculate odds for new round
        self._calculate_odds(match)
        
        # First to act
        players = list(match.players.all())
        for i in range(1, len(players) + 1):
            idx = (match.dealer_position + i) % len(players)
            player = players[idx]
            state = match.player_states[str(player.id)]
            if not state['folded'] and not state.get('is_all_in', False):
                match.current_turn = player
                self._check_auto_actions(match)
                break

    def _evaluate_winner(self, match):
        best_score = 10000
        winner_id = None
        community_cards_objs = [Card.from_string(c) for c in match.community_cards]
        
        for pid, state in match.player_states.items():
            if state['folded']: continue
            hand_objs = [Card.from_string(c) for c in state['hand']]
            all_cards = hand_objs + community_cards_objs
            score = HandEvaluator.evaluate(all_cards)
            if score < best_score:
                best_score = score
                winner_id = pid
                
        if winner_id:
            match.winner_id = int(winner_id)
            winner_state = match.player_states[winner_id]
            pot_amount = float(match.pot)
            winner_state['chips'] += pot_amount
            match.pot = 0
            match.player_states[winner_id] = winner_state
            
            hand_rank = HandEvaluator.get_rank_class(best_score)
            winner_name = winner_state.get('name', f'Player {winner_id}')
            
            # Record win action
            self._record_action(match, winner_id, 'win', pot_amount)
            
            # Add winner announcement to action history
            match.action_history.append({
                'type': 'winner_announcement',
                'winner_id': str(winner_id),
                'winner_name': winner_name,
                'hand_rank': hand_rank,
                'pot': pot_amount,
                'timestamp': timezone.now().isoformat()
            })
            
            print(f"Winner: {winner_name} with {hand_rank}")
            match.save()
