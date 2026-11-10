# Makefile for Django service only

COMPOSE = podman compose -f ../compose.yaml
DJANGO = $(COMPOSE) exec web python manage.py

MANAGE = $(PYTHON) manage.py
PIP = pip

.DEFAULT_GOAL := help

help:
	@echo "Transcendence - available commands:"
	@echo ""
	@echo "  make install        Install Python dependencies"
	@echo "  make freeze         Update requirements.txt"
	@echo "  make check          Run Django system checks"
	@echo "  make makemigrations Create Django migrations"
	@echo "  make migrate        Apply Django migrations"
	@echo "  make superuser      Create a Django superuser"
	@echo "  make runback        Start Django development server"
	@echo "  make shell          Open Django shell"
	@echo "  make test           Run Django tests"
	@echo "  make clean          Remove Python cache files"
	@echo ""

install:
	$(PIP) install -r requirements.txt

freeze:
	$(PIP) freeze > requirements.txt

checkmigrations:
	$(DJANGO) makemigrations --check

makemigrations:
	$(DJANGO) makemigrations
	podman cp web:/app/core/migrations/. ./core/migrations/

migrate:
	$(DJANGO) migrate

build:
	$(COMPOSE) up -d --build

check:
	$(DJANGO) check


superuser:
	$(DJANGO) createsuperuser

shell:
	$(DJANGO) shell

tests:
	$(DJANGO) test --keepdb

test:
	$(DJANGO) test $(TEST) --keepdb

clean:
	find . -type d -name "__pycache__" -exec rm -rf {} +
	find . -type f -name "*.pyc" -delete

fclean: clean

precommit:
	@echo "à voir ce qu'on ajoute"
	@echo "linter"
	@echo "format checker"
	@echo "tests ..."

fixtures:
	@echo "Loading fixtures..."
	$(DJANGO) loaddata \
		fixtures/users.json \
		fixtures/games.json \
		fixtures/friendships.json \
		fixtures/parties.json \
		fixtures/party_members.json \
		fixtures/matchmaking_queues.json \
		fixtures/game_sessions.json \
		fixtures/game_session_participants.json \
		fixtures/chat_conversations.json \
		fixtures/chat_conversation_members.json \
		fixtures/chat_messages.json

dump-fixtures:
	@echo "Dumping fixtures..."
	make dump-users
	make dump-games
	make dump-friendships
	make dump-party
	make dump-partymembers
	make dump-matchmakingqueues
	make dump-gamesession
	make dump-gamesessionparticipants
	make dump-chatconversations
	make dump-chatconversationmembers
	make dump-chatmessage

dump-users:
	$(DJANGO) dumpdata core.User --indent 2 > fixtures/users.json

dump-games:
	$(DJANGO) dumpdata core.Game --indent 2 > fixtures/games.json

dump-friendships:
	$(DJANGO) dumpdata core.Friendship --indent 2 > fixtures/friendships.json

dump-party:
	$(DJANGO) dumpdata core.Party --indent 2 > fixtures/parties.json

dump-partymembers:
	$(DJANGO) dumpdata core.PartyMember --indent 2 > fixtures/party_members.json

dump-matchmakinqueues:
	$(DJANGO) dumpdata core.MatchmakingQueue --indent 2 > fixtures/matchmaking_queues.json

dump-gamesession:
	$(DJANGO) dumpdata core.GameSession --indent 2 > fixtures/game_sessions.json

dump-gamesessionparticipants:
	$(DJANGO) dumpdata core.GameSessionParticipant --indent 2 > fixtures/game_session_participants.json

dump-chatconversations:
	$(DJANGO) dumpdata core.ChatConversation --indent 2 > fixtures/chat_conversations.json

dump-chatconversationmembers:
	$(DJANGO) dumpdata core.ChatConversationMember --indent 2 > fixtures/chat_conversation_members.json

dump-chatmessage:
	$(DJANGO) dumpdata core.ChatMessage --indent 2 > fixtures/chat_messages.json

retest:
	cd .. && $(MAKE) re && $(MAKE) -C "$(CURDIR)" test

logs-avatar:
	$(COMPOSE) logs --tail=100 web | grep -E "avatar|Avatar|ERROR|Traceback"

.PHONY: help install freeze checkmigrations makemigrations migrate build check superuser shell test clean fclean precommit fixtures dump-fixtures
