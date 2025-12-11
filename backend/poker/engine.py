import random
from collections import Counter

# Keep our custom Card and Deck for compatibility
SUITS = ['H', 'D', 'C', 'S']  # Hearts, Diamonds, Clubs, Spades
RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']
RANK_VALUES = {r: i for i, r in enumerate(RANKS, 2)}

class Card:
    def __init__(self, rank, suit):
        self.rank = rank
        self.suit = suit

    def __str__(self):
        return f"{self.rank}{self.suit}"

    def __repr__(self):
        return self.__str__()

    @property
    def value(self):
        return RANK_VALUES[self.rank]

    @staticmethod
    def from_string(card_str):
        """Convert string like 'AH' or '10D' to Card object"""
        if len(card_str) == 2:
            return Card(card_str[0], card_str[1])
        else:
            return Card(card_str[:-1], card_str[-1])
    
    def to_treys_card(self):
        """Convert to treys Card format"""
        try:
            from treys import Card as TreysCard
            # treys uses format like 'Ah', 'Kd', 'Ts' (T for 10)
            rank_map = {
                '10': 'T',
                'J': 'J',
                'Q': 'Q', 
                'K': 'K',
                'A': 'A'
            }
            treys_rank = rank_map.get(self.rank, self.rank)
            treys_suit = self.suit.lower()
            return TreysCard.new(treys_rank + treys_suit)
        except ImportError:
            return None

class Deck:
    def __init__(self):
        self.cards = [Card(r, s) for s in SUITS for r in RANKS]
        self.shuffle()

    def shuffle(self):
        random.shuffle(self.cards)

    def deal(self, n=1):
        return [self.cards.pop() for _ in range(n)]

class HandEvaluator:
    """
    Hand evaluator with fallback to treys library if available.
    Lower score is better (like in treys).
    """
    
    @staticmethod
    def evaluate(cards):
        """
        Evaluate a poker hand.
        Returns a score where LOWER is BETTER (like treys).
        """
        try:
            from treys import Card as TreysCard, Evaluator as TreysEvaluator
            
            # Convert our cards to treys format
            treys_cards = []
            for card in cards:
                if isinstance(card, Card):
                    treys_card = card.to_treys_card()
                    if treys_card:
                        treys_cards.append(treys_card)
                else:
                    # If it's already a string, convert to our Card first
                    our_card = Card.from_string(str(card))
                    treys_card = our_card.to_treys_card()
                    if treys_card:
                        treys_cards.append(treys_card)
            
            if len(treys_cards) < 5:
                return 10000  # Worst possible hand
            
            evaluator = TreysEvaluator()
            
            # For 7 cards (5 community + 2 hole), treys finds best 5-card hand
            if len(treys_cards) == 7:
                board = treys_cards[:5]
                hand = treys_cards[5:7]
                score = evaluator.evaluate(board, hand)
            elif len(treys_cards) >= 5:
                # Use best 5 cards
                score = evaluator.evaluate(treys_cards[:5], [])
            else:
                score = 10000
            
            return score
            
        except ImportError:
            # Fallback to basic evaluator
            return HandEvaluator._basic_evaluate(cards)
    
    @staticmethod
    def _basic_evaluate(cards):
        """
        Basic fallback evaluator (original implementation).
        Returns tuple (rank_class, high_cards) where HIGHER is BETTER.
        """
        if not cards:
            return (0, [])

        values = sorted([c.value if isinstance(c, Card) else Card.from_string(str(c)).value 
                        for c in cards], reverse=True)
        suits = [c.suit if isinstance(c, Card) else Card.from_string(str(c)).suit 
                for c in cards]
        counts = Counter(values)
        counts_suits = Counter(suits)
        
        is_flush = max(counts_suits.values()) >= 5
        is_straight = False
        
        unique_values = sorted(list(set(values)), reverse=True)
        for i in range(len(unique_values) - 4):
            if unique_values[i] - unique_values[i+4] == 4:
                is_straight = True
                break
        
        if set([14, 2, 3, 4, 5]).issubset(set(values)):
            is_straight = True

        if 4 in counts.values():
            return (8, values)
        if 3 in counts.values() and 2 in counts.values():
            return (7, values)
        if is_flush:
            return (6, values)
        if is_straight:
            return (5, values)
        if 3 in counts.values():
            return (4, values)
        if list(counts.values()).count(2) >= 2:
            return (3, values)
        if 2 in counts.values():
            return (2, values)
        
        return (1, values)
    
    @staticmethod
    def get_rank_class(score):
        """Get human-readable hand rank from score"""
        try:
            from treys import Evaluator as TreysEvaluator
            evaluator = TreysEvaluator()
            return evaluator.class_to_string(evaluator.get_rank_class(score))
        except ImportError:
            # Fallback for basic evaluator
            rank_names = {
                9: "Straight Flush",
                8: "Four of a Kind",
                7: "Full House",
                6: "Flush",
                5: "Straight",
                4: "Three of a Kind",
                3: "Two Pair",
                2: "Pair",
                1: "High Card"
            }
            if isinstance(score, tuple):
                return rank_names.get(score[0], "Unknown")
            return "Unknown"

class OddsCalculator:
    @staticmethod
    def calculate_odds(community_cards, player_hands, deck_cards, simulations=1000):
        """
        Calculate win probability for each player using Monte Carlo simulation.
        
        Args:
            community_cards (list): List of card strings ['AH', 'KD', ...]
            player_hands (dict): Dict of {player_id: ['2H', '3D']}
            deck_cards (list): List of remaining card strings
            simulations (int): Number of simulations to run
            
        Returns:
            dict: {player_id: win_probability_float}
        """
        import copy
        
        wins = {pid: 0 for pid in player_hands.keys()}
        ties = {pid: 0 for pid in player_hands.keys()}
        
        # Convert strings to objects once for performance
        comm_objs = [Card.from_string(c) for c in community_cards]
        hand_objs = {pid: [Card.from_string(c) for c in cards] for pid, cards in player_hands.items()}
        deck_objs = [Card.from_string(c) for c in deck_cards]
        
        cards_needed = 5 - len(comm_objs)
        if cards_needed < 0: cards_needed = 0
        
        if cards_needed == 0:
            # No simulation needed, just evaluate
            OddsCalculator._evaluate_single_run(comm_objs, hand_objs, wins, ties, 1)
            return {pid: (wins[pid] + ties[pid]) / 1.0 for pid in wins} # 1.0 or 100%
            
        for _ in range(simulations):
            # Randomly select remaining community cards
            sim_deck = list(deck_objs) # Shallow copy is enough for list of immutable objects
            random.shuffle(sim_deck)
            sim_community = comm_objs + sim_deck[:cards_needed]
            
            OddsCalculator._evaluate_single_run(sim_community, hand_objs, wins, ties, 1)
            
        # Calculate percentages
        results = {}
        for pid in wins:
            # Win + Tie share
            results[pid] = round((wins[pid] + ties[pid]) / simulations * 100, 1)
            
        return results

    @staticmethod
    def _evaluate_single_run(community, hands, wins, ties, weight):
        best_score = 10000
        winners = []
        
        for pid, hand in hands.items():
            score = HandEvaluator.evaluate(hand + community)
            if score < best_score:
                best_score = score
                winners = [pid]
            elif score == best_score:
                winners.append(pid)
        
        if len(winners) == 1:
            wins[winners[0]] += weight
        else:
            # Split pot (tie)
            split_weight = weight / len(winners)
            for w in winners:
                ties[w] += split_weight
