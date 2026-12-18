# Technical reference diagrams

[← Main documentation](../README.md)

These editable Mermaid diagrams are retained from the original repository documentation for developers who want more detail. The main README contains the compact, illustrated explanations.

## System Architecture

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

## Domain Class Diagram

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

## Service and Event Class Diagram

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

## Bidding Workflow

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

## Concurrent Bidding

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

## Auction Lifecycle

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

## Database Design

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

## Event-driven synchronization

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

## Adaptive polling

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
