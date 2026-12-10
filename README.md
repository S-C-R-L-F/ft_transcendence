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

**rcochran - Raphaël - Product Owner**



**lfournie - Lyes - Project Manager**

team coordination, meeting organization and reporting, Trello structure and automation, task tracking, communication management and conflict resolution.

**seruff - Sébastien - Technical Lead**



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

[ coucou seb, un petit mot ]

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

#### <u>**_User Management - Standard user management and authentication_**</u>

**Justification**

**Implementation**

**Contributors**

#### <u>**_Web - Allow users to interact with other users_**</u>

**Justification**

**Implementation**

**Contributors**

#### <u>**_Web - A public API to interact with the database_**</u>

**Justification**

**Implementation**

**Contributors**

#### <u>**_Gaming and user experience - Implement a complete web-based game where users can play against each other._**</u>

**Justification**

**Implementation**

**Contributors**

#### <u>**_Cybersecurity - Implement WAF/ModSecurity (hardened) + HashiCorp Vault for secrets_**</u>

**Justification**

**Implementation**

**Contributors**

#### <u>**_Data and Analytics - Advanced analytics dashboard with data visualization._**</u>

**Justification**

**Implementation**

**Contributors**

#### <u>**_Devops - Monitoring system with Prometheus and Grafana._**</u>

**Justification**

**Implementation**

**Contributors**

### <u>Minor Modules</u>

#### <u>**_Web - Use a frontend framework (React, Vue, Angular, Svelte, etc.)._**</u>

**Justification**

**Implementation**

**Contributors**

#### <u>**_Web - Use a backend framework (Express, Fastify, NestJS, Django, etc.)._**</u>

**Justification**

**Implementation**

**Contributors**

#### <u>**_Web - Use an ORM for the database_**</u>

**Justification**

**Implementation**

**Contributors**

#### <u>**_Web - Custom-made design system with reusable components, including a proper color palette, typography, and icons (minimum: 10 reusable components)._**</u>

**Justification**

**Implementation**

**Contributors**

#### <u>**_User Management - User activity analytics and insights dashboard_**</u>

**Justification**

**Implementation**

**Contributors**

#### <u>**_User Management - Game statistics and match history (requires a game module)_**</u>

**Justification**

**Implementation**

**Contributors**

#### <u>**_Devops - Health check and status page system with automated backups and disaster recovery procedures_**</u>

**Justification**

**Implementation**

**Contributors**

### Points Summary

| Module Category | Number of Modules | Points per Module | Point Total |
|---|---:|---:|---:|
| Major | 7 | 2 | 14 |
| Minor | 7 | 1 | 7 |
| **Total** | **14** | | **21** |

The project achieves 21 points through the implementation of 7 Major modules and 7 Minor modules.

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

As Project Manager, Lyes facilitated team coordination and communication throughout the project.

His project management responsibilities included:

- **Meeting Organization:** Scheduled and led team meetings to review progress, discuss technical challenges and set priorities. Documented decisions and action items in meeting reports.
- **Trello Organization:** Set up two Trello boards for overall project tracking and technical tickets, designing their structure, automation and defined their content in collaboration with the Product Owner and Technical Lead.
- **Team Communication:** Managed group communication and helped resolve interpersonal and organizational friction through discussion and coordination.

As a Developer, his main contributions focused on frontend implementation:

- **Tic-Tac-Toe:** Implemented the multiplayer game's frontend, including matchmaking, game state management, board interactions, synchronization and rematches. Addressed synchronization and lifecycle issues through debugging and end-to-end testing.
- **Profile Analytics:** Designed and implemented the analytics dashboard using Chart.js and reusable components, integrating statistics and activity data.
- **Heartbeat:** Implemented frontend heartbeat requests for online presence detection and active game session management.

He also handled Git integration challenges, including branch synchronization and conflict resolution, and participated in code reviews and feature validation.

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
[ chacun un petit mot  ci-après svp ]

**frene - Ferdinand - Developer**

Have been using Copilot directly within Vscode to make learning easier and more efficient for both frontend and backend development. 
Those notes weren't blindly trusted and were double-checked (first by trying to understand where it came from and secondly by cross-referencing other sources if the ia sources weren't fully trusted).
The AI solution wether they involved explanation or code, were always tested and adapted for the sake of the project.