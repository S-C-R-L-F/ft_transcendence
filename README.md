*This project has been created as part of the 42 curriculum by cle-rouz, lfournie, seruff, frene, rcochran.*

# ft_transcendence

## Table of Contents

- Description
- Instructions
- Team Information
- Project Management
- Technical Stack
- Database Schema
- Features List
- Modules
- Individual Contributions
- Testing
- Resources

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
During startup :
- Self-signed TLS certificates are generated when required
- Vault initializes the secrets required by the application
- MariaDB initializes its database.
- Django checks and applies the database migrations
- Django collects its static files and starts Gunicorn
- Frontend dependencies are installed and the Vite server is started
- Nginx serves as the HTTP reverse proxy and web application firewall.
- Monitoring, email testing and periodic game cleanup services are started.

Once the services are ready, open the application in your browser :

https://localhost:8443

The application uses a *self-signed* TLS certificate for local development. Your browser may display a certificate warning when accessing the website for the first time.

### Service Access

- Web application (main user interface): https://localhost:8443
- Grafana (monitoring dashboards) : http://127.0.0.1:3000
- Mailpit (email testing interface) : http://localhost:8025

### Demonstration Data

TODO : complete this block after merging pr #67 or delete it.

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

More commands are available, type the help command to display the whole list.

## Team Information

rcochran - Raphaël - Product Owner
lfournie - Lyes - Project Manager
seruff - Sébastien - Technical Lead
cle-rouz - Céline - Developer
frene - Ferdinand - Developer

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
- Vue.js ^3.5.42 - Frontend framework
- Typescript ~6.0.0 - Static typing
- Vite ^8.2.2 - Development and build server
- Pinia ^4.0.3 - State management
- Vue Router ^5.3.1 - Navigation
- Bootstrap ^5.3.8 - Responsive interface
- Bootstrap Vue Next ^1.2.2 - Vue components
- Chart.js ^4.6.2 - Statistics visualization
- Vue Chart.js ^5.3.7 - Graphics integration
- Vitest ^5.0.5 - Frontend tests
- Playwright ^1.64.1 - End-to-end functional tests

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
MariaDB : version 11
HashiCorp Vault : 1.21
Nginx : 4.25.1-nginx-lts
Grafana : 13.2
Prometheus : 3.13.3
Mailpit : 1.31.0
Nginx Prometheus Exporter : 1.21.2
Alpine Linux (certificates) : 3.23

### Security

[ coucou seb, un petit mot ]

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

## Modules

### Major Modules
### Minor Modules
### Points Summary

## Individual Contributions
[ chacun un petit mot  ci-après svp ]
### Céline — cle-rouz
### Ferdinand — frene
### Lyes — lfournie
### Raphaël — rcochran
### Sébastien — seruff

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

[ coucou le front, à vous l'antenne ]

### Continuous Integration

[ coucou seb, un petit mot ]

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
