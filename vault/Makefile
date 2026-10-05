# Makefile only for Vault service

COMPOSE = podman compose -f ../compose.yaml
SECRET  = ./secret.sh

.DEFAULT_GOAL := help

help:
	@echo "Commands Vault (from root : make vault-<cmd>) :"
	@echo "  secret-list    List secrets name"
	@echo "  secret-check   Check every secrets exist"
	@echo "  secret-set     Create a secret: KEY=name"
	@echo "  secret-gen     Generate a secret: KEY=name [LEN=64]"
	@echo "  reload         Restart Django & Nginx to load secrets"

secret-list:
	@$(SECRET) list

secret-check:
	@$(SECRET) check

secret-set:
	@test -n "$(KEY)" || (echo "Usage: make vault-secret-set KEY=name"; exit 1)
	@$(SECRET) set $(KEY)

secret-gen:
	@test -n "$(KEY)" || (echo "Usage: make vault-secret-gen KEY=name [LEN=64]"; exit 1)
	@$(SECRET) generate $(KEY) $(LEN)

reload:
	@$(COMPOSE) restart web nginx >/dev/null
	@echo "Django et Nginx redemarres"


.PHONY: help secret-list secret-check secret-set secret-gen reload
