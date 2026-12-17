import {
  Link,
  NavLink,
} from "react-router-dom";

import {
  Gavel,
  History,
  Trophy,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  CircleAlert,
  RefreshCw,
  LoaderCircle,
} from "lucide-react";

import {
  getApiErrorMessage,
} from "../../api/getApiErrorMessage";

import BidCard from "../../components/BidCard";

import useMyBidsQuery from
  "../../hooks/queries/useMyBidsQuery";

import "./MyBidsPage.css";

function MyBidsPage() {
  const bidsQuery = useMyBidsQuery();

  const bids = bidsQuery.data ?? [];

  const leadingBids = bids.filter(
    (bid) =>
      bid.auctionStatus === "ACTIVE" &&
      bid.leading,
  ).length;

  const outbidBids = bids.filter(
    (bid) =>
      bid.auctionStatus === "ACTIVE" &&
      !bid.leading,
  ).length;

  const hasBlockingError =
    bidsQuery.isError &&
    bidsQuery.data === undefined;

  return (
    <section className="account-page my-bids-page">
      {/* Page Header */}

      <header className="account-page-header">
        <div>
          <p className="account-eyebrow">
            My account
          </p>

          <h1>My bids.</h1>

          <p className="account-description">
            Keep track of your recent bids
            and auction activity.
          </p>
        </div>

        <Link
          className="account-primary-link"
          to="/"
        >
          Browse auctions

          <ArrowUpRight
            size={17}
            aria-hidden="true"
          />
        </Link>
      </header>

      {/* Account Navigation */}

      <nav
        className="account-tabs"
        aria-label="Account navigation"
      >
        <NavLink
          to="/my-bids"
          className={({ isActive }) =>
            `account-tab ${
              isActive
                ? "account-tab-active"
                : ""
            }`
          }
        >
          <Gavel
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          My bids
        </NavLink>

        <NavLink
          to="/won-auctions"
          className={({ isActive }) =>
            `account-tab ${
              isActive
                ? "account-tab-active"
                : ""
            }`
          }
        >
          <Trophy
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          Won auctions
        </NavLink>
      </nav>

      {/* Loading State */}

      {bidsQuery.isPending ? (
        <div
          className="account-loading"
          role="status"
        >
          <LoaderCircle
            className="account-spinner"
            size={30}
            aria-hidden="true"
          />

          <span>Loading your bids...</span>
        </div>

      /* Error State */

      ) : hasBlockingError ? (
        <div className="account-state">
          <div className="account-state-icon account-state-icon-error">
            <CircleAlert
              size={30}
              strokeWidth={1.7}
              aria-hidden="true"
            />
          </div>

          <h2>Unable to load your bids</h2>

          <p role="alert">
            {getApiErrorMessage(
              bidsQuery.error,
              "Something went wrong. Please try again.",
            )}
          </p>

          <button
            className="account-primary-link"
            type="button"
            disabled={bidsQuery.isFetching}
            onClick={() => {
              void bidsQuery.refetch();
            }}
          >
            <RefreshCw
              size={16}
              aria-hidden="true"
            />

            Try again
          </button>
        </div>
      ) : (
        <>
          {/* Refresh Error */}

          {bidsQuery.isError && (
            <div
              className="account-warning"
              role="alert"
            >
              <CircleAlert
                size={18}
                aria-hidden="true"
              />

              <span>
                {getApiErrorMessage(
                  bidsQuery.error,
                  "Unable to refresh your bids.",
                )}
              </span>
            </div>
          )}

          {/* Activity Overview */}

          <div className="account-stats-grid">
            <div className="account-stat-card">
              <span className="account-stat-icon">
                <History
                  size={21}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </span>

              <span className="account-stat-label">
                Recent bids
              </span>

              <strong>{bids.length}</strong>

              <span className="account-stat-caption">
                Latest 20 bids at most
              </span>
            </div>

            <div className="account-stat-card">
              <span className="account-stat-icon account-stat-icon-success">
                <TrendingUp
                  size={21}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </span>

              <span className="account-stat-label">
                Leading
              </span>

              <strong>{leadingBids}</strong>

              <span className="account-stat-caption">
                Recent bids in active auctions
              </span>
            </div>

            <div className="account-stat-card">
              <span className="account-stat-icon account-stat-icon-warning">
                <TrendingDown
                  size={21}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </span>

              <span className="account-stat-label">
                Outbid
              </span>

              <strong>{outbidBids}</strong>

              <span className="account-stat-caption">
                Recent bids no longer leading
              </span>
            </div>
          </div>

          {/* Bid Activity */}

          <section
            className="account-results"
            aria-labelledby="bid-activity-heading"
            aria-busy={bidsQuery.isFetching}
          >
            <header className="account-results-header">
              <div>
                <h2 id="bid-activity-heading">
                  Recent bid activity
                </h2>

                <p>
                  Review your most recent bids.
                </p>
              </div>

              <span className="account-result-count">
                {bids.length}{" "}

                {bids.length === 1
                  ? "bid"
                  : "bids"}
              </span>
            </header>

            {bids.length === 0 ? (
              <div className="account-state">
                <div className="account-state-icon">
                  <Gavel
                    size={32}
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                </div>

                <h2>No bids yet</h2>

                <p>
                  Find something you like
                  and place your first bid.
                  Your activity will appear here.
                </p>

                <Link
                  className="account-primary-link"
                  to="/"
                >
                  Explore auctions

                  <ArrowUpRight
                    size={17}
                    aria-hidden="true"
                  />
                </Link>
              </div>
            ) : (
              <div className="account-grid bids-grid">
                {bids.map((bid) => (
                  <BidCard
                    key={bid.bidId}
                    bid={bid}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}

export default MyBidsPage;
