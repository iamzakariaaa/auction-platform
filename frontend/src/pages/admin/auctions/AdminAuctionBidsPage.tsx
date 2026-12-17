import {
  Link,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  ArrowUpRight,
  Gavel,
  Wallet,
  Trophy,
  Activity,
  CalendarDays,
  Clock3,
  RefreshCw,
  CircleAlert,
  LoaderCircle,
  Info,
} from "lucide-react";

import {
  getApiErrorMessage,
} from "../../../api/getApiErrorMessage";

import BidHistoryTable from
  "../../../components/BidHistoryTable";

import AdminLayout from
  "../../../layouts/AdminLayout";

import useAuctionBidsQuery from
  "../../../hooks/queries/useAuctionBidsQuery";

import useAuctionDetailsQuery from
  "../../../hooks/queries/useAuctionDetailsQuery";

import type {
  AuctionStatus,
} from "../../../types/auction";

import {
  formatMoney,
  formatDateTime,
} from "../../../utils/formats";

import "./AdminAuctionBidsPage.css";

const BID_LIMIT = 100;

const STATUS_LABELS: Record<AuctionStatus, string> = {
  DRAFT: "Draft",
  SCHEDULED: "Scheduled",
  ACTIVE: "Active",
  ENDED: "Ended",
  CANCELLED: "Cancelled",
};

function AdminAuctionBidsPage() {
  const { auctionId } = useParams<{
    auctionId: string;
  }>();

  /* ========================================
     Queries
     ======================================== */

  const auctionQuery =
    useAuctionDetailsQuery(auctionId);

  const bidsQuery =
    useAuctionBidsQuery(
      auctionId,
      BID_LIMIT,
    );

  const auction = auctionQuery.data;

  const bids = bidsQuery.data ?? [];

  const highestBid =
    bids[0] ?? null;

  const loading =
    auctionQuery.isPending ||
    bidsQuery.isPending;

  const refreshing =
    auctionQuery.isFetching ||
    bidsQuery.isFetching;

  const queryError =
    auctionQuery.isError
      ? getApiErrorMessage(
          auctionQuery.error,
          "Unable to load the auction.",
        )
      : bidsQuery.isError
        ? getApiErrorMessage(
            bidsQuery.error,
            "Unable to load auction bids.",
          )
        : "";

  const hasBlockingError =
    (!auction && auctionQuery.isError) ||
    (
      bidsQuery.isError &&
      bidsQuery.data === undefined
    );

  /* ========================================
     Refresh Bid History
     ======================================== */

  function handleRefresh() {
    if (!auctionId || refreshing) {
      return;
    }

    void Promise.all([
      auctionQuery.refetch(),
      bidsQuery.refetch(),
    ]);
  }

  /* ========================================
     Missing Auction ID
     ======================================== */

  if (!auctionId) {
    return (
      <AdminLayout>
        <section className="admin-bids-page">
          <BidHistoryError
            title="Auction not found"
            message="The auction identifier is missing."
          />
        </section>
      </AdminLayout>
    );
  }

  /* ========================================
     Loading State
     ======================================== */

  if (loading) {
    return (
      <AdminLayout>
        <section className="admin-bids-page">
          <div
            className="admin-bids-loading"
            role="status"
          >
            <LoaderCircle
              className="admin-bids-spinner"
              size={34}
              strokeWidth={1.7}
              aria-hidden="true"
            />

            <p>Loading bid history...</p>
          </div>
        </section>
      </AdminLayout>
    );
  }

  /* ========================================
     Blocking Error
     ======================================== */

  if (hasBlockingError || !auction) {
    return (
      <AdminLayout>
        <section className="admin-bids-page">
          <BidHistoryError
            title="Unable to load bid history"
            message={
              queryError ||
              "The auction could not be loaded."
            }
            onRetry={handleRefresh}
            loading={refreshing}
          />
        </section>
      </AdminLayout>
    );
  }

  /* ========================================
     Auction Information
     ======================================== */

  const isEnded =
    auction.status === "ENDED";

  const highestBidderName =
    isEnded && auction.winnerName
      ? auction.winnerName
      : highestBid?.bidderName ??
        "No bids yet";

  const priceLabel =
    isEnded && auction.winningBidId
      ? "Final price"
      : "Current price";

  const bidderLabel =
    isEnded && auction.winningBidId
      ? "Winning bidder"
      : "Highest bidder";

  /* ========================================
     Page Layout
     ======================================== */

  return (
    <AdminLayout>
      <section className="admin-bids-page">

        {/* Back Navigation */}

        <Link
          className="admin-bids-back-link"
          to="/admin/auctions"
        >
          <ArrowLeft
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          Back to auctions
        </Link>

        {/* Page Header */}

        <header className="admin-bids-header">
          <div>
            <p className="admin-bids-eyebrow">
              Auction management / Bid history
            </p>

            <h1>{auction.title}</h1>

            <p className="admin-bids-description">
              Review and monitor bidding activity
              for this auction.
            </p>
          </div>

          <Link
            className="admin-view-auction-link"
            to={`/auctions/${auction.id}`}
          >
            View auction

            <ArrowUpRight
              size={18}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </Link>
        </header>

        {/* Refresh Warning */}

        {queryError && (
          <div
            className="admin-bids-warning"
            role="alert"
          >
            <CircleAlert
              size={19}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <p>
              {queryError} Showing the last
              available data.
            </p>
          </div>
        )}

        {/* =================================
            Auction Overview
            ================================= */}

        <section
          className="admin-bids-summary"
          aria-label="Auction overview"
          aria-busy={refreshing}
        >
          {/* Auction Status */}

          <article className="admin-bids-stat">
            <span className="admin-bids-stat-icon">
              <Activity
                size={23}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </span>

            <div className="admin-bids-stat-content">
              <span>Auction status</span>

              <strong
                className={`admin-bids-status admin-bids-status-${auction.status.toLowerCase()}`}
              >
                <span
                  className="admin-bids-status-dot"
                  aria-hidden="true"
                />

                {STATUS_LABELS[auction.status]}
              </strong>
            </div>
          </article>

          {/* Total Bids */}

          <article className="admin-bids-stat">
            <span className="admin-bids-stat-icon">
              <Gavel
                size={23}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </span>

            <div className="admin-bids-stat-content">
              <span>Total bids</span>

              <strong>
                {auction.bidCount.toLocaleString()}
              </strong>
            </div>
          </article>

          {/* Current Price */}

          <article className="admin-bids-stat">
            <span className="admin-bids-stat-icon admin-bids-stat-icon-success">
              <Wallet
                size={23}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </span>

            <div className="admin-bids-stat-content">
              <span>{priceLabel}</span>

              <strong>
                {formatMoney(
                  auction.currentPrice,
                )}
              </strong>
            </div>
          </article>

          {/* Highest Bidder */}

          <article className="admin-bids-stat">
            <span className="admin-bids-stat-icon admin-bids-stat-icon-trophy">
              <Trophy
                size={23}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </span>

            <div className="admin-bids-stat-content">
              <span>{bidderLabel}</span>

              <strong className="admin-bids-bidder-value">
                {highestBidderName}
              </strong>
            </div>
          </article>
        </section>

        {/* =================================
            Auction Schedule
            ================================= */}

        <section
          className="admin-bids-schedule"
          aria-label="Auction schedule"
        >
          <div className="admin-bids-schedule-item">
            <CalendarDays
              size={21}
              strokeWidth={1.7}
              aria-hidden="true"
            />

            <div>
              <span>Starts on</span>

              <time dateTime={auction.startTime}>
                {formatDateTime(
                  auction.startTime,
                )}
              </time>
            </div>
          </div>

          <div className="admin-bids-schedule-item">
            <Clock3
              size={21}
              strokeWidth={1.7}
              aria-hidden="true"
            />

            <div>
              <span>Ends on</span>

              <time dateTime={auction.endTime}>
                {formatDateTime(
                  auction.endTime,
                )}
              </time>
            </div>
          </div>

          <div className="admin-bids-schedule-item">
            <Wallet
              size={21}
              strokeWidth={1.7}
              aria-hidden="true"
            />

            <div>
              <span>Starting price</span>

              <strong>
                {formatMoney(
                  auction.startingPrice,
                )}
              </strong>
            </div>
          </div>
        </section>

        {/* =================================
            Bid History
            ================================= */}

        <section
          className="admin-bids-table-card"
          aria-labelledby="bid-history-heading"
          aria-busy={refreshing}
        >
          <header className="admin-bids-table-heading">
            <div>
              <h2 id="bid-history-heading">
                Bid history
              </h2>

              <p>
                Bids are ordered from
                highest to lowest.
              </p>
            </div>

            <button
              className="admin-bids-refresh-button"
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
            >
              <RefreshCw
                size={17}
                strokeWidth={1.8}
                className={
                  refreshing
                    ? "admin-bids-spinner"
                    : undefined
                }
                aria-hidden="true"
              />

              {refreshing
                ? "Refreshing..."
                : "Refresh"}
            </button>
          </header>

          <BidHistoryTable
            auction={auction}
            bids={bids}
          />

          {/* Table Footer */}

          <footer className="admin-bids-table-footer">
            <p aria-live="polite">
              Showing{" "}

              <strong>
                {bids.length}
              </strong>

              {" "}of{" "}

              <strong>
                {auction.bidCount}
              </strong>

              {" "}bids
            </p>

            <span>
              Maximum {BID_LIMIT} records
            </span>
          </footer>
        </section>

        {/* =================================
            Record Limit Information
            ================================= */}

        {auction.bidCount > bids.length &&
          bids.length >= BID_LIMIT && (
            <div className="admin-bids-note">
              <Info
                size={19}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              <div>
                <strong>
                  Bid history display limit
                </strong>

                <p>
                  This page displays up to
                  {` ${BID_LIMIT} `}highest bids.
                  The total bid count includes
                  all bids placed on the auction.
                </p>
              </div>
            </div>
          )}
      </section>
    </AdminLayout>
  );
}

/* ========================================
   Error State
   ======================================== */

interface BidHistoryErrorProps {
  title: string;
  message: string;
  onRetry?: () => void;
  loading?: boolean;
}

function BidHistoryError({
  title,
  message,
  onRetry,
  loading = false,
}: BidHistoryErrorProps) {
  return (
    <div className="admin-bids-error">
      <span className="admin-bids-error-icon">
        <CircleAlert
          size={34}
          strokeWidth={1.6}
          aria-hidden="true"
        />
      </span>

      <h1>{title}</h1>

      <p role="alert">{message}</p>

      <div className="admin-bids-error-actions">
        <Link
          className="admin-bids-secondary-button"
          to="/admin/auctions"
        >
          <ArrowLeft
            size={17}
            aria-hidden="true"
          />

          Back to auctions
        </Link>

        {onRetry && (
          <button
            className="admin-bids-primary-button"
            type="button"
            disabled={loading}
            onClick={onRetry}
          >
            <RefreshCw
              size={17}
              className={
                loading
                  ? "admin-bids-spinner"
                  : undefined
              }
              aria-hidden="true"
            />

            {loading
              ? "Loading..."
              : "Try again"}
          </button>
        )}
      </div>
    </div>
  );
}

export default AdminAuctionBidsPage;
