# Makefile for Django service only

COMPOSE = podman compose -f ../compose.yaml
DJANGO = $(COMPOSE) exec web python manage.py

MANAGE = $(PYTHON) manage.py
PIP = pip

.DEFAULT_GOAL := help

help:
	@echo "Transcendence - available commands:"
	@echo ""
	@echo "Dependencies:"
	@echo "  make install          Install Python dependencies"
	@echo "  make freeze           Update requirements.txt"
	@echo ""
	@echo "Django:"
	@echo "  make build            Build and start containers"
	@echo "  make check            Run Django system checks"
	@echo "  make checkmigrations  Check for missing migrations"
	@echo "  make makemigrations   Create Django migrations"
	@echo "  make migrate          Apply Django migrations"
	@echo "  make showmigrations   Display migration status"
	@echo "  make superuser        Create a Django superuser"
	@echo "  make shell            Open Django shell"
	@echo ""
	@echo "Tests:"
	@echo "  make test             Run Django tests"
	@echo "  make test TEST=...    Run specific Django tests"
	@echo "  make retest           Rebuild backend and run tests"
	@echo ""
	@echo "Demo data:"
	@echo "  make seed-demo        Generate demonstration data"
	@echo "  make fixtures         Load fixtures into the database"
	@echo "  make dump-fixtures    Export database fixtures"
	@echo ""
	@echo "Maintenance:"
	@echo "  make logs-avatar      Display avatar-related logs"
	@echo "  make clean            Remove Python cache files"
	@echo "  make fclean           Run clean"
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

showmigrations:
	$(DJANGO) showmigrations core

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

# generation des donnees de demo
seed-demo:
	$(DJANGO) seed_demo $(ARGS)

# import des json fixtures
fixtures:
	@echo "Loading fixtures..."
	$(DJANGO) loaddata \
		fixtures/users.json \
		fixtures/friendships.json \
		fixtures/parties.json \
		fixtures/game_sessions.json \
		fixtures/chat_conversations.json \
		fixtures/chat_conversation_members.json \
		fixtures/chat_messages.json \
		fixtures/login_activities.json

# export
dump-fixtures:
	@echo "Dumping fixtures..."
	$(MAKE) dump-users
	$(MAKE) dump-friendships
	$(MAKE) dump-party
	$(MAKE) dump-gamesession
	$(MAKE) dump-chatconversations
	$(MAKE) dump-chatconversationmembers
	$(MAKE) dump-chatmessage
	$(MAKE) dump-loginactivity

dump-users:
	@mkdir -p fixtures
	$(DJANGO) dumpdata core.User --all --indent 2 > fixtures/users.json.tmp
	mv fixtures/users.json.tmp fixtures/users.json

dump-friendships:
	@mkdir -p fixtures
	$(DJANGO) dumpdata core.Friendship --all --indent 2 > fixtures/friendships.json.tmp
	mv fixtures/friendships.json.tmp fixtures/friendships.json

dump-party:
	@mkdir -p fixtures
	$(DJANGO) dumpdata core.Party --all --indent 2 > fixtures/parties.json.tmp
	mv fixtures/parties.json.tmp fixtures/parties.json

dump-gamesession:
	@mkdir -p fixtures
	$(DJANGO) dumpdata core.GameSession --all --indent 2 > fixtures/game_sessions.json.tmp
	mv fixtures/game_sessions.json.tmp fixtures/game_sessions.json

dump-chatconversations:
	@mkdir -p fixtures
	$(DJANGO) dumpdata core.ChatConversation --all --indent 2 > fixtures/chat_conversations.json.tmp
	mv fixtures/chat_conversations.json.tmp fixtures/chat_conversations.json

dump-chatconversationmembers:
	@mkdir -p fixtures
	$(DJANGO) dumpdata core.ChatConversationMember --all --indent 2 > fixtures/chat_conversation_members.json.tmp
	mv fixtures/chat_conversation_members.json.tmp fixtures/chat_conversation_members.json

dump-chatmessage:
	@mkdir -p fixtures
	$(DJANGO) dumpdata core.ChatMessage --all --indent 2 > fixtures/chat_messages.json.tmp
	mv fixtures/chat_messages.json.tmp fixtures/chat_messages.json

dump-loginactivity:
	@mkdir -p fixtures
	$(DJANGO) dumpdata core.LoginActivity --all --indent 2 > fixtures/login_activities.json.tmp
	mv fixtures/login_activities.json.tmp fixtures/login_activities.json

retest:
	podman compose -f ../compose.yaml up -d --build --no-deps --force-recreate web
	$(MAKE) test

logs-avatar:
	$(COMPOSE) logs --tail=100 web | grep -E "avatar|Avatar|ERROR|Traceback"

.PHONY: help install freeze \
	checkmigrations makemigrations migrate showmigrations \
	build check superuser shell \
	tests test retest \
	clean fclean precommit logs-avatar \
	seed-demo fixtures dump-fixtures \
	dump-users dump-friendships dump-party dump-gamesession \
	dump-chatconversations dump-chatconversationmembers \
	dump-chatmessage dump-loginactivity