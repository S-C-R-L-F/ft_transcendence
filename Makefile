PYTHON = python
MANAGE = $(PYTHON) backend/manage.py
PIP = pip

.DEFAULT_GOAL := help

help:
	@echo "Transcendence - available commands:"
	@echo ""
	@echo "  make install       Install Python dependencies"
	@echo "  make freeze        Update requirements.txt"
	@echo "  make check         Run Django system checks"
	@echo "  make makemigrations Create Django migrations"
	@echo "  make migrate       Apply Django migrations"
	@echo "  make superuser     Create a Django superuser"
	@echo "  make runback       Start Django development server"
	@echo "  make shell         Open Django shell"
	@echo "  make test          Run Django tests"
	@echo "  make clean         Remove Python cache files"
	@echo ""

install:
	$(PIP) install -r requirements.txt

freeze:
	$(PIP) freeze > requirements.txt

check:
	$(MANAGE) check

makemigrations:
	$(MANAGE) makemigrations

migrate:
	$(MANAGE) migrate

superuser:
	$(MANAGE) createsuperuser

runback:
	$(MANAGE) runserver

shell:
	$(MANAGE) shell

test:
	$(MANAGE) test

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
	$(MANAGE) loaddata \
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
	make dump-matchmakinqueues
	make dump-gamesession
	make dump-gamesessionparticipants
	make dump-chatconversations
	make dump-chatconversationmembers
	make dump-chatmessage


dump-users:
	$(MANAGE) dumpdata core.User --indent 2 > fixtures/users.json

dump-games:
	$(MANAGE) dumpdata core.Game --indent 2 > fixtures/games.json

dump-friendships:
	$(MANAGE) dumpdata core.Friendship --indent 2 > fixtures/friendships.json

dump-party:
	$(MANAGE) dumpdata core.Party --indent 2 > fixtures/parties.json

dump-partymembers:
	$(MANAGE) dumpdata core.PartyMember --indent 2 > fixtures/party_members.json

dump-matchmakinqueues:
	$(MANAGE) dumpdata core.MatchmakingQueue --indent 2 > fixtures/matchmaking_queues.json

dump-gamesession:
	$(MANAGE) dumpdata core.GameSession --indent 2 > fixtures/game_sessions.json

dump-gamesessionparticipants:
	$(MANAGE) dumpdata core.GameSessionParticipant --indent 2 > fixtures/game_session_participants.json

dump-chatconversations:
	$(MANAGE) dumpdata core.ChatConversation --indent 2 > fixtures/chat_conversations.json

dump-chatconversationmembers:
	$(MANAGE) dumpdata core.ChatConversationMember --indent 2 > fixtures/chat_conversation_members.json
	
dump-chatmessage:
	$(MANAGE) dumpdata core.ChatMessage --indent 2 > fixtures/chat_messages.json
