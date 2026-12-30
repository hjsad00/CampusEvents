# CampusEvents

Plateforme web distribuée dédiée à la centralisation et à la gestion des événements étudiants organisés par les clubs d'un campus universitaire.

## 1. Présentation du projet

CampusEvents offre un point d'entrée unique permettant :

- aux **étudiants** de découvrir les événements, s'inscrire (avec liste d'attente automatique), consulter leurs billets QR et laisser des avis ;
- aux **responsables de clubs** (`club_manager`) de gérer leurs clubs, réserver des salles, publier des événements, contrôler les billets et consulter les prévisions IA ;
- aux **administrateurs** (`admin`) de valider ou suspendre les clubs, gérer le référentiel des salles et piloter les modèles de Machine Learning.

## 2. Architecture technique

### Front-end
- **Angular 22** (standalone components, signals, Keycloak OIDC PKCE) servi par Nginx sur le port `4200`

### Back-end & Services
- **Java 17** / **Spring Boot 3.5.7** / **Spring Cloud 2025.0.0** (`venue-service`, `club-service`, `event-service`, `registration-service`, `feedback-service`)
- **Python 3.11 / FastAPI + scikit-learn** (`ml-service`)

### Infrastructure & Services transverses
- **Eureka Server** (`:8761`) : découverte dynamique de services
- **API Gateway** (`:8088`, Spring Cloud Gateway WebFlux + Resilience4j Circuit Breaker + Swagger unifié)
- **Spring Cloud Config Server** (`:8888`, dépôt centralisé [`Backend/config-repo`](Backend/config-repo) + rafraîchissement à chaud via `/actuator/refresh` et `/actuator/busrefresh`)
- **Keycloak 26** (`:8080`, realm exporté `CampusEvents`, rôles `admin`, `club_manager`, `user`, validation JWT + contrôles `@PreAuthorize`)
- **RabbitMQ** (`:5672` / UI `:15672`) : messagerie asynchrone (`eventQueue`) et Spring Cloud Bus (`springCloudBus`)
- **Docker & Docker Compose** (stack locale [`docker-compose.yml`](docker-compose.yml) et stack cloud [`docker-compose.killercoda.yml`](docker-compose.killercoda.yml))

### Communication inter-services
- **Synchrone** : OpenFeign via Eureka (`lb://`) avec propagation du jeton JWT (`FeignAuthConfig`) et dégradation gracieuse
- **Asynchrone** : RabbitMQ (`eventQueue` entre `event-service` et `registration-service`, plus `springCloudBus` pour Config Server)

### Bases de données (Database-per-Service)
- **H2** (en mémoire) : `venue-service`, `club-service`, `event-service`
- **MySQL 8.0** (conteneurs + volumes Docker dédiés) : `registration-service` (`registration_db`), `feedback-service` (`feedback_db`)
- **Persistance locale JSON + joblib (.pkl)** avec volumes Docker : `ml-service` (`ml-data/`, `ml-models/`)

## 3. Microservices & Équipe

| Service | Port | Base / Stockage | Responsabilité | Membre |
|---|---|---|---|---|
| `venue-service` | `8081` | H2 | Bâtiments, salles et réservations | Adel |
| `club-service` | `8082` | H2 | Clubs, adhésions et demandes de validation | Alaa |
| `event-service` | `8083` | H2 | Événements, catégories et notifications RabbitMQ | Louay |
| `registration-service` | `8084` | MySQL | Inscriptions, liste d'attente et billets QR | Ilyes |
| `feedback-service` | `8085` | MySQL | Avis, notes et modération | Adam |
| `ml-service` | `8086` | `data/state.json` + `.pkl` | Entraînement scikit-learn et prédictions d'affluence | Adel |
| `eureka-server` | `8761` | — | Registre de découverte des microservices | Équipe |
| `config-server` | `8888` | `Backend/config-repo` | Configuration centralisée & bus AMQP | Équipe |
| `api-gateway` | `8088` | — | Routage `lb://`, JWT, Circuit Breaker, Swagger | Équipe |

## 4. Démarrage rapide avec Docker Compose

```bash
git clone https://github.com/hjsad00/CampusEvents.git
cd CampusEvents
docker compose up -d
docker compose ps
```

Accès principaux :
- **Frontend Angular** : http://localhost:4200
- **Swagger UI unifié (API Gateway)** : http://localhost:8088/swagger-ui.html
- **Eureka Dashboard** : http://localhost:8761
- **Config Server** : http://localhost:8888/actuator/health
- **Keycloak Console** : http://localhost:8080 (`admin` / `admin`)
- **RabbitMQ Management** : http://localhost:15672 (`guest` / `guest`)
