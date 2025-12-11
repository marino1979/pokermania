from django.contrib import admin
from .models import Player, Tournament, Match

@admin.register(Player)
class PlayerAdmin(admin.ModelAdmin):
    list_display = ('name', 'nickname', 'created_at')
    search_fields = ('name', 'nickname')

@admin.register(Tournament)
class TournamentAdmin(admin.ModelAdmin):
    list_display = ('name', 'date', 'buy_in', 'status', 'created_at')
    list_filter = ('status', 'date')
    search_fields = ('name',)

@admin.register(Match)
class MatchAdmin(admin.ModelAdmin):
    list_display = ('tournament', 'table_number', 'winner', 'created_at')
    list_filter = ('tournament',)
