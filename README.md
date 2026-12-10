*This project has been created as part of the 42 curriculum by cle-rouz, lfournie, seruff, frene, rcochran.*

# ft_transcendence

## Table of Contents

- [Description](#description)
- [Instructions](#instructions)
- [Team Information](#team-information)
- [Project Management](#project-management)
- [Technical Stack](#technical-stack)
- [Database Schema](#database-schema)
- [Features List](#features-list)
- [Modules](#modules)
- [Individual Contributions](#individual-contributions)
- [Testing](#testing)
- [Resources](#resources)

## Description
ft_transcendence is a full-stack multiplayer web application developed as part of the final common core project of the 42 curriculum.

The project aims to provide a secure and interactive online gaming platform where users can create an account, manage their profile, interact with other players and compete in online tic-tac-toe games.

Beyond the gaming experience, the project focuses on web development, software architecture, authentication, security, database management, infrastructure, automated testing and team collaboration.

## Instructions

[to do : ]

### Prerequisites

The project runs in a containerized Linux environment using rootless Podman.
The following tools must be available on the host machine :
- Git
- GNU Make
- Podman
- Podman Compose
- systemd with user session support

Python, Node.js, MariaDB and other application dependencies are provided by the containers and do not need to be installed separately on the host machine.

### Installation

Clone the repository :
```
git clone https://github.com/S-C-R-L-F/ft_transcendence.git
cd ft_transcendence
```

### Running the Project

From the root directory of the repository, run :
```
make
```
This command enables the Podman user socket if necessary, builds the required container images and starts the application services.
While the images are built, the Vue.js frontend is compiled (`vite build`) and the resulting files are copied into the Nginx image.
During startup :
- Self-signed TLS certificates are generated when required
- Vault initializes the secrets required by the application
- MariaDB initializes its database.
- Django checks and applies the database migrations
- Django collects its static files and starts Gunicorn
- Nginx serves the compiled frontend and acts as the HTTPS reverse proxy and web application firewall.
- Monitoring, email testing and periodic game cleanup services are started.

Once the services are ready, open the application in your browser :

https://localhost:8443

The application uses a *self-signed* TLS certificate for local development. Your browser may display a certificate warning when accessing the website for the first time.

### Service Access

Every service is reached through Nginx, over HTTPS:

- Web application (main user interface): https://localhost:8443
- Grafana (monitoring dashboards): https://localhost:8443/grafana/ (password: `make grafana-password`)
- Mailpit (email testing interface): https://localhost:8443/mailpit/ (password: `make mailpit-password`)

The application answers to `localhost` and `127.0.0.1` only: any other host name is rejected (see [Host Header Validation]).

### Demonstration Data

The project includes a demonstration data generator designed to showcase the application's features without requiring users to manually create accounts, friendships or game sessions.

#### Generating Demonstration Data

Once the application is running and database migrations have been applied, run the following command from the root directory:

```bash
make django-seed-demo
```

The generator creates:

- 10 demonstration user accounts.
- 15 accepted friendships and 6 pending friendship requests.
- 100 multiplayer parties, each containing between 1 and 3 game sessions.
- 50 general chat messages.
- Historical login activity records.

Game and activity data cover the previous 30 days, allowing users to explore player profiles, friendships, game history, player statistics, leaderboards, general chat and user activity analytics with recent data.

The generation process is atomic: if an error occurs, the database transaction is rolled back.

Generation is refused if any of the demonstration usernames or email addresses already exist.

#### Demonstration Accounts

| Username | Email |
|---|---|
| DemoArthur | demoarthur@kaamelott.demo |
| DemoLeodagan | demoleodagan@kaamelott.demo |
| DemoPerceval | demoperceval@kaamelott.demo |
| DemoKaradoc | demokaradoc@kaamelott.demo |
| DemoLancelot | demolancelot@kaamelott.demo |
| DemoBohort | demobohort@kaamelott.demo |
| DemoMerlin | demomerlin@kaamelott.demo |
| DemoVenec | demovenec@kaamelott.demo |
| DemoGuethenoc | demoguethenoc@kaamelott.demo |
| DemoRoparzh | demoroparzh@kaamelott.demo |

All demonstration accounts share the following password: `DemoPassword123!`

These credentials are intended exclusively for demonstration purposes.

### Useful Commands

The following commands can be executed from the root directory of the repository :
Build and start the application :
```
make
```
Display available project commands :
```
make help
```
Stop and remove containers while preserving persistent volumes :
```
make down
```
Display containers status :
```
make ps
```
Display container logs :
```
make logs
```
Start the stack in frontend development mode (Vite development server with hot reload, behind Nginx) :
```
make dev
```
Stop the development stack :
```
make dev-down
```

More commands are available, type the help command to display the whole list.

## Team Information

**rcochran - Raphaël - Product Owner**

Project requirements analysis, feature prioritization, backlog management, backend architecture and development, database design, API contracts, backend testing, code reviews and technical documentation. Technical and architectural decisions were made collectively with the team.


**lfournie - Lyes - Project Manager**

team coordination, meeting organization and reporting, Trello structure and automation, task tracking, communication management and conflict resolution.

**seruff - Sébastien - Technical Lead**
Oversaw technical decisions: defined the architecture, chose the technology stack, and ensured code quality by reviewing critical changes.


**cle-rouz - Céline - Developer**

frontend structure and common pages (home, registration, authentication, dashboard,  profile, settings), navigation, authentication state, reusable components and frontend tests.

**frene - Ferdinand - Developer**

In charge of the development and implementation of the chat feature and friend list.

## Project Management

The project was developed collaboratively by a team of five members, with clearly defined roles and responsibilities.

Our project management approach relies on task planning, regular communication, peer code reviews and automated testing to maintain code quality and coordinate development across the frontend, backend and infrastructure.

### Work Organization

Trello is used as the main project management tool to organize the backlog, track progress and distribute tasks among team members.

Project requirements are divided into features and smaller technical tasks, allowing development to progress incrementally.

Our work organization is based on the following principles:

- Identification and prioritization of project requirements.
- Division of features into manageable technical tasks.
- Assignment of tasks according to team members' responsibilities.
- Tracking of ongoing, completed and remaining work through Trello.
- Regular team meetings to discuss progress, technical decisions, difficulties and upcoming priorities.
- Continuous adjustments to the backlog according to project needs and integration requirements.

Frontend and backend development are coordinated through shared API contracts and technical documentation, allowing team members to work independently while maintaining compatibility between the different components of the application.

### Git Workflow

Git and GitHub are used for version control, collaborative development and code integration.

The `main` branch serves as the central integration branch. New features, bug fixes and documentation updates are developed in dedicated branches.

Our development workflow follows several principles:

- Descriptive branch names identifying the feature or technical task.
- Explicit commit messages describing the changes introduced.
- Regular synchronization with the `main` branch.
- Local testing before submitting changes for review.
- Pull requests to propose and review changes before integration.
- Peer code reviews to identify potential issues, discuss implementation choices and suggest improvements.
- Automated testing through GitHub Actions.
- Resolution of identified issues before merging changes into the `main` branch.

GitHub Actions provides continuous integration through automated checks covering backend tests, frontend tests, end-to-end testing, Vault and cleanup services, and WAF/Nginx security configurations.

This workflow helps maintain code quality, detect regressions and reduce integration issues between independently developed features.

### Communication

Discord is the main communication platform used throughout the project.

It is used for:

- Daily communication between team members.
- Technical discussions and collaborative troubleshooting.
- Coordination between frontend, backend and infrastructure development.
- Organization of team meetings.
- Sharing documentation, test results and development updates.

GitHub webhooks are integrated into Discord to automatically notify the team of repository activity and continuous integration results.

Regular meetings complement asynchronous communication, allowing the team to review progress, discuss technical challenges, make collective decisions and redefine priorities when necessary.

Trello, Discord and GitHub together provide a shared environment for task management, communication, version control and development tracking.

## Technical Stack

### Frontend
| Technology | Version | Purpose |
| :--- | :--- | :--- |
| Vue.js | `^3.5.42` | Frontend framework |
| Typescript | `^6.0.0` | Static typing |
| Vite | `^8.2.2` | Development and build server |
| Pinia | `^4.0.3` | State management |
| Vue Router | `^5.3.1` | Navigation |
| Bootstrap | `^5.3.8` | Responsive interface |
| Bootstrap Vue Next | `^1.2.2` | Vue components |
| Chart.js | `^4.6.2` | Statistics visualization |
| Vue Chart.js | `^5.3.7` | Graphics integration |
| Vitest | `^5.0.5` | Frontend tests |
| Playwright | `^1.64.1` | End-to-end functional tests |

#### Frontend Technical Choices

**Vue.js and Bootstrap**
Vue.js and Bootstrap were chosen because they are among the easiest frameworks to learn for a team of beginners in HTML, CSS and JavaScript. Vue's component system lets us build pages from small reusable parts, and Bootstrap provides a responsive layout and ready-made components without writing all the CSS by hand.

**TypeScript**
TypeScript adds static typing to JavaScript. It catches errors (wrong types, missing fields in backend responses) while coding instead of in the browser.

**Vite**
Vite provides a fast development server and a simple build process, with very little configuration needed to work with Vue and TypeScript.

**Pinia**
Pinia is the official state management library for Vue. We use it to store the authentication state (current user, logged-in or not) so that every page can access it without asking the backend again.

**Vue Router**
Vue Router makes the site a single-page application: it handles navigation between pages without reloading the site, and its navigation guards protect the pages reserved to logged-in users.

**Bootstrap Vue Next**
It provides Bootstrap components as native Vue components (dropdowns, modals, navbar), which avoids writing and maintaining them ourselves.

**Chart.js**
Chart.js displays the game statistics and analytics as charts. It is simple to configure and well integrated with Vue through Vue Chart.js.

**Vitest and Playwright**
Vitest runs fast unit tests on the frontend code (services, store, router). Playwright tests the real application in a browser, from the user's point of view.

### Backend

| Technology | Version | Purpose |
|---|---|---|
| Django | `~=5.2.15` | Backend framework and ORM |
| Django REST Framework | `~=3.17.1` | REST API development |
| Simple JWT | `~=5.5.1` | JWT authentication and token management |
| Gunicorn | `~=26.0.0` | WSGI application server |
| mysqlclient | `~=2.3.0` | MariaDB database connector |
| Pillow | `~=13.0.0` | Image processing and avatar validation |
| hvac | Not pinned | HashiCorp Vault integration |

#### Technical Choices

**Django**

Django was chosen for its integrated ORM, migration system, authentication framework, security mechanisms and testing tools. These features allow the team to focus on application-specific business logic while relying on an established framework for common backend responsibilities.

The ORM provides a structured approach to database access, relationships and integrity constraints. Django's migration system also ensures that database changes can be version-controlled and reproduced across different environments.

**Django REST Framework**

Django REST Framework provides a structured approach to building REST APIs through serializers, views, authentication classes and permission classes.

It allows the backend to centralize input validation, control access to protected resources and expose consistent API endpoints independently of the frontend implementation.

**Simple JWT**

Simple JWT provides JWT generation, validation, refresh and blacklisting mechanisms.

The application uses a custom cookie-based authentication implementation. Access and refresh tokens are stored in HttpOnly cookies rather than being directly accessible to JavaScript. CSRF protection is enforced for unsafe authenticated requests.

**Gunicorn**

Gunicorn provides a dedicated WSGI application server for Django instead of relying on Django's development server. It supports multiple worker processes and operates behind the Nginx reverse proxy.

**Pillow**

Pillow is used to inspect and validate uploaded profile images, including their format and dimensions.

**hvac**

The hvac library allows Django to retrieve application secrets from HashiCorp Vault, keeping sensitive configuration values separate from the application source code.

### Database

**MariaDB 11**

MariaDB was chosen as the relational database management system for both technical and practical reasons.

All team members had previously worked with MariaDB during the Inception project of the 42 curriculum. This shared experience allowed us to build on existing knowledge, reduce the learning curve and focus on the new technical challenges introduced by ft_transcendence.

Furthermore, the application relies on structured data with explicit relationships between users, friendships, game sessions, parties and chat messages.

MariaDB provides several advantages:

- Foreign keys to maintain relationships between records.
- Unique and check constraints to enforce data integrity.
- Transaction support to ensure consistency during related database operations.
- Indexes to support efficient queries for game history, statistics and analytics.
- Compatibility with Django's ORM and migration system.
- Persistent storage through container volumes.

Database access is managed through Django's ORM using the `mysqlclient` database connector.

The database service is isolated within the backend container network and does not expose its port directly to the host machine.

### Infrastructure

The whole application runs in containers managed by **rootless Podman** and **Podman Compose**. A single command (`make`) builds the images, generates the certificates and secrets, and starts every service. No value has to be entered by hand and no `.env` file is required.

![Containers and networks](docs/diagrams/infrastructure_networks.svg)

#### Images and Versions

| Component | Image / Version | Purpose |
|---|---|---|
| Nginx + ModSecurity | `owasp/modsecurity-crs:4.25.1-nginx-lts` (ModSecurity v3, OWASP CRS 4.25.1), extended by `frontend/Containerfile` with the compiled frontend | Reverse proxy, TLS termination, web application firewall, frontend files |
| MariaDB | `mariadb:11` | Relational database |
| HashiCorp Vault | `hashicorp/vault:1.21` | Secrets management |
| Prometheus | `prom/prometheus:v3.13.3` | Metrics collection and storage |
| Grafana | `grafana/grafana:13.2` | Monitoring dashboards |
| Nginx Prometheus Exporter | `nginx/nginx-prometheus-exporter:1.5.1` | Nginx metrics |
| Podman Prometheus Exporter | `navidys/prometheus-podman-exporter:v1.21.2` | Container metrics |
| Mailpit | `axllent/mailpit:v1.31.0` | Email capture for development |
| Node.js | `node:lts-slim` | Frontend build stage (`vite build`), not kept in the final image; Vite development server in development mode only |
| Alpine Linux | `alpine:3.23` | One-shot TLS certificate generation |

#### Services

| Container | Role | Networks | Published ports |
|---|---|---|---|
| `nginx` | Single entry point: HTTPS, WAF, reverse proxy, compiled frontend, static and protected media files | frontend | `8080` (redirect), `8443` (HTTPS) |
| `web` | Django REST API served by Gunicorn (3 workers) | frontend, backend, monitoring, mail | — |
| `vite` | Vue.js development server (hot reload), **development mode only** (`make dev`) | frontend | — |
| `database` | MariaDB database | backend | — |
| `vault` | Secrets storage (HTTPS listener) | backend | — |
| `vault-init` | Initializes, unseals and configures Vault, distributes credentials | backend | — |
| `cleanup` | Periodic cleanup of inactive game parties (same image as `web`) | backend | — |
| `certs` | One-shot job generating the self-signed TLS certificates | — | — |
| `prometheus` | Scrapes and stores metrics | monitoring | — |
| `grafana` | Dashboards, served through Nginx under `/grafana/` | monitoring, frontend | — |
| `exporter-nginx` | Exposes Nginx connection metrics | frontend, monitoring | — |
| `exporter-podman` | Exposes container metrics through the Podman socket | monitoring | — |
| `mailpit` | Captures emails sent by Django, UI served through Nginx under `/mailpit/` | mail, frontend | — |

Nginx also listens on port `8081` for its `stub_status` page. This port is never published on the host: only the Nginx exporter reaches it, through the `frontend` network.

#### Frontend Build and Development Mode

In the default mode (`make`), the frontend is served like in production:

- `frontend/Containerfile` is a multi-stage build. A first stage (`node:lts-slim`) installs the exact dependency versions from `package-lock.json` (`npm ci`) and compiles the frontend with `vite build`. The second stage, the Nginx + ModSecurity image, only receives the compiled files (`dist/`, copied to `/srv/frontend`). Node.js and `node_modules` are not part of the final image.
- Nginx serves these files directly. Any path that does not match a file returns `index.html`, so that the Vue router can handle routes such as `/profil` on a page reload.
- The Vite development server is not started and is never reachable, which removes the WAF exception it required (rule `10001`).

For frontend development, `make dev` merges `compose.dev.yaml` on top of `compose.yaml`: it starts the `vite` container and switches Nginx to it, keeping hot reload behind Nginx and HTTPS. The switch relies on the `FRONTEND_MODE` variable of the Nginx service (`prod` by default, `dev` in the override), which selects the configuration included for the frontend routes (`nginx/frontend/prod.conf` or `nginx/frontend/dev.conf`).

### Security

#### HTTPS and TLS

- Nginx is the only entry point. Every connection from a browser or a script uses HTTPS on port `8443`, with TLS 1.2 and TLS 1.3 only.
- Port `8080` only answers with a permanent redirect (`301`) to HTTPS, and with `/healthz` for health checks.
- A self-signed certificate (RSA 2048, valid 365 days, for `localhost` and `127.0.0.1`) is generated at first start by the `certs` container. Its private key is only readable by Nginx.
- Grafana and Mailpit are served through Nginx under `/grafana/` and `/mailpit/`. Prometheus is not exposed at all.
- Inside the backend, Vault also uses TLS: clients verify its certificate, plain HTTP and unknown certificates are refused.
- Nginx does not disclose its version (`server_tokens off`).

#### Host Header Validation

Each request carries a `Host` header naming the requested site. An attacker can forge it to poison generated links (for example password reset links) or to turn a redirect towards another site. Nginx therefore only accepts the host names it serves:

| Port | Accepted host names | Any other host name |
|---|---|---|
| `8443` (HTTPS) | `localhost`, `127.0.0.1` | `400` |
| `8080` (HTTP redirect) | `localhost`, `127.0.0.1` | `400` |
| `8081` (`stub_status`, internal) | `localhost`, `127.0.0.1`, `nginx` (name used by the exporter on the container network) | `400` |

- On each port, a `default_server` block receives every request whose host name matches no declared name and answers `400` without serving or forwarding anything. Without it, the only block of a port acts as the default server and accepts any host name.
- The redirects built from the host name (`8080` to HTTPS, `/grafana` and `/mailpit`) can therefore only point to `localhost` or `127.0.0.1`.
- Django applies the same check on its own routes (`ALLOWED_HOSTS`), as a second layer.

This protection used to be provided indirectly by the Vite development server, which rejects unknown hosts. It became an explicit Nginx rule when the frontend moved to compiled files served by Nginx.

#### Web Application Firewall

Nginx embeds **ModSecurity v3** with the **OWASP Core Rule Set 4.25.1**, in blocking mode:

- Anomaly scoring: each matching rule adds points, and a request reaching the inbound threshold (5) is rejected with `403`.
- Paranoia level 1, which blocks common attacks with a low false positive rate.
- Allowed HTTP methods: `GET`, `HEAD`, `POST`, `OPTIONS`, `PUT`, `PATCH`, `DELETE`.
- Request bodies are limited to 20 MB. 

Project-specific rules:

| Rule | Scope | Purpose |
|---|---|---|
| `10002` | Frontend routes | Blocks backticks in request arguments |
| `10001` | `/@id/` only, development mode only | Disables rule 930130 for the internal paths of the Vite development server. Not loaded in the default mode. |
| `10010` | `POST /grafana/api/ds/query` only | Disables rule 942100: Grafana's PromQL queries are detected as SQL injection (false positive) |

Each exception is limited to one rule and one path, so the rest of the rule set stays active everywhere.

Protected media (user avatars) are served by Nginx only after Django has authorized the request, through an internal location that cannot be requested directly by a browser.

#### Secrets Management with HashiCorp Vault

No secret is stored in the repository or in an environment file. `vault/init/secrets.list` only declares secret names.

- **Generated secrets**: Django and cleanup secret keys, database passwords, and Grafana and Mailpit passwords are randomly generated at first start and stored in Vault (KV version 2 engine, under `secret/`). Vault encrypts its data before writing it to the `vault_data` volume.
- **One identity per service**: Django and the cleanup service each have their own AppRole and a read-only policy limited to their own secrets path (`secret/django`, `secret/cleanup`). Neither can read the secrets of the other.
- **Automatic initialization**: `vault-init` initializes Vault once (5 key shares, 3 required to unseal), unseals it at every start, configures the engines, policies and AppRoles, then watches Vault and unseals it again if it restarts.
- **Services without Vault support**: MariaDB, Grafana and Mailpit cannot query Vault. `vault-init` writes their passwords into files, each in a dedicated volume mounted read-only in that service only (`chmod 400`, owned by the service user). The MariaDB root password is generated once and never stored in Vault.
- **Startup safety**: Django waits up to 60 seconds for Vault (reachable, unsealed, credentials available) and refuses to start without its secrets.

#### Application Security

User passwords are hashed and salted by Django (PBKDF2). JWT access and refresh tokens are stored in `HttpOnly`, `Secure`, `SameSite=Lax` cookies, and CSRF protection is enforced on unsafe requests (see [Technical Choices]).

#### Accepted Trade-offs

Some choices are imposed by the requirement of a fully automatic start with a single command on a local machine:

| Trade-off | Mitigation | Production alternative |
|---|---|---|
| Vault unseal keys and root token stored in the `vault_keys` volume | Volume mounted only in `vault-init`, file in `chmod 600`, root token removed from memory after configuration | Auto-unseal with an external KMS or HSM, root token revoked |
| Self-signed TLS certificates | Certificates verified by every Vault client, private keys mounted only where needed | Certificates issued by a certificate authority |
| `disable_mlock = true` in Vault (rootless containers lack the `IPC_LOCK` capability) | No secret is swapped to disk if the machine has no swap | Vault run with `IPC_LOCK` |
| Service passwords stored as files in volumes | One volume per service, read-only, `chmod 400` | Vault database engine with short-lived credentials |

### Monitoring

The monitoring stack relies on **Prometheus** for metrics collection and **Grafana** for visualization. Both are isolated in the `monitoring` network.

#### Metrics Collection

Prometheus scrapes its targets every 15 seconds and keeps the data for 15 days:

| Target | Source | Metrics |
|---|---|---|
| `prometheus` | Prometheus itself | Internal metrics |
| `exporter-nginx:9113` | Nginx `stub_status` page, on an internal port (`8081`) that is never published | Active connections, request rate, connection states |
| `exporter-podman:9882` | Rootless Podman API socket of the host | Container state, health, restarts, CPU, memory, network |

The Podman exporter needs the Podman user socket: `make` enables it automatically if necessary. The Prometheus configuration can be validated with `make check-prom`.

#### Dashboards

Grafana is provisioned from files: the Prometheus data source and the dashboards are created automatically at startup and cannot be modified or deleted from the interface.

- **Trance - Conteneurs**: container states over time, restarts during the last hour, healthcheck status, CPU, memory and network usage, and an inventory of the running containers. A selector filters the containers to display. 
- **Trance - NGINX**: availability of the exporter and of Nginx, active connections, requests per second, connection states and lost connections.

#### Access

Grafana is available at `https://localhost:8443/grafana/` with the user `Anafarg`. Its password is generated by Vault and displayed with:

```bash
make grafana-password
```

Sign-up, anonymous access, plugin management and external update checks are disabled.

#### Troubleshooting

The time range of the dashboards is computed by the browser. If the dashboards display "No data" while the targets are up, check that the clocks of the host and of the machine running the containers are synchronized (for example, a virtual machine coming back from sleep).

## Database Schema

The application uses MariaDB as its relational database management system. The database structure is defined through Django models and maintained through Django's migration system.

The database is organized into three main categories:

- **Application tables:** eight core tables storing users, friendships, game parties, game sessions, chat conversations, conversation memberships, chat messages and login activities.
- **Django system tables:** tables supporting permissions, groups, administration, sessions, content types and migration tracking.
- **JWT token management tables:** tables provided by Simple JWT to track outstanding tokens and blacklist revoked refresh tokens.

### Entity Relationship Diagram

The [complete database schema](docs/diagrams/database_full.png) includes all application tables, Django system tables and JWT token management tables.

The [core database schema](docs/diagrams/database_core.png) provides a simplified representation focusing exclusively on the eight application tables and their relationships.

### Database Models

The application relies on eight core Django models. All core models use an automatically generated `BigAutoField` as their primary key.

| Model | Purpose | Key fields |
|---|---|---|
| User | Account, profile and online presence management | `email` (EmailField), `username` (CharField), `last_seen` (DateTimeField) |
| Friendship | Relationships between users | `requester` and `addressee` (ForeignKey), `status` (CharField) |
| Party | Multiplayer lobby management | `player_1` and `player_2` (ForeignKey), `status` (CharField), rematch flags (BooleanField) |
| GameSession | Individual game rounds | `party` (ForeignKey), `board` (CharField), `winner_slot` (PositiveSmallIntegerField) |
| ChatConversation | General chat conversation | `type` and `name` (CharField) |
| ChatConversationMember | Conversation membership | `conversation` and `user` (ForeignKey) |
| ChatMessage | Chat messages | `conversation` and `sender` (ForeignKey), `content` (TextField) |
| LoginActivity | Historical login activity | `user` (ForeignKey), `created_at` (DateTimeField) |

The database uses foreign keys, unique constraints, check constraints and indexes to maintain data integrity and support efficient queries.

The separation between parties and game sessions allows multiple game rounds to be associated with the same pair of players. Conversation memberships associate users with chat conversations, while login activity records provide historical data for analytics.

For a detailed description of all core models, field types, relationships, integrity constraints and database design choices, see the [Database Models documentation](docs/database_models.md).

## Features List
- User registration and authentication.
- User profile management and custom avatars.
- Friendship requests and friend list management.
- Online user presence detection.
- General chat.
- Online multiplayer tic-tac-toe
- Automatic matchmaking
- Server-side game logic and move validation
- Game session management, rematches and forfeits
- Game history and individual player statistics
- Global leaderboard
- User activity analytics
- Secure HTTPS communication
- Containerized infrastructure
- Application monitoring
- Automated testing and continuous integration
### Backend

| Feature | How it works | Team |
|---|---|---|
| User registration and authentication | Django REST Framework and Simple JWT; access and refresh tokens stored in HttpOnly cookies, CSRF protection on unsafe requests | Raphaël |
| User profile management and custom avatars | Endpoints to read and update the username, e-mail and password; uploaded avatars are checked by the backend (format and dimensions, with Pillow) and served by Nginx only after Django has authorized the request | Raphaël |
| Friendship requests and friend list management | Friendship model with a requester, an addressee and a status; endpoints to send, accept and remove requests | Raphaël |
| Online user presence detection | The frontend sends a regular heartbeat; the backend updates the `last_seen` field of the user | Raphaël |
| General chat | Conversations, memberships and messages stored in the database and exposed through the API | Raphaël |
| Online multiplayer tic-tac-toe | Two players per party, game rounds stored as game sessions | Raphaël |
| Automatic matchmaking | The backend pairs waiting players into a party | Raphaël |
| Server-side game logic and move validation | Every move is checked by the backend (turn, free cell, winner) before being saved | Raphaël |
| Game session management, rematches and forfeits | A party can contain several sessions; players can ask for a rematch, and leaving a game counts as a forfeit | Raphaël |
| Game history and individual player statistics | Computed from the stored parties and game sessions | Raphaël |
| Global leaderboard | Ranking of players computed from game results | Raphaël |
| User activity analytics | Based on the login activity records | Raphaël |

### Infrastructure and Quality

| Feature | How it works | Team |
|---|---|---|
| Secure HTTPS communication | Nginx is the only entry point, TLS 1.2 and 1.3 only, HTTP redirected to HTTPS, ModSecurity with the OWASP Core Rule Set | Sébastien |
| Containerized infrastructure | Rootless Podman and Podman Compose, one `make` command builds and starts all services; secrets managed by HashiCorp Vault | Sébastien |
| Application monitoring | Prometheus collects metrics, Grafana displays provisioned dashboards | Sébastien |
| Automated testing and continuous integration | Django, Vitest, Playwright, Vault, cleanup and WAF tests run by GitHub Actions on every pull request | Sébastien |


### Frontend

| Feature | How it works | Team |
|---|---|---|
| Registration and login | Forms validated in the frontend (username length, password rules) then by the backend; errors are shown to the user | Céline |
| Session handling | At startup the frontend asks the backend for the session; JWT cookies are refreshed automatically | Céline |
| Logout | Backend blacklists the refresh token and deletes the cookies; a message is displayed if it fails | Céline |
| Navigation and protected pages | Dropdown menu and router guards: pages are reachable only according to the login state | Céline |
| Avatars | Default avatar, predefined list, or custom upload (validated by the backend) | Céline |
| Design system | Reusable components (`DropDownMenu`, `PopupModal`, `UserLink`, form inputs…) used by the whole team | Céline |
| Dashboard page | Landing page after login with access to every page | Céline |
| Chat page | Shared chat interface that loads messages, lets users send and delete messages, and refreshes periodically | Ferdinand |
| Game page |  |  |
| Profile page | User information, game analytics (Chart.js), friends block with online status | Céline, Lyes, ferdinand |
| Public profile | Page of another player (avatar, status, member since, statistics, friend buttons) | Céline, Lyes, ferdinand |
| Settings | Editing username, e-mail, password and avatar through popups | Céline |
| About page | Presents the project and the team; reachable from the footer (`/about`) | Céline |
| Terms of Service page | Page describing the rules of use of the site; reachable from the footer (`/terms`) | Céline |
| Privacy Policy page | Page explaining which personal data is collected and how it is used; reachable from the footer (`/privacy`) | Céline |
| Design system | Reusable components (dropdown, popup, inputs, user link...) | Céline |
| Visual identity of the site | Overall aesthetics (colors, typography, layout), header images, About page images and default/predefined avatar images, reused by the game and the chat | Céline |

## Modules

### <u>Major Modules</u>

#### <u>***User Management - Standard User Management and Authentication***</u>

**Justification**

A centralized authentication and user management system is essential for a platform built around user accounts and interactions.

**Implementation**

Frontend profile page and user account interfaces.

Backend API endpoints handling authentication and user-related operations.

**Contributors**

cle-rouz, rcochran, frene

---
#### <u>***Web - Allow Users to Interact with Other Users***</u>

**Justification**

Social interactions are an important part of a user-centered platform, allowing users to communicate and connect with one another.

**Implementation**

Frontend chat interface.

User profile pages displaying personal information and friend lists.

Backend API endpoints and request handling for user interactions.

**Contributors**

frene, rcochran, cle-rouz

---
#### <u>***Gaming and User Experience - Implement a Complete Web-Based Game Where Users Can Play Against Each Other***</u>

**Justification**

Gaming is one of the core features of the platform and provides users with an interactive experience.

**Implementation**

Frontend game interface with polling to retrieve game updates.

Backend API endpoints handling matchmaking, game sessions, game logic, and state validation.

**Contributors**

lfournie, rcochran

---
#### <u>***Cybersecurity - Implement WAF/ModSecurity (Hardened) + HashiCorp Vault for Secrets***</u>

**Justification**

Protect the site against common web attacks and keep every secret out of the repository and out of any .env file.

**Implementation**

ModSecurity with the OWASP CRS rules in front of nginx over HTTPS; Vault generates every secret on first start and hands them out through AppRole or files, with one read-only identity per service and TLS between services.

**Contributors**

serruf

---
#### <u>***Data and Analytics - Advanced Analytics Dashboard with Data Visualization***</u>

**Justification**

Providing users with access to meaningful statistics and visual insights improves the overall user experience and makes the platform more informative.

**Implementation**

Chart.js was used to integrate interactive charts and visual representations of user statistics.

**Contributors**

lfournie, rcochran

---
#### <u>***DevOps - Monitoring System with Prometheus and Grafana***</u>

**Justification**

Get started with DevOps through a module that runs alongside the application, with no dependency on the other modules.

**Implementation**

Prometheus collects metrics from the services and Grafana displays them in dashboards; Vault generates the Grafana admin password.

**Contributors**

serruf

---
#### <u>***Remote Players - Enable Two Players on Separate Computers to Play the Same Game in Real Time***</u>

**Justification**

Allowing users to play together from separate computers makes multiplayer gaming possible regardless of their physical location.

**Implementation**

Polling was implemented to synchronize game states between players, replacing the use of WebSockets.

**Contributors**

lfournie, rcochran

---
### <u>Minor Modules</u>

#### <u>***Web - Use a Frontend Framework (React, Vue, Angular, Svelte, etc.)***</u>

**Justification**

Using a frontend framework simplifies development, improves code organization, and makes the interface easier to maintain.

**Implementation**

Vue.js was used as the frontend framework.

**Contributors**

cle-rouz, lfournie, frene

---
#### <u>***Web - Use a Backend Framework (Express, Fastify, NestJS, Django, etc.)***</u>

**Justification**

Using a backend framework provides a structured foundation for application development and simplifies request handling and backend maintenance.

**Implementation**

Python Django was used as the backend framework.

**Contributors**

rcochran

---
#### <u>***Web - Use an ORM for the Database***</u>

**Justification**

The application relies on several relationships between users and other database entities. An ORM simplifies database interactions, makes relationships easier to manage, and avoids having to write SQL queries manually.

**Implementation**

Django ORM was used to manage database models, relationships, and queries.

**Contributors**

rcochran

---
#### <u>***Web - Custom-Made Design System with Reusable Components, Including a Proper Color Palette, Typography, and Icons (Minimum: 10 Reusable Components)***</u>

**Justification**

A consistent design system improves the visual identity of the platform, provides a coherent user experience, and makes frontend development and maintenance easier.

**Implementation**

A custom design system was developed with a shared color palette, typography, icons, and reusable frontend components.

**Contributors**

cle-rouz, lfournie, frene

---
#### <u>***User Management - User Activity Analytics and Insights Dashboard***</u>

**Justification**

In a user-centered platform, activity analytics provide useful insights into user engagement and platform usage.

**Implementation**

Chart.js was used to display activity data through visual charts.

Backend API endpoints were implemented to retrieve user activity information and statistics.

**Contributors**

rcochran, lfournie

---
#### <u>***User Management - Game Statistics and Match History (Requires a Game Module)***</u>

**Justification**

Since the platform already includes multiplayer gaming, providing users with access to their game statistics and match history is a natural extension of the gaming experience.

**Implementation**

Chart.js was used to visualize game statistics.

Backend API endpoints were implemented to retrieve player statistics, match history, and leaderboard data.

**Contributors**

rcochran, lfournie

---
#### <u>***Module of Choice - Continuous Integration***</u>

**Justification**

Check on every push that the security protections still work, so a regression is caught before it reaches main.

**Implementation**

A GitHub Actions workflow (WAF_test.yml) starts the stack in a test configuration (compose.ci.yaml) and checks that the WAF blocks malicious requests.

**Contributors**

seruff

---
#### <u>***Accessibility and Internationalization - Support for Additional Browsers (Firefox, Chromium, Edge, Opera)***</u>

**Justification**

Supporting multiple browsers makes the platform accessible to a wider range of users, regardless of their browser preferences.

**Implementation**

The application was tested for compatibility across the supported browsers.

**Contributors**

cle-rouz, lfournie, frene, rcochran

---
### Points Summary

| Module Category | Number of Modules | Points per Module | Point Total |
|---|---:|---:|---:|
| Major | 7 | 2 | 14 |
| Minor | 8 | 1 | 8 |
| **Total** | **15** | | **22** |

The project achieves 22 points through the implementation of 7 Major modules and 8 Minor modules.

## Individual Contributions
### Céline — cle-rouz
Céline developed the whole frontend, except for the game and the chat pages (developed by Lyes and Ferdinand), and created the visual style of the site, which the game and the chat were then adapted to.
**Implemented:**
- Single-page application shell: the root component `App.vue` (footer, `<router-view>` that displays the current page), so that pages change without reloading the site.
- Frontend architecture: routing, authentication store, folder organisation (`views`, `components`, `services`, `stores`).
- Common pages: home, registration, login, dashboard, profile, public profile of another player, settings, about, terms & privacy.
- Header with navigation menu, footer.
- Authentication flow with the backend: cookies, CSRF, session restoration at startup, automatic token refresh.
- Avatar management (default, predefined list, custom upload) and editing popups for username, e-mail, password and avatar.
- Reusable components used by the whole team, forming the custom-made design system.
- Visual identity of the site: overall aesthetics (colors, typography, layout) and the avatar/header/about images.
- Unit tests (Vitest) and end-to-end tests (Playwright).

**Difficulties encountered:**
- Learning Vue, TypeScript, and Bootstrap from scratch → small, incremental steps, component by component, using official documentation.
- Understanding the front-end/back-end connection (API calls, response formats) → shared API documentation (`docs/` folder) and regular coordination with the back-end team.
- No warning or error in the browser console. A failed request makes the browser log an error, which we wanted to avoid We solved it through many discussions with the backend team, the backend now has dedicated endpoints which always answer 202 and a success bolean, and the front handles depending on the status of the success

### Ferdinand — frene

Ferdinand contributed to the design and implementation of the chat feature for both Frontend and Backend and the Friendlist

**Implemented:**

- Chat frontend: Built the chat page and message interface, including loading, sending and deleting messages, periodic refresh, and error handling.
- Chat backend (team contribution): Contributed to the backend chat implementation alongside Raphael, including conversation and message handling.
- Friend-list: Built the friend-list interface and connected it to the backend for displaying friends and online status, and managing friend requests.

**Difficulties encountered:**

The learning Process and the communication were the two most challenging aspects for me. 
For the former learning from scratch not one language but several ones plus new technologies all at once was quite challenging. On top of that, understanding the relationship between frontend to backend, as well as grasping the purpose and mechanics of request and APIS, took time and effort to fully understand.
As for the later, I'm not used to communicate often, and this is something I genuinely struggle with, i must improve on. But "Practices makes it perfect." And while it's not overcomed at all, I've still got a long way to go, I still must work on it!

### Lyes — lfournie

As Project Manager, Lyes coordinated team organization, communication and progress throughout the project. As a Developer, he mainly contributed to frontend implementation, particularly multiplayer gaming and analytics.

**Implemented:**

- Organized team meetings, tracked progress, discussed technical challenges and documented decisions and action items.
- Created and maintained two Trello boards for project tracking and technical tasks, in collaboration with the Product Owner and Technical Lead.
- Facilitated team discussions and helped resolve organizational and interpersonal difficulties.
- Implemented the multiplayer frontend, including matchmaking, game state management, board interactions, synchronization and rematches.
- Designed and implemented the analytics dashboard using Chart.js and reusable components.
- Implemented frontend heartbeat requests for online presence detection and active game session management.

**Difficulties encountered:**

- Coordinating contributors across different modules required regular communication, clear task distribution and synchronization.
- Keeping branches synchronized and resolving conflicts required careful integration and regular testing.
- Implementing multiplayer features required understanding API responses, polling and game state synchronization, addressed through debugging and close collaboration with the backend developer.
- Learning Vue.js, TypeScript and Chart.js while implementing complex features required progressive learning, experimentation and technical documentation.


### Raphaël — rcochran
**Implemented :**
- Django backend architecture, database modeling, migrations and REST API development.
- Authentication and security : JWT, HttpOnly cookies, CSRF protection and user management.
- Profile and avatar management, friendships and online presence.
- Multiplayer game backend : game logic, matchmaking, session management, concurrency handling and inactive party cleanup ; this whole part has been developed in close collaboration with Lyes (lfournie) through pair programming and joint business logic design.
- Player statistics, match history, leaderboard and user activity analytics.
- Contribution to general chat integration and improvements.
- Demonstration data generator and fixture management.
- Backend automated testing, debugging and pull requests reviews.
- Technical documentation, database diagrams.

**Difficulties encountered:**

- Learning Python, Django, Django REST Framework ; progressive learning, official documentation, experimentation and incremental implementation.
- Securing authentication while maintaining a seamless user experience : iterative implementation of cookie-based JWT authentication, CSRF protection, token refresh and session restoration, supported by extensive automated testing.
- Handling concurrent requests in multiplayer matchmaking and game management : database transactions, row-level locking and dedicated concurrency tests.
- Maintaining backend reliability as the application grew more complex : modular code organization, automated testing, regression tests and peer code reviews.

### Sébastien — seruff
Sébastien researched and presented to the team the possible choices for the stack, then designed and built the infrastructure, the security layer, the monitoring and the continuous integration.

**Implemented:**
- Technical research and proposals: comparison of the possible tools, services and versions for each part of the stack, presented to the team with their advantages and trade-offs to support the final choices.
- Containerized infrastructure: rootless Podman and Podman Compose, isolated networks (frontend, backend, monitoring, mail), a single `make` command on a blank machine, without any `.env` file or value to enter by hand.
- Production frontend: multi-stage build compiling the Vue.js application into the Nginx image, with a separate development mode keeping hot reload.
- Secrets management with HashiCorp Vault: automatic initialization and unsealing, generated secrets, one identity and one read-only policy per service, password files for the services that cannot query Vault, TLS between Vault and its clients.
- Web security: HTTPS-only entry point, ModSecurity with the OWASP Core Rule Set and narrowly scoped exceptions, Host header validation on every Nginx port, protected media served only after Django's authorization.
- Cleanup service for abandoned games, running with a restricted database user.
- Monitoring: Prometheus, Nginx and Podman exporters, Grafana dashboards provisioned from files.
- Continuous integration: four GitHub Actions workflows and the test scripts for Nginx/WAF, Vault and the cleanup service.

**Difficulties encountered:**
- Containers: rootless Podman brings its own constraints (drop health checks, startup order between services). Persistent volumes could also hide bugs that only appear on a fresh machine.
- Initialization: on a blank machine, Vault, MariaDB and Django depend on each other, and some initialization scripts only run once, on an empty database → wait loops with time limits, services restarting until their dependencies are ready, and a clear order: Vault first, then the secrets, then the services.
- Edge cases of Vault: unsealing it again after a restart, never regenerating existing secrets, keeping Vault and database volumes consistent (a mismatch locks the database out), file ownership for each service user, running without memory locking in rootless containers → a dedicated `vault-init` container watching Vault, and an automated test suite covering these cases.
- Security: finding the balance between protection and false positives (Grafana queries detected as SQL injection, internal paths of the development server), and protections that disappear silently when the architecture changes (the Host header check previously provided by the Vite server) → exceptions limited to one rule and one path, and security tests run on every change to catch regressions.
- Teamwork: Sébastien tended to picture teamwork as simpler than it is, and to move forward alone on technical subjects. This project made him experience both its advantages (shared knowledge, reviews catching mistakes, decisions challenged by other points of view) and its difficulties (coordination between branches, explaining technical choices, keeping everyone informed) → documentation for the team, shared Git workflow, regular communication. This experience made him even more motivated to work in teams in the future.

## Testing

The project relies on automated testing to ensure application reliability, validate business logic and prevent regressions during development.

### Backend Tests

Backend tests are implemented using Django's testing framework and Django REST Framework's testing utilities.

The test suite covers:

- User registration, authentication and JWT token lifecycle.
- Cookie management and CSRF protection.
- Profile updates, password management and avatar validation.
- Friendship requests and relationship management.
- General and in-game user presence.
- Matchmaking, game logic and move validation.
- Party lifecycle, rematches, forfeits and game cleanup.
- Chat messages and conversation management.
- Game statistics and user activity analytics.
- Database constraints and business rules.

Tests cover successful operations, invalid inputs, permission restrictions and edge cases.

Regression tests are added when bugs are identified to prevent previously resolved issues from recurring.

The backend test suite runs against a dedicated test database, isolated from the application database.

To run the complete backend test suite from the root directory:

```bash
make django-test
```

Backend tests are also executed automatically through GitHub Actions as part of the continuous integration workflow.

Backend test files are located in [`app/core/tests/`](app/core/tests/).


### Frontend Tests

Frontend tests are split in two levels.

#### Unit tests (Vitest)

Vitest tests the frontend logic without a browser. The specs are located in `frontend/src/tests/Vitest_Front_Alone/` and cover:

- The services calling the backend (`src/services/site/`): login, logout, session retrieval.
- `sendAuthRequestToBack`, the wrapper used for every authenticated request: token refresh on a 401 response, logout and redirection to `/login` if the refresh fails, and a 503 response (without logout) if the backend is unreachable.
- The authentication store (`authentificationState`): login and logout state changes.
- The router (`router/index.ts`): protected and public routes.
- The form validation rules (username length, password rules: 8 to 40 characters, no space, at least one lowercase, one uppercase, one digit and one special character).

To run all the unit tests from the frontend/ directory

```
npx vitest run 
```

#### End-to-end tests (Playwright)

Playwright drives a real browser on the running application (`https://localhost:8443`). Chromium is used by default, and other browsers such as Firefox or Microsoft Edge can be added in `playwright.config.ts`. The tests are in `frontend/e2e/` and the login is done through a shared helper (`connect_Helpers.ts`). They cover:

- Login: valid credentials, wrong username, wrong password.
- Logout: the refresh token is blacklisted after logout (replaying it returns 401), and a custom error message is displayed if the backend fails during logout.
- Dashboard: footer links, navigation menu.
- Profile and public profile pages: information, friends, statistics, error cases.
- Settings: editing the username, e-mail, password and avatar through popups (including the refusal of an already used e-mail and the upload of several test images).
- Router guards: access to pages depending on whether the user is logged in or not.

An additional test checks the behaviour with an expired refresh token. It only works if the token lifetime is shortened in the settings, so it is excluded from the default run.

To run the end-to-end tests(chromium by default) from the frontend/ directory:
```
npx playwright test
```
To run the tests on other browsers, add a project in `playwright.config.ts`, install firefox, edge and opera:

    projects: [
      { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
      { name: 'firefox',  use: { ...devices['Desktop Firefox'] } },
      { name: 'edge',     use: { ...devices['Desktop Edge'], channel: 'msedge' } },
	  { name: 'opera', 
	    use: { ...devices['Desktop Chrome'], 
	  	launchOptions: { executablePath:'<opera.exe path>'}}},
    ],

- Firefox must be installed first with
```
npx playwright install firefox
```
- Edge must be installed on the machine
```
sudo dnf config-manager addrepo --from-repofile=https://packages.microsoft.com/yumrepos/edge/config.repo
sudo dnf install microsoft-edge-stable
```
- Opera must be installed on the machine (https://www.opera.com/fr/download)
(Opera is not an officially supported Playwright browser, it works because Opera is based on Chromium.)
To run the tests on a single browser: 
```
npx playwright test --project=firefox
```

### Continuous Integration
GitHub Actions runs four workflows. Each one starts on a push that modifies its area, on every pull request targeting `main`, and manually from the Actions tab.

| Workflow | Triggered by changes in | Checks |
|---|---|---|
| Django and Vite Tests | `app/` | Django test suite against a MariaDB 11 service container, Vitest unit tests |
| Playwright tests | `frontend/` | End-to-end tests in Chromium against a running stack | 
| Vault & Cleanup tests | `vault/` | Vault configuration and permissions, cleanup service |
| WAF/NGINX tests | `nginx/` | HTTPS configuration, Nginx hardening, WAF |

#### Django and Vite Tests

The Django tests run on the GitHub runner against a MariaDB 11 service container, with secrets provided by GitHub Secrets. The Vitest suite runs in a separate job.

#### Playwright Tests

A partial stack (`certs`, `db`, `nginx`, `web`) is started with Podman Compose, the frontend being compiled into the Nginx image, and two test accounts are created inside the runner. The test files are distributed over a matrix of parallel jobs, so that one failing file does not stop the others. A single file can be selected when the workflow is started manually. Reports, screenshots and traces are uploaded as artifacts for 7 days.

#### Vault & Cleanup Tests

The workflow starts the stack with Vault and runs:

- `scripts/test_cleanup.sh --full`: the cleanup service runs, connects as the restricted `cleanup` user, cannot read the users table, cannot read Django's secrets in Vault, deletes abandoned parties, closes running parties as a forfeit when a player leaves, and stops cleanly.
- `scripts/test_vault.sh`: Vault is initialized and unsealed, Django obtains its secrets through its AppRole, the AppRole cannot write secrets or read other paths, Nginx cannot reach Vault or the database, no secret appears in the container configuration, Vault unseals itself after a restart, and restarting `vault-init` does not regenerate any secret.

#### WAF/NGINX Tests

`scripts/nginx.sh` checks:

- **HTTPS and TLS**: HTTP to HTTPS redirection, security headers, hidden server version, obsolete TLS protocols disabled.
- **Nginx behavior**: oversized uploads (25 MB) rejected, forged `Host` header rejected with `400`, `TRACE` and unknown methods rejected, oversized URIs and headers.
- **Sensitive files**: path traversal, off-by-slash misconfigurations, `.env` and `.git` not exposed, unknown API routes returning `404`.
- **Attacks blocked by the WAF**: 31 malicious requests (SQL injection, path traversal, local and remote file inclusion, command injection, Shellshock, PHP code injection, Log4Shell, security scanners and XSS) sent in query strings, form bodies, JSON bodies, cookies and headers.
- **False positives**: legitimate requests (accents, quotes, emojis, chat messages containing SQL keywords, Irish names, email addresses) must not be blocked.

#### CI Stack Without Vault

The Playwright and WAF workflows only need part of the stack. `compose.ci.yaml` is merged on top of `compose.yaml` to disable Vault for these tests: Django and MariaDB then read their passwords from GitHub Secrets. The main `compose.yaml` offers no way to disable Vault.

#### Running the Tests Locally

```bash
make django-test                                            # Django test suite
bash scripts/nginx.sh                                       # WAF and Nginx
bash scripts/test_vault.sh                                  # Vault (add --full for disruptive tests)
bash scripts/test_cleanup.sh                                # Cleanup service (add --full)
cd frontend && npx playwright test --config=playwright.config.ci.ts   # End-to-end tests
```

## Resources                     

### Official Documentation

**Backend and Database**

- [Python](https://docs.python.org/3/)
- [Django 5.2](https://docs.djangoproject.com/en/5.2/)
- [Django REST Framework](https://www.django-rest-framework.org/)
- [Simple JWT](https://django-rest-framework-simplejwt.readthedocs.io/en/stable/)
- [MariaDB](https://mariadb.com/docs/)
- [mysqlclient](https://mysqlclient.readthedocs.io/)
- [Gunicorn](https://docs.gunicorn.org/)
- [Pillow](https://pillow.readthedocs.io/)
- [hvac](https://python-hvac.org/)

**Frontend**

- [Vue.js](https://vuejs.org/guide/)
- [TypeScript](https://www.typescriptlang.org/docs/)
- [Vite](https://vite.dev/guide/)
- [Pinia](https://pinia.vuejs.org/)
- [Vue Router](https://router.vuejs.org/)
- [Bootstrap](https://getbootstrap.com/docs/5.3/)
- [Bootstrap Vue Next](https://bootstrap-vue-next.github.io/bootstrap-vue-next/)
- [Chart.js](https://www.chartjs.org/docs/)

**Infrastructure and Security**

- [Podman](https://docs.podman.io/)
- [Podman Compose](https://github.com/containers/podman-compose)
- [Nginx](https://nginx.org/en/docs/)
- [HashiCorp Vault](https://developer.hashicorp.com/vault/docs)
- [OWASP Core Rule Set](https://coreruleset.org/docs/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [Mailpit](https://mailpit.axllent.org/docs/)

**Monitoring**

- [Prometheus](https://prometheus.io/docs/)
- [Grafana](https://grafana.com/docs/)

**Testing and Continuous Integration**

- [Django Testing](https://docs.djangoproject.com/en/5.2/topics/testing/)
- [Django REST Framework Testing](https://www.django-rest-framework.org/api-guide/testing/)
- [Vitest](https://vitest.dev/guide/)
- [Playwright](https://playwright.dev/docs/intro)
- [GitHub Actions](https://docs.github.com/en/actions)

**Development Tools**

- [Git](https://git-scm.com/doc)
- [GNU Make](https://www.gnu.org/software/make/manual/)
- [MDN Web Docs](https://developer.mozilla.org/en-US/docs/Web)

### Additional Resources

#### Internal Technical Documentation

Additional documentation was written throughout the project to facilitate collaboration, clarify API contracts and document technical implementations.

- [Authentication and Connection](docs/authentication_and_connection.md)
- [Profile and Avatar API](docs/profile_and_avatar_api.md)
- [Friendship Management](docs/friendship.md)
- [Heartbeat and User Presence](docs/heartbeat.md)
- [Game API Contract](docs/game_api_contract.md)
- [Statistics](docs/statistics.md)
- [User Activity Analytics](docs/analytics.md)
- [Database Models](docs/database_models.md)
- [Prometheus on Virtual Machine](docs/Prometheus_on_vm.md)
- [Git Survival Guide](docs/survival_git.md)

#### Learning Resources

At the beginning of the project, the team dedicated time to learning the technologies required for web development.

- A custom Python tutorial was created by seruff to help team members become familiar with the language.
- JS, HTML and CSS courses were followed to establish a common foundation in web development.

This initial learning phase took place before the main development workflow began.

### Use of Artificial Intelligence

**rcochran**

ChatGPT was used as a technical and learning assistant during the project, for code reviews, optimization, and technical documentation. AI-generated suggestions and code were critically reviewed, adapted and tested before integration.

**cle-rouz**

AI assistants were used primarily as a learning tool, to ensure understanding before writing code:

- Understand how a website functions as a whole: the roles of the backend and frontend, and how they communicate.
- Understand concepts related to Vue.js, Pinia, Vue Router, Bootstrap Vue Next, and TypeScript, through step-by-step explanations tailored to a beginner level.
- Reformulate explanations and documentation to verify that the information was correctly understood.
- Generate code suggestions and examples, which were never copied blindly: each one was read, understood, discussed, then modified and adapted to my own code and naming choices, and tested before being integrated.
- Create images used on the site. 

**lfournie - Lyes - Project Manager**

An AI agent was used as a technical assistant for learning, debugging, code reviews, refactoring and technical documentation, particularly in Vue.js, TypeScript, Chart.js and Playwright. AI-generated suggestions were reviewed, adapted and tested before integration, with all final implementation decisions remaining under the developer's responsibility.

**seruff - Sébastien - Technical Lead**

Claude (Anthropic) was used as a technical and learning assistant, mainly to understand infrastructure and security concepts and to diagnose configuration issues. Every suggestion was questioned validated by running the stack and its test suites.

**frene - Ferdinand - Developer**

Have been using Copilot directly within Vscode to make learning easier and more efficient for both frontend and backend development. 
Those notes weren't blindly trusted and were double-checked (first by trying to understand where it came from and secondly by cross-referencing other sources if the ia sources weren't fully trusted).
The AI solution wether they involved explanation or code, were always tested and adapted for the sake of the project.
