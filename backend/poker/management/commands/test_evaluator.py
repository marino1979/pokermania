from django.core.management.base import BaseCommand
from poker.engine import Card, HandEvaluator

class Command(BaseCommand):
    help = 'Test hand evaluation with treys library'

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS('\n=== Testing Hand Evaluator ===\n'))
        
        # Test 1: Royal Flush
        self.stdout.write("Test 1: Royal Flush")
        royal_flush = [
            Card('A', 'H'), Card('K', 'H'), Card('Q', 'H'), 
            Card('J', 'H'), Card('10', 'H'), Card('2', 'D'), Card('3', 'C')
        ]
        score1 = HandEvaluator.evaluate(royal_flush)
        rank1 = HandEvaluator.get_rank_class(score1)
        self.stdout.write(f"  Cards: AH KH QH JH 10H 2D 3C")
        self.stdout.write(f"  Score: {score1}")
        self.stdout.write(f"  Rank: {rank1}\n")
        
        # Test 2: Four of a Kind
        self.stdout.write("Test 2: Four of a Kind")
        four_kind = [
            Card('A', 'H'), Card('A', 'D'), Card('A', 'C'), 
            Card('A', 'S'), Card('K', 'H'), Card('2', 'D'), Card('3', 'C')
        ]
        score2 = HandEvaluator.evaluate(four_kind)
        rank2 = HandEvaluator.get_rank_class(score2)
        self.stdout.write(f"  Cards: AH AD AC AS KH 2D 3C")
        self.stdout.write(f"  Score: {score2}")
        self.stdout.write(f"  Rank: {rank2}\n")
        
        # Test 3: Full House
        self.stdout.write("Test 3: Full House")
        full_house = [
            Card('K', 'H'), Card('K', 'D'), Card('K', 'C'),
            Card('Q', 'H'), Card('Q', 'D'), Card('2', 'S'), Card('3', 'C')
        ]
        score3 = HandEvaluator.evaluate(full_house)
        rank3 = HandEvaluator.get_rank_class(score3)
        self.stdout.write(f"  Cards: KH KD KC QH QD 2S 3C")
        self.stdout.write(f"  Score: {score3}")
        self.stdout.write(f"  Rank: {rank3}\n")
        
        # Test 4: High Card
        self.stdout.write("Test 4: High Card")
        high_card = [
            Card('A', 'H'), Card('K', 'D'), Card('Q', 'C'),
            Card('J', 'S'), Card('9', 'H'), Card('7', 'D'), Card('2', 'C')
        ]
        score4 = HandEvaluator.evaluate(high_card)
        rank4 = HandEvaluator.get_rank_class(score4)
        self.stdout.write(f"  Cards: AH KD QC JS 9H 7D 2C")
        self.stdout.write(f"  Score: {score4}")
        self.stdout.write(f"  Rank: {rank4}\n")
        
        # Test 5: Compare hands
        self.stdout.write(self.style.SUCCESS('\n=== Comparison Test ==='))
        self.stdout.write(f"Royal Flush score: {score1}")
        self.stdout.write(f"Four of a Kind score: {score2}")
        self.stdout.write(f"Full House score: {score3}")
        self.stdout.write(f"High Card score: {score4}\n")
        
        self.stdout.write("In treys, LOWER score is BETTER:")
        scores = [
            (score1, "Royal Flush"),
            (score2, "Four of a Kind"),
            (score3, "Full House"),
            (score4, "High Card")
        ]
        sorted_scores = sorted(scores, key=lambda x: x[0])
        
        for i, (score, name) in enumerate(sorted_scores, 1):
            self.stdout.write(f"  {i}. {name} (score: {score})")
        
        self.stdout.write(self.style.SUCCESS('\n✓ Hand evaluation test complete!'))
