# Makefile centrale (Launch containers)

COMPOSE = podman-compose
.DEFAULT_GOAL := all

all: podman-socket
	$(COMPOSE) up -d --build
	@bash ./scripts/waiting_website.sh 
	@echo "Website is ready"

podman-socket:
	@systemctl --user is-active --quiet podman.socket || \
		( echo "Enabling podman.socket if necessary..." && \
			systemctl --user enable --now podman.socket )

dev:
	podman-compose -f compose.yaml -f compose.dev.yaml up -d --build

dev-down:
	podman-compose -f compose.yaml -f compose.dev.yaml down
	podman rm -f vite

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

check-prom:
	podman run --rm --security-opt label=disable -v $(CURDIR)/prometheus/config:/etc/prometheus:ro --entrypoint promtool docker.io/prom/prometheus:v3.13.3 check config /etc/prometheus/prometheus.yml

grafana-password:
	@podman exec vault-init cat /vault/grafana-secrets/admin_password; echo

mailpit-password:
	@podman exec vault-init cat /vault/mailpit-secrets/ui_auth; echo

mail-test:
	@bash ./scripts/send_mail.sh

help:
	@echo "Common Commands :"
	@echo ""
	@echo "make                Construct and start the project"
	@echo "make ps             State of each containers"
	@echo "make logs           All services logs"
	@echo "make down           Stop every container (volumes stay)"
	@echo "make re             Re-Launch"
	@echo ""
	@echo "make mail-test      Send a test email to Mailpit through Django"	
	@echo "make django-help    CMDs Django"
	@echo "make vault-help     CMDs Vault"
	@echo "make grafana-password	Print generated grafana password (Access dev page)"
	@echo "make mailpit-password	Print generated mailpit password (Access website's moderation)"
	@echo "make check-prom	   Apply Promtool to check prometheus.yml file"

.PHONY: all ps logs down re help check-prom grafana-password mailpit-password podman-socket mail-test
