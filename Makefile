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
	@echo "load fixtures"
	loaddata fixtures/test.json

dumpdata:
	@echo "dump"
	$(MANAGE) dumpdata core --indent 2 > fixtures/test.json