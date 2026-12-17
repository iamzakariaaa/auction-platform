import { useState } from "react";

import {
  Link,
  NavLink,
} from "react-router-dom";

import {
  Gavel,
  Trophy,
  ArrowUpRight,
  CircleAlert,
  RefreshCw,
  LoaderCircle,
} from "lucide-react";

import {
  getApiErrorMessage,
} from "../../api/getApiErrorMessage";

import Pagination from
  "../../components/Pagination";

import WonAuctionCard from
  "../../components/WonAuctionCard";

import useWonAuctionsQuery from
  "../../hooks/queries/useWonAuctionsQuery";

import "./MyBidsPage.css";
import "./WonAuctionsPage.css";

const PAGE_SIZE = 12;

function WonAuctionsPage() {
  const [page, setPage] = useState(0);

  const wonAuctionsQuery =
    useWonAuctionsQuery(
      page,
      PAGE_SIZE,
    );

  const auctions =
    wonAuctionsQuery.data?.content ?? [];

  const totalPages =
    wonAuctionsQuery.data?.totalPages ?? 0;

  const totalElements =
    wonAuctionsQuery.data?.totalElements ?? 0;

  const hasBlockingError =
    wonAuctionsQuery.isError &&
    auctions.length === 0;

  return (
    <section className="account-page won-auctions-page">
      {/* Page Header */}

      <header className="account-page-header">
        <div>
          <p className="account-eyebrow">
            My account
          </p>

          <h1>Won auctions.</h1>

          <p className="account-description">
            A collection of your successful bids.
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

      {wonAuctionsQuery.isPending ? (
        <div
          className="account-loading"
          role="status"
        >
          <LoaderCircle
            className="account-spinner"
            size={30}
            aria-hidden="true"
          />

          <span>Loading your won auctions...</span>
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

          <h2>Unable to load your won auctions</h2>

          <p role="alert">
            {getApiErrorMessage(
              wonAuctionsQuery.error,
              "Something went wrong. Please try again.",
            )}
          </p>

          <button
            className="account-primary-link"
            type="button"
            disabled={wonAuctionsQuery.isFetching}
            onClick={() => {
              void wonAuctionsQuery.refetch();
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

          {wonAuctionsQuery.isError && (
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
                  wonAuctionsQuery.error,
                  "Unable to refresh your won auctions.",
                )}
              </span>
            </div>
          )}

          {/* Won Auctions Overview */}

          <div className="won-overview">
            <div className="won-overview-icon">
              <Trophy
                size={32}
                strokeWidth={1.6}
                aria-hidden="true"
              />
            </div>

            <div className="won-overview-content">
              <span>Auctions won</span>

              <strong>{totalElements}</strong>

              <p>
                Successfully won auctions
              </p>
            </div>

            <Trophy
              className="won-overview-decoration"
              size={160}
              strokeWidth={0.8}
              aria-hidden="true"
            />
          </div>

          {/* Won Auctions Collection */}

          <section
            className="account-results"
            aria-labelledby="won-auctions-heading"
            aria-busy={wonAuctionsQuery.isFetching}
          >
            <header className="account-results-header">
              <div>
                <h2 id="won-auctions-heading">
                  Your winning auctions
                </h2>

                <p>
                  Revisit your successful auctions
                  and winning bid amounts.
                </p>
              </div>

              <span className="account-result-count">
                {totalElements}{" "}

                {totalElements === 1
                  ? "auction"
                  : "auctions"}
              </span>
            </header>

            {auctions.length === 0 ? (
              <div className="account-state">
                <div className="account-state-icon won-empty-icon">
                  <Trophy
                    size={32}
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                </div>

                <h2>
                  {totalElements === 0
                    ? "No won auctions yet"
                    : "No auctions on this page"}
                </h2>

                <p>
                  {totalElements === 0
                    ? "Auctions you win will appear here once they end. Explore the marketplace to get started."
                    : "Return to the first page to see your won auctions."}
                </p>

                {totalElements === 0 ? (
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
                ) : (
                  <button
                    className="account-primary-link"
                    type="button"
                    onClick={() => setPage(0)}
                  >
                    Return to first page
                  </button>
                )}
              </div>
            ) : (
              <>
                <div
                  className={`account-grid won-auctions-grid ${
                    wonAuctionsQuery.isPlaceholderData
                      ? "account-grid-updating"
                      : ""
                  }`}
                >
                  {auctions.map((auction) => (
                    <WonAuctionCard
                      key={auction.auctionId}
                      auction={auction}
                    />
                  ))}
                </div>

                <Pagination
                  page={page}
                  totalPages={totalPages}
                  loading={wonAuctionsQuery.isFetching}
                  onPageChange={setPage}
                />
              </>
            )}
          </section>
        </>
      )}
    </section>
  );
}

export default WonAuctionsPage;
