<div align="center">

# Real-Time Auction Platform

**An online marketplace where bids compete in real time.**

Java · Spring Boot · React · TypeScript · PostgreSQL · WebSocket / STOMP

[How it works](#how-it-works) · [Bidding engine](#bidding-engine) · [Live updates](#real-time-synchronization) · [Architecture](#system-architecture) · [Setup](#getting-started) · [API](#rest-api)

</div>

---

## Overview

Real-Time Auction Platform is a full-stack marketplace for running timed online auctions. Instead of purchasing an item at a fixed price, customers compete by offering progressively higher amounts until the auction ends. An administrator creates the listing and sets its rules; the application handles bidding, live price updates, closing and winner selection.

The project demonstrates more than a marketplace interface: it implements **transactional bidding, automatic auction scheduling, role-based access and event-driven synchronization**. These mechanisms address a real engineering challenge: many people may interact with the same auction at the same instant, but the platform must maintain one consistent price and winner.

> [!NOTE]
> This is a portfolio and local-development application. Payment processing, delivery, automatic proxy bidding and production infrastructure are outside its current scope.

## How it works

![Four-step marketplace journey: create auction, discover item, place bid, auction closes](docs/diagrams/01-marketplace-journey.png)

1. **Create:** An administrator adds the item, images, starting price, minimum bid increment and opening/closing times.
2. **Discover:** Visitors can browse, search and filter auctions, inspect their images, view prices and see countdowns.
3. **Compete:** Registered customers submit bids. Each accepted bid updates the current price, and other open browsers receive an update signal.
4. **Close:** The backend ends expired auctions and records the highest bidder as the winner if a valid bid exists.

### Features

| Visitors and customers | Administrators |
| :--- | :--- |
| Browse, search, filter and sort auctions | Create and manage auction listings |
| View image galleries and countdowns | Set starting price, increment and schedule |
| Register and sign in | Edit or delete eligible auctions; cancel open auctions |
| Bid on active auctions | Upload, remove and choose primary images |
| See bids and current price update live | Inspect bid activity |
| Track personal bids and won auctions | Dashboard statistics and recent auctions |

The marketplace is paginated (12 listings by default, newest first), and searches titles without case sensitivity. Status and price filters help narrow the results.

<!--
### Screenshots
Add actual screenshots under docs/screenshots/ when available.
| Marketplace | Auction details |
| :---: | :---: |
| ![Marketplace](docs/screenshots/marketplace.png) | ![Auction details](docs/screenshots/auction-details.png) |
| My bids | Admin dashboard |
| ![My bids](docs/screenshots/my-bids.png) | ![Admin dashboard](docs/screenshots/admin-dashboard.png) |
-->

## Auction lifecycle

An auction has a schedule and a state. This controls whether customers can bid and what administrators may change.

![Auction state transitions: scheduled, active, cancelled and ended](docs/diagrams/02-auction-lifecycle.png)

| State | Meaning |
| :--- | :--- |
| `SCHEDULED` | Waiting for its opening time; no bids yet. |
| `ACTIVE` | Accepts valid bids until the closing time. |
| `ENDED` | The auction is over; winner recorded if eligible bids exist. |
| `CANCELLED` | An administrator has stopped the auction before its end. |
| `DRAFT` | Defined in the domain model; normal creation currently derives the state from start/end times rather than creating drafts. |

On creation, the backend derives the state from the supplied times. End time must be later than start time. A scheduled auction whose end time has already passed can also be closed directly by the scheduler, without first becoming active.

### Automatic scheduling and winner selection

The backend runs a lifecycle task with a **5-second default fixed delay**. It uses server time to find expired scheduled or active auctions, locks them, determines the highest bid (with earliest creation time as the secondary ordering), and persists the winner and final price. An auction without bids ends without a winner. It then activates scheduled auctions that have reached their opening time and have not yet expired.

Changes from this scheduled task generate an aggregate lifecycle notification after the transaction commits. Scheduling is not an exact-to-the-millisecond timer; the bidding endpoint independently refuses late bids even before the scheduler marks the listing ended.

Admins can edit or delete drafts and scheduled auctions that have not started. Cancellation is permitted for scheduled or active auctions before their deadline.

## Bidding engine

### How the price is calculated

The minimum acceptable bid depends on whether the auction has received a bid:

| Situation | Minimum accepted amount |
| :--- | :--- |
| No bids yet | Starting price |
| At least one bid | Current price + minimum increment |

For example, an auction starting at **100 MAD** with an increment of **10 MAD** accepts a first bid of 100 MAD or more. After the current price reaches 110 MAD, the next bid must be at least 120 MAD. Customers can bid above the minimum; the increment is a threshold, not a fixed step size.

![Illustrative bidding example: 100 and 110 accepted, 115 rejected, 120 accepted](docs/diagrams/04-bid-example.png)

*Illustrative amounts and names; not actual user data.*

### What happens when a customer clicks Bid?

![Bidding validation flow: authentication, row lock, state/time, bidder, minimum price, commit or reject, then broadcast](docs/diagrams/03-bid-validation.png)

The browser sends the proposed amount through an authenticated HTTP request. The backend:

1. Requires a customer account and validates the submitted amount.
2. Acquires a pessimistic write lock on the auction row.
3. Checks the auction state and its start/end times using the server clock.
4. Rejects the request if the customer already holds the leading bid.
5. Calculates the minimum using the latest stored price and compares monetary amounts using Java's `BigDecimal`.
6. Stores the bid and updates the current price in the same database transaction.
7. Publishes the bid event only after successful commit.

A failed validation does not increment the price or create a bid. The frontend displays the server's response; its displayed minimum is guidance rather than the authority.

### Concurrent bidding: why a database lock matters

Imagine the price is 100 MAD, with a minimum increment of 10 MAD. Two customers see the same price and submit 110 MAD almost simultaneously. Without coordination, both requests might validate against an outdated price.

![Concurrent bidding timeline: A locks auction, B waits, A commits price 110, B then checks fresh price and is rejected](docs/diagrams/05-concurrent-bids.png)

In this example, A acquires the auction row lock first. B waits while A's transaction completes. Once A commits, B obtains the lock and recomputes the minimum from the updated price: 120 MAD. B's 110 MAD offer is rejected. If B submits 120 MAD or more and satisfies the other rules, it can be accepted.

This is implemented with a JPA pessimistic write lock (`PESSIMISTIC_WRITE`) backed by PostgreSQL. It serializes competing updates **for the same auction**, not all auctions across the platform. The auction entity also contains an optimistic version field (`@Version`).

The same lifecycle rules protect against bids arriving after the closing time: the server reads the clock after obtaining the lock.

### Countdown and time handling

![Browser clock versus server authority: countdown is visual, server checks time after locking](docs/diagrams/11-time-and-countdown.png)

The frontend calculates remaining time from auction timestamps and updates its displayed clock each second. Dates are formatted in the Africa/Casablanca time zone and amounts in MAD. Admin datetime-local input is interpreted in the browser's local time zone and converted to an ISO timestamp. The backend uses `Instant` and an injected `Clock` for scheduling and validation.

The browser clock is not authoritative: clock skew, a slow network or a scheduler delay never gives a customer permission to bid outside the server's allowed window.

## Real-time synchronization

The application combines two communication methods:

- **REST / HTTP:** reads current data and performs authorized actions such as bidding.
- **WebSocket / STOMP:** sends update notifications to connected browsers without waiting for a manual refresh.

![Real-time architecture: REST submission, database commit, STOMP event and query invalidation](docs/diagrams/06-realtime-updates.png)

The bid service records a bid and price change inside a transaction. After commit, a transactional event listener queries the persisted bid and count, then broadcasts update messages. The frontend uses TanStack Query to invalidate affected cached queries and refetch authoritative data. Thus, WebSockets accelerate synchronization while REST and PostgreSQL remain the source of truth.

### Subscription channels

| STOMP topic | Purpose |
| :--- | :--- |
| `/topic/auctions/bids` | Global bid change signal carrying auction ID |
| `/topic/auctions/{id}/bids` | Auction-specific bid event with amount, masked bidder name, count and timestamp |
| `/topic/auctions/lifecycle` | Aggregate scheduled activation/closure notification |

The WebSocket endpoint is `/ws`. The browser subscribes through a shared STOMP client within the mounted application. The server allowlists supported topic subscriptions and rejects client-side STOMP SEND messages; customers submit bids through REST instead.

### What if the connection drops?

A disconnected WebSocket does not prevent the marketplace from using REST. The frontend adjusts its polling frequency while disconnected and automatically tries to reconnect (5-second retry delay). Subscriptions are restored and relevant queries invalidated again after reconnecting.

![Adaptive polling intervals: marketplace 30 seconds connected or 10 disconnected; active/scheduled detail 30 or 5](docs/diagrams/07-adaptive-polling.png)

Auction-detail polling stops for other states; polling is not performed in the background. Window focus and reconnect also help refresh state. The in-memory STOMP broker is not a persistent event queue; polling and query refetches help recover missed notifications, rather than guaranteeing delivery of every event.

## System architecture

![Layered application: React browser, REST controllers, domain services, STOMP broker, PostgreSQL and image storage](docs/diagrams/08-system-architecture.png)

The project is divided into a React client and Spring Boot backend. The backend owns business rules, security checks and database operations; the frontend handles presentation, input, cached server state and live subscriptions.

| Layer | Responsibilities |
| :--- | :--- |
| React pages and components | Marketplace, detail, account and admin interfaces |
| Query hooks and API clients | REST requests, caching, invalidation and mutations |
| STOMP client | Shared connection and subscription management |
| REST controllers | HTTP contracts and request validation |
| Domain services | Auction commands, bidding, lifecycle, images and authentication |
| Repositories | JPA persistence and locking queries |
| Event listeners | After-commit bid/lifecycle notifications |
| PostgreSQL / disk | Relational records and image files |

For developers, [editable UML and Mermaid reference diagrams](docs/diagrams.md) retain the domain class, service/event, frontend, sequence and database details behind these simplified visuals.

### Technology stack

| Layer | Technologies |
| :--- | :--- |
| Backend | Java 25, Spring Boot 4.1.3, Spring MVC, Spring Data JPA, Hibernate |
| Frontend | React 19, TypeScript, Vite, React Router |
| Server state | TanStack Query, Axios |
| Database | PostgreSQL, Flyway |
| Authentication | Spring Security, JWT (JJWT), BCrypt |
| Forms and validation | React Hook Form, Zod, Jakarta Bean Validation |
| Real-time | Spring WebSocket, STOMP, @stomp/stompjs |
| Build and monitoring | Maven Wrapper, npm, ESLint, Spring Boot Actuator |

## Database design

![Simplified relational model: users, auctions, bids and auction images, including optional winner references](docs/diagrams/09-data-model.png)

| Entity | What it stores |
| :--- | :--- |
| Users | Account, unique email, hashed password, role and enabled flag |
| Auctions | Title, description, price, increment, state, schedule, optional winner and winning bid |
| Bids | Auction, bidder, decimal bid amount and creation time |
| Auction images | Auction association, storage key, order and primary image flag |

Each auction can have many bids and images. Each bid belongs to one user and auction. The auction may reference its winning user and bid once ended.

Flyway applies versioned SQL migrations, and JPA validates the schema. Database checks enforce positive prices/increments and valid schedule ordering; foreign keys maintain relationships. An image storage key is unique, with a partial unique index enforcing at most one primary image per auction. Monetary data uses decimal PostgreSQL columns rather than binary floating-point values on the server.

### Image storage and gallery management

![Image upload pipeline: upload, validation, disk and metadata, gallery](docs/diagrams/10-image-pipeline.png)

An administrator can upload up to eight images per listing. The service checks JPEG, PNG or WebP content type and signatures and applies a 5 MiB size limit. File bytes go to local storage with generated keys; PostgreSQL holds metadata. The first uploaded image is made primary automatically, and administrators can change it. Deleting a primary image promotes the next remaining image in order.

The public image endpoint serves gallery files. The listing page retrieves primary image metadata in a batch to avoid per-card fetching. Local file storage and the database are not one atomic persistence system; production deployment should review file cleanup, concurrent uploads and durable storage.

## Authentication and access control

Registration creates a customer account. Passwords are hashed with BCrypt, and the server returns a signed JWT after successful login. The frontend stores its access token locally and attaches it as a Bearer token to protected requests. The backend checks the token and account status and applies role restrictions independently of frontend route guards.

| Action | Visitor | Customer | Admin |
| :--- | :---: | :---: | :---: |
| View and search auctions | Yes | Yes | Yes |
| View public auction bid history | Yes | Yes | Yes |
| Place a bid | — | Yes | — |
| View own bids and wins | — | Yes | — |
| Manage auctions and images | — | — | Yes |
| Access admin dashboard | — | — | Yes |

> [!IMPORTANT]
> The public REST bid-history response currently exposes bidder ID and full name; live bid events and the leading bidder display use masked names. Review this inconsistency before exposing real customer data. The access token uses browser localStorage, with no refresh-token flow. The JWT is configured for a one-hour lifetime on the server; the login response currently exposes the duration in milliseconds while the frontend storage helper interprets it as seconds. The server still enforces expiration, but client expiry bookkeeping should be aligned. Review HTTPS/WSS, CORS, token handling, rate limits, amount precision, upload controls, backups and operational monitoring before production use.

## Getting started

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

## Project structure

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
├── docs/
│   ├── diagrams/
│   └── diagrams.md
└── README.md
```

## Testing and verification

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

