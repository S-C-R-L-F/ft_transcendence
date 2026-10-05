# Makefile centrale (Launch containers)

COMPOSE = podman compose
.DEFAULT_GLOBAL := all

all:
	$(COMPOSE) up -d --build
ps:
	$(COMPOSE) ps
logs:
	$(COMPOSE) logs -f
down:
	$(COMPOSE) down
re: down all

# Redirection to other Makefile: make django-migrate -> make -C app migrate
django-%:
	$(MAKE) -C app $*

vault-%:
	$(MAKE) -C vault $*

help:
	@echo "Common Commands :"
	@echo ""
	@echo "make                Construct and start the projetct"
	@echo "make ps             State of each containers"
	@echo "make logs           All services logs"
	@echo "make down           Stop every container (volumes stay)"
	@echo "make re             Re-Launch"
	@echo ""
	@echo "make django-help    CMDs Django"
	@echo "make vault-help     CMDs Vault"

.PHONY: all ps logs down re help
