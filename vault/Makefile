# Makefile only for Vault service
SVC ?= django
LEN ?= 50

COMPOSE = podman compose -f ../compose.yaml
SECRET  = ./secret.sh

.DEFAULT_GOAL := help

help:
	@echo "Commands Vault (from root : make vault-<cmd>) :"
	@echo "  secret-list    List secrets name"
	@echo "  secret-check   Check every secrets exist"
	@echo "  secret-set     Create a secret: KEY=name [SVC=django]"
	@echo "  secret-gen     Generate a secret: KEY=name [LEN=50] [SVC=django]"
	@echo "  reload         Restart Django & Nginx to load secrets"

secret-list:
	@$(SECRET) list

secret-check:
	@$(SECRET) check

secret-set:
	@test -n "$(KEY)" || (echo "Usage: make vault-secret-set KEY=name [SVC=django]"; exit 1)
	@$(SECRET) set $(KEY) $(SVC)

secret-gen:
	@test -n "$(KEY)" || (echo "Usage: make vault-secret-gen KEY=name [LEN=50] [SVC=django]"; exit 1)
	@$(SECRET) generate $(KEY) $(LEN) $(SVC)

reload:
	@$(COMPOSE) restart web nginx >/dev/null
	@echo "Django et Nginx redemarres"


.PHONY: help secret-list secret-check secret-set secret-gen reload
