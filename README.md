# Transcendence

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

### Prerequisites

The project runs in a containerized Linux environment using rootless podman.
The following tools must be available on the host machine :
- Git
- Gnu Make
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
- Self signed TLS certificates are generated when required
- Vault initializes the secrets required by the application
- MariaDB initializes its database.
- Django checks and applies the database migrations
- Django collects its static files and starts Gunicorn
- Frontend dependencies are installed and the Vite server is started
- Nginx serves as the http revesre proxy and web application fireball.
- Monitoring, email testing and periodic game cleanup services are started.

Once the services are ready, open the application in your browser :

https://localhost:8443

The application uses a *self-signed* TLS certificate for local development. Yout browser may display a certificate warning when accessing the website for the first time.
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

### Work Organization
### Git Workflow
### Communication

## Technical Stack

### Frontend
- Vue.js ^3.5.42 - Framework frontend
- Typescript ~6.0.0 - Static type
- Vite ^8.2.2 - Development and build server
- Pinia ^4.0.3 - State management
- Vue Router ^5.3.1 - Navigation
- Bootstrap ^5.3.8 - Responsive interface
- Bootstrap Vue Next ^1.2.2 - Vue components
- Chart.js ^4.6.2 - Statistics visualization
- Vue Chart.js ^5.3.7 - Graphics integration
- Vitest ^5.0.5 - Frontend tests
- Playwright ^1.64.1 - E2E functionnal tests

### Backend
- Django ~=5.2.15 - Backend framework and ORM
- Django REST Framework ~=3.171 - API REST
- Simple JWT ~=5.5.1 JWT Authentication
- Gunicorn ~=26.0.0 - WSGI Server (web server gateway interface)
- mysqlclient ~=2.3.0 Mariadb connector
- Pillow ~=13.0.0 - avatars management
- hvac - Vault communication

### Database
### Infrastructure
MariaDB : version 11
HashiCorp Vault : 1.21
Nginx : 4.25.1-nginx-lts
Grafana : 13.2
Prometheus : 3.13.3
Mailpit : 1.31.0
Nginx Prometheus Exporter : 1.21.2
Alpine Linux (certificats) : 3.23

### Security
### Monitoring

## Database Schema

### Entity Relationship Diagram
### Database Models

## Features List
- Uesr registration and authentication.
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

### User Management
### Authentication and Security
### Social Features
### Game Management
### Statistics and Analytics

## Modules

### Major Modules
### Minor Modules
### Points Summary

## Individual Contributions

## Testing

### Backend Tests
### Frontend Tests
### Continuous Integration

## Resources

### Official Documentation
### Additional Resources
### Use of Artificial Intelligence