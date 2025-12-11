from django.db import models

class Player(models.Model):
    name = models.CharField(max_length=100)
    nickname = models.CharField(max_length=100, blank=True, null=True)
    is_bot = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.nickname or self.name

class Tournament(models.Model):
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
    ]

    name = models.CharField(max_length=200)
    date = models.DateTimeField()
    buy_in = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open')
    players = models.ManyToManyField(Player, related_name='tournaments', blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.get_status_display()})"

class Match(models.Model):
    tournament = models.ForeignKey(Tournament, on_delete=models.CASCADE, related_name='matches')
    players = models.ManyToManyField(Player, related_name='matches')
    winner = models.ForeignKey(Player, on_delete=models.SET_NULL, null=True, blank=True, related_name='won_matches')
    table_number = models.IntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    
    # Game State
    pot = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    community_cards = models.JSONField(default=list)  # List of card strings e.g. ["AH", "KD"]
    deck_state = models.JSONField(default=list)       # Remaining cards in deck
    player_states = models.JSONField(default=dict)    # {player_id: {hand: [], chips: 1000, bet: 0, folded: False}}
    current_turn = models.ForeignKey(Player, on_delete=models.SET_NULL, null=True, blank=True, related_name='current_turn_matches')
    round_name = models.CharField(max_length=20, default='preflop') # preflop, flop, turn, river, showdown
    
    # Blinds and Position
    small_blind = models.DecimalField(max_digits=10, decimal_places=2, default=5.00)
    big_blind = models.DecimalField(max_digits=10, decimal_places=2, default=10.00)
    dealer_position = models.IntegerField(default=0)  # Index in players list
    
    # Action History
    action_history = models.JSONField(default=list)  # [{player_id, action, amount, round, timestamp}]
    
    # Time Management
    last_action_timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Match {self.id} - {self.tournament.name}"
