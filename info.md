# Projet Trance : environnement et stack Podman

## Environnement

La machine hote tourne sous Ubuntu. Le developpement se fait dans une VM Fedora Server 44
sous Oracle VirtualBox (nom d'hote `vbox`, utilisateur `thethinker`). Les conteneurs sont
geres par Podman (Fedora 44) avec podman-compose, en mode rootless. SELinux est actif dans
la VM, d'ou l'option `:Z` sur les montages de fichiers de l'hote (inutile sur les volumes nommes).

Reseau de la VM en NAT, avec redirection de ports dans VirtualBox :

| Hote Ubuntu | VM Fedora | Usage                                      |
|-------------|-----------|--------------------------------------------|
| 2222        | 22        | SSH                                        |
| 8080        | 8080      | HTTP (redirige automatiquement vers HTTPS) |
| 8443        | 8443      | HTTPS (site)                               |

Ports ouverts dans le pare-feu de Fedora :

```bash
sudo firewall-cmd --add-port=8080/tcp --add-port=8443/tcp --permanent
sudo firewall-cmd --reload
```

Connexion depuis Ubuntu avec `ssh f44` (entree `Host f44` dans `~/.ssh/config`, port 2222).

- Site : https://localhost:8443
- Admin Django : https://localhost:8443/admin/ (superutilisateur : `boss`)
- Le certificat est auto-signe : Chrome affiche un avertissement, et curl a besoin de `-k`.

## Architecture

```
Navigateur ──► nginx + ModSecurity :8443 (HTTPS) ──► web (Django/Gunicorn :8000) ──► db (MariaDB :3306)
                 │  :8080 (HTTP) redirige vers HTTPS
                 └── sert directement /static/

certs (alpine) : genere le certificat auto-signe au premier lancement, puis s'arrete
```

- nginx est sur le reseau `frontend`, MariaDB sur `backend`, Django sur les deux.
- nginx resout `web` dynamiquement (directive `resolver`) : plus besoin de le redemarrer
  quand `web` est recree.
- Le volume `static_files` est partage entre Django (ecriture via collectstatic) et nginx (lecture).
- Le volume `certs` est partage entre le service `certs` (ecriture) et nginx (lecture).
- L'image nginx (`owasp/modsecurity-crs`) lance nginx en utilisateur non root (uid 101) :
  elle ne peut ecouter que sur des ports superieurs a 1024, d'ou 8080 et 8443 en interne.

## Arborescence

```
~/Trance/
├── compose.yaml
├── .env                      # exclu de Git
├── Makefile
├── README.md
├── info.md
├── nginx/
│   ├── default.conf          # monte comme template dans l'image ModSecurity
│   └── 10-resolvers.envsh    # exporte RESOLVERS (DNS de Podman), doit etre executable
└── app/
    ├── Containerfile
    ├── requirements.txt
    ├── manage.py
    └── transcendance/
        ├── settings.py
        ├── wsgi.py
        └── ...
```

podman-compose nomme les conteneurs `trance_<service>_1`, l'image construite `trance_web`
et les volumes `trance_<volume>`.

## compose.yaml

```yaml
services:
  # Base de donnees MariaDB
  # TODO : deplacer les mots de passe dans Vault (module Cyber)
  db:
    image: docker.io/library/mariadb:11
    environment:
      MARIADB_DATABASE: ${DB_NAME}
      MARIADB_USER: ${DB_USER}
      MARIADB_PASSWORD: ${DB_PASSWORD}
      MARIADB_ROOT_PASSWORD: ${DB_ROOT_PASSWORD}
    volumes:
      - db_data:/var/lib/mysql
    networks:
      - backend
    healthcheck:
      # healthcheck.sh est fourni par l'image officielle mariadb
      test: ["CMD", "healthcheck.sh", "--connect", "--innodb_initialized"]
      start_period: 10s
      interval: 5s
      timeout: 5s
      retries: 3
    restart: unless-stopped

  # Application Django servie par gunicorn
  # exec : gunicorn remplace sh et devient PID 1, il recoit donc SIGTERM au down
  web:
    build: ./app
    env_file: .env
    command: >
      sh -c "python manage.py migrate &&
             python manage.py collectstatic --noinput &&
             exec gunicorn transcendance.wsgi:application --bind 0.0.0.0:8000 --workers 3"
    volumes:
      - static_files:/static
    networks:
      - backend
      - frontend
    restart: unless-stopped

  # Generation du certificat auto-signe (une seule fois, tant que le volume existe)
  # Bloc | : les retours a la ligne sont gardes, les \ servent de continuation
  certs:
    image: docker.io/library/alpine:3.23
    command:
      - sh
      - -c
      - |
        if [ ! -f /certs/server.crt ]; then
          apk add --no-cache openssl &&
          openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
            -keyout /certs/server.key -out /certs/server.crt \
            -subj "/CN=localhost" \
            -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" &&
          chown 101:101 /certs/server.key && chmod 600 /certs/server.key
        fi
    volumes:
      - certs:/certs
    restart: "no"

  # Nginx avec ModSecurity (WAF, module Cyber)
  # L'image tourne en non root : ports internes 8080 et 8443 uniquement
  nginx:
    image: docker.io/owasp/modsecurity-crs:4.25.1-nginx-lts
    ports:
      - "8080:8080"
      - "8443:8443"
    environment:
      SERVER_NAME: localhost
      ALLOWED_METHODS: "GET HEAD POST OPTIONS PUT PATCH DELETE"
      MODSEC_RULE_ENGINE: "On"
      BLOCKING_PARANOIA: "1"
    volumes:
      # Monte comme template : le script de l'image genere conf.d/default.conf
      - ./nginx/default.conf:/etc/nginx/templates/conf.d/default.conf.template:ro,Z
      # Script source avant la generation du template (10 passe avant 20)
      - ./nginx/10-resolvers.envsh:/docker-entrypoint.d/10-resolvers.envsh:ro,Z
      - certs:/certs:ro
      - static_files:/static:ro
    networks:
      - frontend
    restart: unless-stopped

volumes:
  db_data:
  static_files:
  certs:

networks:
  frontend:
  backend:
```

Pas de `depends_on` : si nginx demarre avant que le certificat existe, ou Django avant
MariaDB, le conteneur echoue et `restart: unless-stopped` le relance jusqu'a ce que tout soit pret.

Pieges YAML a retenir :
- Style `>` : les lignes au meme niveau d'indentation sont fusionnees, mais les lignes plus
  indentees gardent leur retour a la ligne. Pour une commande multi-lignes complexe,
  utiliser `|` avec des `\`.
- Une cle mal orthographiee (ex : `environnement`) est ignoree sans aucune erreur.

## nginx/10-resolvers.envsh

```sh
#!/bin/sh
# Recupere le DNS de Podman dans /etc/resolv.conf
# et l'exporte pour la directive resolver de default.conf
RESOLVERS=$(awk '/^nameserver/ {print $2}' /etc/resolv.conf | tr '\n' ' ')
export RESOLVERS
```

A rendre executable, sinon l'image l'ignore : `chmod 755 nginx/10-resolvers.envsh`

## nginx/default.conf

```nginx
# HTTP : redirection vers HTTPS
server {
	listen 8080;
	server_name localhost;

	# Healthcheck utilise par l'image
	location = /healthz { access_log off; return 200 "OK\n"; }

	location / {
		return 301 https://$host:8443$request_uri;
	}
}

# HTTPS
server {
	listen 8443 ssl;
	http2 on;
	server_name localhost;

	ssl_certificate		/certs/server.crt;
	ssl_certificate_key	/certs/server.key;
	ssl_protocols		TLSv1.2 TLSv1.3;

	client_max_body_size 20M;

	# Resolution dynamique de "web" (RESOLVERS exporte par 10-resolvers.envsh)
	resolver ${RESOLVERS} valid=10s ipv6=off;
	set $django_backend http://web:8000;

	# WAF ModSecurity + regles OWASP CRS
	modsecurity on;
	modsecurity_rules_file /etc/modsecurity.d/setup.conf;

	location = /healthz { access_log off; return 200 "OK\n"; }

	location /static/ {
		alias /static/;
	}

	location / {
		proxy_pass $django_backend;
		proxy_set_header Host              $http_host;
		proxy_set_header X-Real-IP         $remote_addr;
		proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
		proxy_set_header X-Forwarded-Proto $scheme;
	}
}
```

Les variables `$host`, `$remote_addr`, `$scheme`... sont des variables internes de nginx,
remplies a chaque requete. Seules les variables `${VAR}` sont remplacees au demarrage
par le script de l'image, a partir de l'environnement du conteneur.

## Extrait de app/transcendance/settings.py

```python
import os

SECRET_KEY = _secrets["SECRET_KEY"]
DEBUG = os.environ.get("DJANGO_DEBUG", "0") == "1"
ALLOWED_HOSTS = os.environ.get("DJANGO_ALLOWED_HOSTS", "").split(",")

# Django est derriere nginx : il fait confiance a l'en-tete pour savoir si c'est du HTTPS
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
CSRF_TRUSTED_ORIGINS = ["https://localhost:8443"]
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.mysql",
        "NAME": os.environ["DB_NAME"],
        "USER": os.environ["DB_USER"],
        "PASSWORD": os.environ["DB_PASSWORD"],
        "HOST": "db",
        "PORT": "3306",
        "OPTIONS": {"charset": "utf8mb4"},
    }
}

STATIC_URL = "/static/"
STATIC_ROOT = "/static"
```

## Commandes courantes (dans ~/Trance)

```bash
podman-compose up -d --build            # construire et lancer
podman-compose ps                       # etat des conteneurs
podman-compose logs -f web              # logs de Django
podman logs --tail 30 trance_nginx_1    # logs de nginx (erreurs [emerg])
podman-compose exec web python manage.py createsuperuser
podman-compose down                     # arreter (les volumes sont conserves)
```

Tests :

```bash
curl -kI https://localhost:8443                        # doit repondre 200 ou 302
curl -I http://localhost:8080                          # doit rediriger (301) vers https
curl -kI "https://localhost:8443/?id=1'%20OR%20'1'='1" # doit etre bloque (403) par le WAF
podman-compose exec db healthcheck.sh --connect --innodb_initialized; echo $?  # 0 = OK
```

Debogage :

```bash
podman exec -it trance_nginx_1 sh                              # shell dans un conteneur actif
podman-compose run --rm --entrypoint sh nginx                  # shell si le conteneur plante en boucle
podman exec trance_nginx_1 cat /etc/nginx/conf.d/default.conf  # config generee depuis le template
podman exec trance_nginx_1 grep resolver /etc/nginx/conf.d/default.conf  # verifier RESOLVERS
podman run --rm -v trance_certs:/certs docker.io/library/alpine:3.23 ls -l /certs  # voir les certificats
podman volume rm trance_certs                                  # forcer la regeneration du certificat (apres un down)
```

## Etat du module Cybersecurite (WAF + Vault)

| Element                      | Etat                                               |
|------------------------------|----------------------------------------------------|
| HTTPS | En place (certificat auto-signe)                   |
| ModSecurity + OWASP CRS      | Actif globalement dans l'image nginx/ModSecurity |
| HashiCorp Vault              | A faire : les secrets sont encore dans `.env`      |

# Frontend bloc
## Init of Node.js
### Generator of files from Node.js
 - Packet name: Frontend
 - Typescript: yes
 - JSX (write syntax coming from React): no
 - Router (Routeur Vue): yes
 - Pinia (stocking library of shared data between pages like "user connected"): yes
 - Vitest(auto test of small code portions): no
 - ESLint (code error detection): yes
 - Prettier (syntax code auto): yes
