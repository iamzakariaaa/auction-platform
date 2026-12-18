<div align="center">

# Real-Time Auction Platform

**A full-stack, event-driven auction application**

Java · Spring Boot · React · TypeScript · PostgreSQL · WebSocket/STOMP

[Features](#features) · [Architecture](#system-architecture) · [Domain model](#domain-class-diagram) · [Getting started](#getting-started) · [API](#rest-api) · [Testing](#testing-and-verification)

</div>

---

## Overview

Real-Time Auction Platform is a full-stack portfolio project for scheduling and running online auctions. Customers can discover listings, place competing bids, see current prices and countdowns, track their bidding history, and view won auctions. Administrators manage listings, schedules, photographs, and bid activity.

The project emphasizes **transactional correctness, role-based authorization, event-driven synchronization, and maintainable application architecture**. Spring Boot owns the business rules and persistent state; the React application combines live events with cached REST data and fallback polling.

> [!NOTE]
> This repository demonstrates a working auction workflow for local development. It is not a payment-processing or fulfillment platform, and comprehensive automated testing and production deployment are planned improvements.

## Features

| Marketplace and customer experience | Administration |
| --- | --- |
| Browse, search, filter, sort and paginate auctions | Dashboard statistics and recent auctions |
| Auction galleries, prices and live countdowns | Create, edit, cancel and delete eligible auctions |
| Register and sign in with role-aware routing | Configure start and end times |
| Submit bids with server-side business rules | Upload, delete, and select primary listing images |
| Receive live bid, price and auction status updates | Inspect auction bids |
| Review personal bidding history and won auctions | Live dashboard and list synchronization |

### Engineering highlights

- **Concurrent bidding:** pessimistic database row locking protects competing bids for the same auction.
- **Event-driven updates:** committed bid and lifecycle changes are broadcast through STOMP over WebSocket.
- **Shared connection:** one application-level client per browser tab, with reconnect and subscription restoration.
- **Adaptive polling:** foreground REST polling is longer while connected and shorter when disconnected.
- **Database-first rules:** PostgreSQL constraints and Flyway migrations complement service-level validation.
- **Optimized frontend:** React route-level lazy loading, reusable UI components, shared pagination and responsive layouts.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Backend | Java 25, Spring Boot 4.1, Spring MVC, Spring Data JPA, Hibernate |
| Security | Spring Security, JWT (JJWT), BCrypt |
| Database | PostgreSQL, Flyway |
| Frontend | React 19, TypeScript, Vite, React Router |
| Server state | TanStack Query, Axios |
| Forms and validation | React Hook Form, Zod, Jakarta Bean Validation |
| Real-time | Spring WebSocket, STOMP, @stomp/stompjs |
| Build and monitoring | Maven Wrapper, npm, ESLint, Spring Boot Actuator |

## System Architecture

The application follows a modular-monolith architecture. Domain packages separate auction, bidding, authentication and user concerns. REST is the command and query interface; WebSocket notifications prompt clients to refresh authoritative data.

```mermaid
flowchart LR
    Customer["Customer / visitor"] --> UI["React application"]
    Admin["Administrator"] --> UI

    subgraph Frontend["Frontend"]
        UI --> Auth["Auth context"]
        UI --> Cache["TanStack Query"]
        UI --> RT["RealtimeProvider"]
        Cache --> HTTP["Axios REST client"]
    end

    subgraph Backend["Spring Boot modular monolith"]
        Security["Spring Security and JWT"] --> API["REST controllers"]
        API --> Services["Domain services"]
        Services --> Repos["JPA repositories"]
        Services --> Storage["Auction image storage"]
        Services --> Events["Application events"]
        Scheduler["Lifecycle scheduler"] --> Repos
        Scheduler --> Events
        Events -->|"After commit"| Publishers["Realtime publishers"]
        Publishers --> Broker["STOMP broker"]
    end

    HTTP -->|"HTTP REST"| Security
    RT <-->|"WebSocket /ws"| Broker
    RT -->|"Invalidate queries"| Cache
    Repos --> DB[("PostgreSQL")]
    Flyway["Flyway migrations"] --> DB
    Storage --> Files[("Local image files")]
```

### Backend application layers

| Layer | Responsibility |
| --- | --- |
| Controllers | Request mapping, validation and response handling |
| Services | Transactions, auction rules, bidding and lifecycle processing |
| Repositories | Database queries, pagination and row locks |
| Entities and DTOs | Persistent domain state and API message contracts |
| Events and publishers | Notifications after successful transactions |
| Security | JWT authentication and role-based REST authorization |
| Storage | Abstracted storage and retrieval of listing images |

## Domain Class Diagram

The following UML diagram represents the principal domain entities, their relationships and selected fields. Constructors, generated accessors and less important implementation details are omitted for readability.

```mermaid
classDiagram
    direction LR

    class User {
        -UUID id
        -String firstName
        -String lastName
        -String email
        -String passwordHash
        -Role role
        -boolean enabled
        -Instant createdAt
    }

    class Role {
        <<enumeration>>
        ADMIN
        CUSTOMER
    }

    class Auction {
        -UUID id
        -String title
        -String description
        -BigDecimal startingPrice
        -BigDecimal currentPrice
        -BigDecimal minimumBidIncrement
        -AuctionStatus status
        -Instant startTime
        -Instant endTime
        -Long version
    }

    class AuctionStatus {
        <<enumeration>>
        DRAFT
        SCHEDULED
        ACTIVE
        ENDED
        CANCELLED
    }

    class Bid {
        -UUID id
        -BigDecimal amount
        -Instant createdAt
    }

    class AuctionImage {
        -UUID id
        -String storageKey
        -String originalFilename
        -String contentType
        -long fileSize
        -int displayOrder
        -boolean primaryImage
    }

    User --> Role : role
    Auction --> AuctionStatus : status
    Bid "0..*" --> "1" User : bidder
    Bid "0..*" --> "1" Auction : auction
    AuctionImage "0..*" --> "1" Auction : auction
    Auction --> "0..1" Bid : winningBid
    Auction --> "0..1" User : winner
```

### Service and Event Class Diagram

This diagram highlights the central services, repositories and publishers rather than every method and dependency in the repository.

```mermaid
classDiagram
    direction TB

    class AuctionCommandService {
        +create()
        +update()
        +cancel()
        +delete()
    }
    class AuctionQueryService {
        +searchAuctions()
        +getAuctionDetails()
        +getWonAuctions()
    }
    class BidService {
        +placeBid()
        +getAuctionBids()
        +getUserBids()
    }
    class AuctionLifecycleService {
        +updateAuctionStatuses()
    }
    class AuthService {
        +register()
        +login()
        +getCurrentUser()
    }

    class AuctionRepository {
        <<interface>>
        +findByIdForUpdate()
        +findExpiredAuctionsForUpdate()
        +activateScheduledAuctions()
    }
    class BidRepository {
        <<interface>>
        +findTopByAuctionIdOrderByAmountDescCreatedAtAsc()
    }
    class UserRepository {
        <<interface>>
    }
    class AuctionImageRepository {
        <<interface>>
    }
    class AuctionImageStorage {
        <<interface>>
    }
    class BidPlacedEvent {
        <<record>>
        UUID bidId
    }
    class AuctionLifecycleChangedEvent {
        <<record>>
        int activatedCount
        int endedCount
        Instant occurredAt
    }
    class BidRealtimePublisher {
        +handleBidPlaced()
    }
    class AuctionLifecycleRealtimePublisher {
        +handleAuctionLifecycleChanged()
    }

    AuctionCommandService --> AuctionRepository
    AuctionCommandService --> AuctionImageRepository
    AuctionCommandService --> AuctionImageStorage
    AuctionQueryService --> AuctionRepository
    AuctionQueryService --> AuctionImageRepository
    AuctionQueryService --> BidRepository
    BidService --> AuctionRepository
    BidService --> BidRepository
    BidService --> UserRepository
    AuthService --> UserRepository
    AuctionLifecycleService --> AuctionRepository
    AuctionLifecycleService --> BidRepository
    BidService ..> BidPlacedEvent : publishes
    AuctionLifecycleService ..> AuctionLifecycleChangedEvent : publishes
    BidRealtimePublisher ..> BidPlacedEvent : handles after commit
    BidRealtimePublisher --> BidRepository
    AuctionLifecycleRealtimePublisher ..> AuctionLifecycleChangedEvent : handles after commit
```

## Frontend Architecture

The frontend separates authentication, routing, remote data and rendering. A root-level real-time provider manages the shared STOMP connection; individual pages register topic subscriptions instead of constructing independent clients.

```mermaid
flowchart TD
    Root["React root / StrictMode"] --> QP["QueryClientProvider"]
    QP --> RP["RealtimeProvider"]
    RP --> App["App / BrowserRouter"]
    App --> Auth["AuthProvider"]
    Auth --> Routes["Routes and access guards"]
    Routes --> Public["Marketplace and details"]
    Routes --> Customer["My bids and won auctions"]
    Routes --> Admin["Administration"]
    Public --> UI["Reusable components"]
    Customer --> UI
    Admin --> UI
    Public --> Hooks["Query and mutation hooks"]
    Customer --> Hooks
    Admin --> Hooks
    Hooks --> Cache["TanStack Query cache"]
    Cache --> REST["Axios / REST API"]
    Auth --> Token["JWT session storage"]
    RP <-->|"STOMP"| Broker["WebSocket broker"]
    RP -->|"Invalidate affected caches"| Cache
    Public -->|"Register auction bid topic"| RP
    RP -->|"Connection state"| Hooks
```

Frontend organization includes route-level code splitting, React Hook Form and Zod validation, reusable components, and formatting utilities for prices and dates in the platform's Morocco time zone.


## Bidding Workflow

A bid is a REST operation, not a WebSocket command. The backend checks the auction status and server time, locks the auction row, enforces the minimum bid and rejects a consecutive bid from the current leading bidder.

```mermaid
flowchart TD
    A["Customer submits amount"] --> B{"Authenticated customer?"}
    B -- No --> R["Reject request"]
    B -- Yes --> C["Validate input and acquire auction row lock"]
    C --> D{"ACTIVE and within time window?"}
    D -- No --> R
    D -- Yes --> E{"Already leading?"}
    E -- Yes --> R
    E -- No --> F{"Amount satisfies minimum?"}
    F -- No --> R
    F -- Yes --> G["Insert bid and update current price"]
    G --> H{"Transaction commits?"}
    H -- No --> I["Rollback; no committed event"]
    H -- Yes --> J["Return accepted bid"]
    H -- Yes --> K["Publish bid notifications after commit"]
    K --> L["Refresh affected client queries"]
```


### Concurrent Bidding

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

The lifecycle scheduler runs with a configurable fixed delay (five seconds by default). It closes expired scheduled or active auctions and activates eligible scheduled auctions. When an auction ends, the highest bid is selected, with earlier creation time used as a tie-breaker. Auctions without bids have no winner. When at least one status changes, the scheduler publishes one aggregate lifecycle event after the transaction commits; clients then refresh authoritative REST data.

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

## Real-Time Communication

| Setting | Current configuration |
| --- | --- |
| Connection | One shared STOMP client per mounted application instance |
| Endpoint | `/ws` |
| Reconnect delay | 5 seconds |
| Connection timeout | 10 seconds |
| Bid events | `/topic/auctions/{auctionId}/bids` |
| Marketplace bid signal | `/topic/auctions/bids` |
| Lifecycle signal | `/topic/auctions/lifecycle` |
| Publication | Transactional listeners in the after-commit phase |
| Inbound permissions | Allowlisted topic subscriptions; client SEND commands rejected |

### Event-driven synchronization

```mermaid
sequenceDiagram
    participant API as REST API
    participant DB as PostgreSQL
    participant PUB as Realtime publishers
    participant WS as STOMP broker
    participant RT as RealtimeProvider
    participant Q as TanStack Query

    API->>DB: Persist bid and current price
    DB-->>API: Commit
    API-)PUB: Committed bid event
    PUB->>WS: Individual bid notification
    PUB->>WS: Global marketplace notification
    WS-->>RT: Deliver subscribed events
    RT->>Q: Invalidate relevant queries
    Q->>API: Refetch authoritative data
    API-->>Q: Current auction data
    Note over RT,Q: Lifecycle notifications and reconnections also trigger synchronization
```

Individual bid messages carry the bid ID, auction ID, amount, masked bidder name, bid count and placement time. The global marketplace message carries only the auction ID. Lifecycle messages contain counts of activated and ended auctions and the occurrence timestamp.

WebSocket events are best-effort notifications, not a durable event queue. REST and PostgreSQL remain authoritative. Reconnection restores registered subscriptions and invalidates cached data to recover potentially missed updates.

### Adaptive polling

| Foreground query | STOMP connected | Disconnected |
| --- | ---: | ---: |
| Marketplace list | 30 seconds | 10 seconds |
| Active or scheduled details | 30 seconds | 5 seconds |
| Ended, cancelled or draft details | Off | Off |

Polling continues as a consistency fallback even during a healthy connection. Event-driven refetches are additional to these periodic requests. Actual freshness depends on event delivery, scheduler execution, browser behavior and API availability.

```mermaid
flowchart TD
    A["Application starts"] --> B["Establish shared STOMP client"]
    B --> C{"Connected?"}
    C -- Yes --> D["Subscribe and restore topics"]
    D --> E["Refresh cached state"]
    E --> F["Use 30-second safety polling"]
    C -- No --> G["Use faster fallback polling"]
    G --> H["Retry connection"]
    H --> C
    F --> I{"Notification received?"}
    I -- Yes --> J["Invalidate relevant queries"]
    J --> F
    I -- No --> F
    F -. Connection closes .-> G
```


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

## Security and Design Decisions

| Design choice | Rationale |
| --- | --- |
| JWT and BCrypt | Stateless authenticated REST requests and password hashing |
| Role restrictions | Customer and administrator actions enforced by the backend |
| WebSocket inbound interceptor | Only allowed topic subscriptions; no client publishing |
| Pessimistic row locking | Serialize competing writes to the same auction |
| Transactional event listeners | Broadcast changes after successful commits |
| BigDecimal and NUMERIC | Preserve decimal monetary values |
| Injected Clock and Instant | Centralize server-side auction time comparisons |
| Flyway and JPA validation | Version database changes and validate mappings |
| Image storage abstraction | Separate image storage from auction rules |

> [!IMPORTANT]
> Local development uses HTTP, local image storage, browser localStorage for JWT access tokens, and a localhost-only allowed origin. Before a public deployment, review HTTPS/WSS, origin configuration, token storage, public bidder data, rate limiting, logging, secrets, credential history, image upload restrictions and backups. The project is not a claim of production security certification.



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

## Testing and Verification

### Backend

With the required environment variables configured, run the Maven Wrapper from the backend directory against a dedicated local or test database.

```bash
cd backend
bash ./mvnw test
```

On Windows PowerShell:

```powershell
cd backend
.\mvnw.cmd test
```

The repository contains a Spring Boot test scaffold and test class placeholders. Dedicated automated bid, lifecycle, concurrency and WebSocket authorization coverage is still planned; a successful build alone does not verify those behaviors.

### Frontend

```bash
cd frontend
npm ci
npm run lint
npm run build
```

The frontend currently provides lint and production build scripts. Dedicated frontend unit and browser end-to-end test suites are planned.

### Manual smoke test

Use isolated test accounts and a development database.

1. Register a customer and set up a separate local administrator.
2. Create an auction scheduled to start shortly and upload an image.
3. Observe the countdown and verify the transition to an active auction.
4. Open the marketplace and auction details in separate browser windows.
5. Place a valid bid and confirm both views update.
6. Try a bid below the minimum and verify that it is rejected.
7. Test a second bidder and confirm that the leading bidder cannot immediately outbid themselves.
8. Observe auction expiration, winner selection and the won-auctions page.
9. Disconnect and reconnect the WebSocket while the REST API remains available; verify fallback polling and synchronization.
10. Run lint and builds, and verify the public, customer and administrator routes.

## Roadmap

| Area | Planned improvement |
| --- | --- |
| Backend verification | BidService, lifecycle transitions, winner selection and PostgreSQL concurrency tests |
| Frontend verification | Component tests and end-to-end customer/admin journeys |
| Real-time verification | Subscription authorization, disconnect/reconnect and missed-event tests |
| CI | GitHub Actions for automated tests, lint and builds |
| Deployment | Containerization, environment-specific configuration and a hosted demo |
| Production readiness | Security review, operational monitoring and backup procedures |

## Author

**Zakaria** — [GitHub](https://github.com/iamzakariaaa)

Repository: [iamzakariaaa/auction-platform](https://github.com/iamzakariaaa/auction-platform)

Built to demonstrate full-stack development, transactional business logic and event-driven web applications.
