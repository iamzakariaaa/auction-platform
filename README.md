# Real-Time Auction Platform

A full-stack auction application built with Java, Spring Boot, React and PostgreSQL. Customers can browse auctions, place bids and receive live bidding updates, while administrators manage auction listings, schedules and images.

The project focuses on transactional consistency, concurrent bidding, role-based access control and event-driven communication within a modular monolith.

## Features

| Customers | Administrators |
| --- | --- |
| Register and sign in | View dashboard statistics |
| Browse, search, filter and sort auctions | Create, edit, cancel and delete auctions, subject to lifecycle rules |
| Place bids and receive live updates | Upload, delete and select primary auction images |
| View bidding history | Monitor auction bids |
| View won auctions | Schedule auctions |

**Automated system behavior:** auction activation and expiration, winner selection, minimum-bid validation, prevention of consecutive bids by the leading bidder, transactional price updates and post-commit bid notifications.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Backend | Java 25, Spring Boot 4.1, Spring MVC, Spring Data JPA, Hibernate |
| Security | Spring Security, JWT (JJWT), BCrypt |
| Database | PostgreSQL, Flyway |
| Frontend | React, TypeScript, Vite, React Router |
| Data fetching | TanStack Query, Axios |
| Forms | React Hook Form, Zod |
| Real-time communication | Spring WebSocket, STOMP, @stomp/stompjs |
| Build and development | Maven Wrapper, npm, ESLint |
| Monitoring | Spring Boot Actuator |

## System Architecture

The backend is organized by domain, with controllers, services, repositories, DTOs and entities. REST handles commands and queries; WebSocket provides live bid notifications.

```mermaid
flowchart TD
    U[Customer] --> F[React and TypeScript]
    A[Administrator] --> F
    F -->|HTTP REST| SEC
    F <-->|STOMP| WS
    subgraph BE[Spring Boot modular monolith]
        SEC[Spring Security] --> C[REST Controllers]
        C --> S[Domain Services]
        S --> R[JPA Repositories]
        S --> IS[Image Storage Abstraction]
        S --> E[BidPlacedEvent]
        E -->|After commit| P[BidRealtimePublisher]
        P --> WS[WebSocket Broker]
        L[Auction Lifecycle Scheduler] --> R
        P --> R
    end
    R --> DB[(PostgreSQL)]
    M[Flyway Migrations] --> DB
    IS --> FS[(Local Image Files)]
```

## Frontend Architecture

The frontend separates UI rendering, authentication, server state and network communication. TanStack Query manages cached server data; React Context manages the authentication session.

```mermaid
flowchart TD
    APP[React Application] --> ROUTER[React Router]
    APP --> AUTH[AuthProvider]
    ROUTER --> PUB[Public Pages]
    ROUTER --> GUARD[Protected and Admin Routes]
    GUARD --> PRIV[Customer and Admin Pages]
    PUB --> UI[Reusable Components]
    PRIV --> UI
    PUB --> HOOKS[Query and Mutation Hooks]
    PRIV --> HOOKS
    PRIV --> FORMS[React Hook Form and Zod]
    HOOKS --> TQ[TanStack Query Cache]
    HOOKS --> API[Axios API Modules]
    AUTH --> API
    AUTH --> TOKEN[Token Storage]
    API -->|Bearer JWT| REST[Spring Boot REST API]
    REAL[WebSocket Update Hook] --> TQ
    WS[STOMP Broker] --> REAL
```

## Concurrent Bidding

The bidding service uses `@Transactional` and a pessimistic write lock on the auction row (`PESSIMISTIC_WRITE`). Each transaction obtains the lock before reading the current auction state and validating the bid. The bid insert and current-price update are performed within the same transaction.

The service checks the auction status, start and end times, the minimum required amount and whether the bidder is already leading. An initial bid may equal the starting price; subsequent bids must meet the current price plus the minimum increment.

```mermaid
sequenceDiagram
    actor A as Customer A
    actor B as Customer B
    participant T1 as BidService transaction A
    participant T2 as BidService transaction B
    participant DB as PostgreSQL
    participant WS as Bid event publisher
    A->>T1: Place bid 110
    T1->>DB: Acquire auction row lock
    B->>T2: Place bid 120
    T2->>DB: Request same row lock
    Note over T2,DB: Wait for transaction A
    T1->>DB: Validate, insert bid, update price
    T1->>DB: Commit and release lock
    T1->>WS: AFTER_COMMIT event
    T1-->>A: Bid accepted
    DB-->>T2: Grant lock with updated state
    T2->>DB: Read latest price and validate
    alt Bid satisfies all business rules
        T2->>DB: Insert bid and update price
        T2->>DB: Commit and release lock
        T2->>WS: AFTER_COMMIT event
        T2-->>B: Bid accepted
    else Invalid bid
        T2->>DB: Roll back and release lock
        T2-->>B: Bid rejected
    end
```

The example assumes an initial price of 100 and a minimum increment of 10. Event delivery order is not guaranteed by the diagram. Database locking protects the authoritative auction state; WebSocket events are notifications, not the mechanism for accepting bids.

Relevant classes: `BidService`, `AuctionRepository`, `BidPlacedEvent`, `BidRealtimePublisher`.

## Auction Lifecycle

The lifecycle scheduler runs with a configurable fixed delay (30 seconds by default). It closes expired scheduled or active auctions and activates eligible scheduled auctions. When an auction ends, the highest bid is selected, with earlier creation time used as a tie-breaker. Auctions without bids have no winner.

```mermaid
stateDiagram-v2
    [*] --> SCHEDULED: Future start time
    [*] --> ACTIVE: Current time within schedule
    [*] --> ENDED: End time already passed
    SCHEDULED --> ACTIVE: Scheduler activates
    SCHEDULED --> ENDED: Scheduler finds expired auction
    ACTIVE --> ENDED: Scheduler finds expired auction
    SCHEDULED --> CANCELLED: Admin cancels before end
    ACTIVE --> CANCELLED: Admin cancels before end
    ENDED --> [*]
    CANCELLED --> [*]
```

This diagram shows normal creation and scheduler transitions. `DRAFT` also exists in the domain model and edit rules, but the current create operation determines status from the schedule rather than exposing a separate draft creation workflow. Editing an eligible auction can also recalculate its status. Bid acceptance independently checks the actual time, so an expired auction cannot accept bids merely because its scheduled status update is pending.

## Database Design

The following ER diagram represents the four core domain tables defined in Flyway migrations. Infrastructure tables such as `application_info` and Flyway's schema history are omitted. Relationships represent database foreign keys; winner references are nullable until a winning bid is assigned.

```mermaid
erDiagram
    USERS ||--o{ BIDS : places
    AUCTIONS ||--o{ BIDS : receives
    AUCTIONS ||--o{ AUCTION_IMAGES : contains
    USERS o|--o{ AUCTIONS : wins
    BIDS o|--o{ AUCTIONS : winning_bid_reference

    USERS {
        uuid id PK
        varchar first_name
        varchar last_name
        varchar email UK
        varchar password_hash
        varchar role
        boolean enabled
        timestamptz created_at
        timestamptz updated_at
    }
    AUCTIONS {
        uuid id PK
        varchar title
        varchar description
        numeric starting_price
        numeric current_price
        numeric minimum_bid_increment
        varchar status
        timestamptz start_time
        timestamptz end_time
        uuid winning_bid_id FK
        uuid winner_id FK
        bigint version
        timestamptz created_at
        timestamptz updated_at
    }
    BIDS {
        uuid id PK
        uuid auction_id FK
        uuid bidder_id FK
        numeric amount
        timestamptz created_at
    }
    AUCTION_IMAGES {
        uuid id PK
        uuid auction_id FK
        varchar storage_key UK
        varchar original_filename
        varchar content_type
        bigint file_size
        int display_order
        boolean primary_image
        timestamptz created_at
    }
```

Database migrations define foreign keys, unique email and storage-key constraints, positive-price checks, schedule validation and indexes for auction status, expiry and bid retrieval. A partial unique index enforces at most one primary image per auction. Monetary values use Java `BigDecimal` and PostgreSQL `NUMERIC` columns.

## Getting Started

### Prerequisites

- JDK 25
- PostgreSQL running locally or on an accessible server
- Node.js 24 LTS and npm (recommended for this frontend toolchain)
- Git

Maven is available through the included Maven Wrapper.

### 1. Clone the repository

```bash
git clone https://github.com/iamzakariaaa/auction-platform.git
cd auction-platform
```

### 2. Configure PostgreSQL

Create a database named `auction_platform` using PostgreSQL tools such as pgAdmin or `psql`. Use a database account with permission to run the application's migrations.

```sql
CREATE DATABASE auction_platform;
```

### 3. Configure and run the backend

The backend requires the environment variables listed in `backend/.env.example`:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL JDBC connection URL |
| `DATABASE_USERNAME` | Database account |
| `DATABASE_PASSWORD` | Database password |
| `JWT_SECRET` | Private JWT signing secret |

Spring Boot reads these variables from the process environment. A plain `.env` file is not automatically imported by the current `application.yaml`. If using an IDE, configure its environment variables explicitly.

**Windows (PowerShell)**

```powershell
cd backend
$env:DATABASE_URL = 'jdbc:postgresql://localhost:5432/auction_platform'
$env:DATABASE_USERNAME = 'your_database_username'
$env:DATABASE_PASSWORD = 'your_database_password'
$bytes = New-Object byte[] 64
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
$rng.Dispose()
.\mvnw.cmd spring-boot:run
```

**Linux / macOS** (requires OpenSSL for this example)

```bash
cd backend
export DATABASE_URL='jdbc:postgresql://localhost:5432/auction_platform'
export DATABASE_USERNAME='your_database_username'
export DATABASE_PASSWORD='your_database_password'
export JWT_SECRET="$(openssl rand -hex 64)"
bash ./mvnw spring-boot:run
```

Use your own credentials and retain your generated secret securely if you want JWT sessions to survive restarts. Do not commit private configuration values. Flyway runs the database migrations at startup.

Backend: `http://localhost:8080`

Health endpoint: `http://localhost:8080/actuator/health`

### 4. Configure and run the frontend

Open a second terminal at the repository root:

```bash
cd frontend
npm ci
```

Create or verify `frontend/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:8080
VITE_WS_URL=ws://localhost:8080/ws
```

These are public frontend configuration values, not secret credentials.

```bash
npm run dev
```

Open `http://localhost:5173`. The current backend CORS and WebSocket settings allow this development origin.

### 5. Create a local administrator

Registration creates a `CUSTOMER` account by default. For a local development demo only, register your own account, then use an authorized PostgreSQL connection to promote it:

```sql
UPDATE users
SET role = 'ADMIN'
WHERE email = 'your-admin-email@example.com';
```

Replace the email with the registered account's normalized email address. Log out and sign in again. The admin dashboard is available at `/admin`. Register a separate customer account to test bidding.

## REST API

Protected requests use `Authorization: Bearer <access_token>`. The server enforces customer and administrator roles independently of frontend route guards.

### Authentication and public endpoints

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Authenticated |
| GET | `/api/auctions` | Public |
| GET | `/api/auctions/{auctionId}` | Public |
| GET | `/api/auctions/{auctionId}/bids` | Public |
| GET | `/api/auction-images/{imageId}` | Public |

Auction listing supports `search`, `status`, `minimumPrice`, `maximumPrice`, `page`, `size` and `sort` parameters.

### Customer endpoints

| Method | Endpoint |
| --- | --- |
| POST | `/api/auctions/{auctionId}/bids` |
| GET | `/api/users/me/bids` |
| GET | `/api/users/me/won-auctions` |

Example bid request body:

```json
{
  "amount": 120.00
}
```

### Administrator endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/admin/dashboard` | Dashboard statistics |
| POST | `/api/admin/auctions` | Create auction |
| PUT | `/api/admin/auctions/{auctionId}` | Update eligible auction |
| PATCH | `/api/admin/auctions/{auctionId}/cancel` | Cancel auction |
| DELETE | `/api/admin/auctions/{auctionId}` | Delete eligible auction |
| GET | `/api/admin/auctions/{auctionId}/images` | List images |
| POST | `/api/admin/auctions/{auctionId}/images` | Upload image |
| PATCH | `/api/admin/auctions/{auctionId}/images/{imageId}/primary` | Select primary image |
| DELETE | `/api/admin/auctions/{auctionId}/images/{imageId}` | Delete image |

Image uploads use `multipart/form-data` with the field name `file`. Images are stored locally by default under `uploads/auctions`, with metadata recorded in PostgreSQL.

## Real-Time Communication

| Configuration | Value |
| --- | --- |
| WebSocket endpoint | `/ws` |
| Protocol | STOMP over WebSocket |
| Subscription destination | `/topic/auctions/{auctionId}/bids` |
| Publication mechanism | Spring application event and `AFTER_COMMIT` listener |

The React WebSocket hook subscribes to auction-specific events and updates the TanStack Query cache. Bid events include the bid ID, auction ID, amount, masked bidder name, bid count and placement time. REST remains the source of authoritative auction state.

## Security and Design Decisions

- **Authentication and authorization:** JWT-based stateless REST authentication, BCrypt password hashing and role-specific endpoint restrictions.
- **Concurrency:** a pessimistic row lock serializes competing bids for the same auction; auction entities also have a version field.
- **Transactions:** bid insertion and price updates share a transaction, with real-time events handled after commit.
- **Time handling:** an injected Java `Clock` and `Instant` values centralize time-dependent logic.
- **Persistence:** Flyway migrations describe the relational schema, and repositories implement database-side sorting, filtering and pagination.
- **Frontend state:** TanStack Query handles remote data, while Context manages authentication state. Zod schemas validate form input.
- **Storage:** an image storage abstraction separates file operations from auction business logic.

This is a portfolio application configured for local development, not a claim of production security certification. Before public deployment, review WebSocket publish permissions, session storage, credential history, public bidder data and deployment-specific configuration.

## Project Structure

```text
auction-platform/
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/iamzakaria/auctionplatform/
│       │   │   ├── auction/
│       │   │   ├── auth/
│       │   │   ├── bid/
│       │   │   ├── common/
│       │   │   ├── security/
│       │   │   └── user/
│       │   └── resources/
│       │       ├── application.yaml
│       │       └── db/migration/
│       └── test/
├── frontend/
│   ├── package.json
│   └── src/
│       ├── api/
│       ├── auth/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       │   ├── mutations/
│       │   └── queries/
│       ├── layouts/
│       ├── pages/
│       ├── query/
│       ├── routes/
│       ├── schemas/
│       ├── types/
│       └── utils/
└── README.md
```

## Build and Verification

Backend (with the required environment variables and database configured):

```bash
bash ./mvnw test
```

On Windows, use `.\mvnw.cmd test` from `backend/` instead. The current repository contains a Spring Boot test scaffold; comprehensive bid and concurrency coverage is a future improvement.

Frontend (from `frontend/`):

```bash
npm run lint
npm run build
```

## Author

**Zakaria** — [GitHub](https://github.com/iamzakariaaa)
