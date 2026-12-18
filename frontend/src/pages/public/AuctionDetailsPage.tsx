import {
  type SyntheticEvent,
  useCallback,
  useState,
} from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  Gavel,
  UserRound,
  Trophy,
  CircleAlert,
  RefreshCw,
  PackageOpen,
  Radio,
  Info,
} from "lucide-react";

import {
  getApiErrorMessage,
} from "../../api/getApiErrorMessage";

import AuctionGallery from
  "../../components/AuctionGallery";

import BidSection from
  "../../components/BidSection";

import useAuctionBidUpdates from
  "../../hooks/useAuctionBidUpdates";

import usePlaceBidMutation from
  "../../hooks/mutations/usePlaceBidMutation";

import useAuctionDetailsQuery from
  "../../hooks/queries/useAuctionDetailsQuery";

import useAuth from
  "../../hooks/useAuth";

import useCurrentTime from
  "../../hooks/useCurrentTime";

import type {
  BidPlacedMessage,
} from "../../types/bid";

import type {
  AuctionStatus,
} from "../../types/auction";

import {
  formatMoney,
  formatDateTime,
  formatRemainingTime,
} from "../../utils/formats";

import "./AuctionDetailsPage.css";

/* ========================================
   Status Labels
   ======================================== */

const STATUS_LABELS: Record<AuctionStatus, string> = {
  DRAFT: "Draft",
  SCHEDULED: "Upcoming",
  ACTIVE: "Live now",
  ENDED: "Ended",
  CANCELLED: "Cancelled",
};

/* ========================================
   Page
   ======================================== */

function AuctionDetailsPage() {
  const { auctionId } = useParams<{
    auctionId: string;
  }>();

  return (
    <AuctionDetailsContent
      key={auctionId ?? "missing-auction"}
      auctionId={auctionId}
    />
  );
}

interface AuctionDetailsContentProps {
  auctionId: string | undefined;
}

function AuctionDetailsContent({
  auctionId,
}: AuctionDetailsContentProps) {
  const [bidAmount, setBidAmount] =
    useState("");

  const [bidErrorMessage, setBidErrorMessage] =
    useState("");

  const [bidMessage, setBidMessage] =
    useState("");

  const [liveBidMessage, setLiveBidMessage] =
    useState("");

  const [selectedImageId, setSelectedImageId] =
    useState<string | null>(null);

  const { authenticated } = useAuth();

  const auctionQuery =
    useAuctionDetailsQuery(auctionId);

  const placeBidMutation =
    usePlaceBidMutation(auctionId);

  const auction = auctionQuery.data;

  const currentTime = useCurrentTime();

  /* ========================================
     Real-time Bid Updates
     ======================================== */

  const handleBidUpdate = useCallback(
    (bidUpdate: BidPlacedMessage) => {
      setLiveBidMessage(
        `New bid of ${formatMoney(
          bidUpdate.amount,
        )} by ${bidUpdate.bidderName}`,
      );
    },
    [],
  );

  useAuctionBidUpdates({
    auctionId,
    onBidPlaced: handleBidUpdate,
  });

  /* ========================================
     Bid Submission
     ======================================== */

  async function handleBidSubmit(
    event: SyntheticEvent<
      HTMLFormElement,
      SubmitEvent
    >
  ) {
    event.preventDefault();

    if (!auctionId || !auction) {
      return;
    }

    const now = Date.now();

    if (
      !authenticated ||
      auction.status !== "ACTIVE" ||
      !(
        now >= new Date(auction.startTime).getTime() &&
        now < new Date(auction.endTime).getTime()
      )
    ) {
      setBidMessage("");

      setBidErrorMessage(
        "This auction is no longer accepting bids.",
      );

      void auctionQuery.refetch();

      return;
    }

    const amount = Number(bidAmount);

    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setBidErrorMessage(
        "Enter a valid bid amount.",
      );

      return;
    }

    setBidErrorMessage("");
    setBidMessage("");

    try {
      const response =
        await placeBidMutation.mutateAsync(
          amount,
        );

      setBidAmount("");

      setBidMessage(
        `Your bid of ${formatMoney(
          response.amount,
        )} was accepted.`,
      );
    } catch (error) {
      setBidErrorMessage(
        getApiErrorMessage(
          error,
          "Unable to place the bid.",
        ),
      );
    }
  }

  /* ========================================
     Missing Auction ID
     ======================================== */

  if (!auctionId) {
    return (
      <AuctionDetailsState
        title="Auction not found"
        message="The auction ID is missing."
      />
    );
  }

  /* ========================================
     Loading State
     ======================================== */

  if (auctionQuery.isPending) {
    return <AuctionDetailsSkeleton />;
  }

  /* ========================================
     Error State
     ======================================== */

  if (
    auctionQuery.isError &&
    !auction
  ) {
    return (
      <AuctionDetailsState
        title="Unable to load auction"
        message={getApiErrorMessage(
          auctionQuery.error,
          "Something went wrong. Please try again.",
        )}
        onRetry={() => {
          void auctionQuery.refetch();
        }}
        loading={auctionQuery.isFetching}
      />
    );
  }

  if (!auction) {
    return (
      <AuctionDetailsState
        title="Auction not found"
        message="This auction may no longer be available."
      />
    );
  }

  /* ========================================
     Auction Information
     ======================================== */

  const minimumNextBid =
    auction.bidCount === 0
      ? auction.startingPrice
      : auction.currentPrice +
        auction.minimumBidIncrement;

  /* ========================================
     Live Countdown
     ======================================== */

  const startTime =
    new Date(auction.startTime).getTime();

  const endTime =
    new Date(auction.endTime).getTime();

  const timeUntilStartSeconds = Math.max(
    0,
    Math.ceil(
      (startTime - currentTime) / 1000,
    ),
  );

  const timeRemainingSeconds = Math.max(
    0,
    Math.ceil(
      (endTime - currentTime) / 1000,
    ),
  );

  /* ========================================
     Auction Status
     ======================================== */

  const isActive =
    auction.status === "ACTIVE";

  const isScheduled =
    auction.status === "SCHEDULED";

  const isEnded =
    auction.status === "ENDED";

  const canBid =
    authenticated &&
    isActive &&
    currentTime >= startTime &&
    currentTime < endTime;

  const priceLabel =
    isEnded && auction.bidCount > 0
      ? "Final price"
      : auction.bidCount === 0
        ? "Starting price"
        : "Current highest bid";

  /* ========================================
     Image Selection
     ======================================== */

  const resolvedImageId =
    auction.images.some(
      (image) => image.id === selectedImageId,
    )
      ? selectedImageId
      : auction.images.find(
          (image) => image.primaryImage,
        )?.id ??
        auction.images[0]?.id ??
        null;

  return (
    <article className="auction-details">
      {/* Back Navigation */}

      <Link
        className="auction-back-link"
        to="/"
      >
        <ArrowLeft
          size={18}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span>Back to auctions</span>
      </Link>

      {auctionQuery.isError && (
        <div
          className="auction-refresh-warning"
          role="alert"
        >
          <CircleAlert
            size={18}
            aria-hidden="true"
          />

          <span>
            Unable to refresh auction information.
            Displaying the last available data.
          </span>
        </div>
      )}

      <div className="auction-details-layout">
        {/* =================================
            Left Column — Product
            ================================= */}

        <div className="auction-product-column">
          <AuctionGallery
            title={auction.title}
            images={auction.images}
            selectedImageId={resolvedImageId}
            onSelectImage={setSelectedImageId}
          />

          {/* Product Description */}

          <section className="auction-description-panel">
            <div className="auction-panel-heading">
              <PackageOpen
                size={21}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              <h2>About this item</h2>
            </div>

            <p className="auction-description-text">
              {auction.description}
            </p>
          </section>

          {/* Auction Schedule */}

          <section className="auction-schedule-panel">
            <div className="auction-panel-heading">
              <CalendarDays
                size={20}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              <h2>Auction schedule</h2>
            </div>

            <dl className="auction-schedule-grid">
              <div>
                <dt>Starts on</dt>

                <dd>
                  <time dateTime={auction.startTime}>
                    {formatDateTime(
                      auction.startTime,
                    )}
                  </time>
                </dd>
              </div>

              <div>
                <dt>Ends on</dt>

                <dd>
                  <time dateTime={auction.endTime}>
                    {formatDateTime(
                      auction.endTime,
                    )}
                  </time>
                </dd>
              </div>
            </dl>

            <p className="auction-schedule-note">
              All times are displayed in Morocco time.
            </p>
          </section>
        </div>

        {/* =================================
            Right Column — Auction and Bidding
            ================================= */}

        <div className="auction-bidding-column">
          {/* Auction Heading */}

          <header className="auction-detail-header">
            <div className="auction-detail-meta">
              <span
                className={`auction-detail-status auction-detail-status-${auction.status.toLowerCase()}`}
              >
                <span
                  className="auction-detail-status-dot"
                  aria-hidden="true"
                />

                {STATUS_LABELS[auction.status]}
              </span>

              <span className="auction-detail-bid-count">
                <Gavel
                  size={15}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                {auction.bidCount}{" "}

                {auction.bidCount === 1
                  ? "bid placed"
                  : "bids placed"}
              </span>
            </div>

            <h1>{auction.title}</h1>
          </header>

          {/* =================================
              Main Bidding Panel
              ================================= */}

          <section className="auction-bidding-panel">
            <div className="auction-price-display">
              <span className="auction-current-price-label">
                {priceLabel}
              </span>

              <strong className="auction-current-price">
                {formatMoney(
                  auction.currentPrice,
                )}
              </strong>
            </div>

            {/* Live Auction Countdown */}

            {isActive && (
              <div className="auction-time-panel">
                <div className="auction-time-heading">
                  <Clock3
                    size={19}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  <span>Time remaining</span>
                </div>

                <strong className="auction-time-value">
                  {timeRemainingSeconds > 0
                    ? formatRemainingTime(
                        timeRemainingSeconds,
                      )
                    : "Finalizing auction..."}
                </strong>

                <span className="auction-time-caption">
                  Ends {formatDateTime(auction.endTime)}
                </span>
              </div>
            )}

            {/* Upcoming Auction Countdown */}

            {isScheduled && (
              <div className="auction-time-panel">
                <div className="auction-time-heading">
                  <CalendarDays
                    size={19}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  <span>Auction starts</span>
                </div>

                <strong className="auction-time-value">
                  {timeUntilStartSeconds > 0
                    ? formatRemainingTime(
                        timeUntilStartSeconds,
                      )
                    : "Waiting to start..."}
                </strong>

                <span className="auction-time-caption">
                  Starts {formatDateTime(auction.startTime)}
                </span>
              </div>
            )}

            {/* Winner Information */}

            {isEnded && (
              <div className="auction-winner-panel">
                <div className="auction-winner-icon">
                  <Trophy
                    size={23}
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                </div>

                <div>
                  <span>Auction winner</span>

                  <strong>
                    {auction.winnerName ??
                      "No winning bidder"}
                  </strong>
                </div>
              </div>
            )}

            {/* Cancelled / Draft State */}

            {(auction.status === "CANCELLED" ||
              auction.status === "DRAFT") && (
              <div className="auction-inactive-panel">
                <Info
                  size={20}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                <span>
                  {auction.status === "CANCELLED"
                    ? "This auction has been cancelled."
                    : "This auction has not started."}
                </span>
              </div>
            )}

            {/* Auction Statistics */}

            <dl className="auction-bidding-stats">
              <div>
                <dt>Starting price</dt>

                <dd>
                  {formatMoney(
                    auction.startingPrice,
                  )}
                </dd>
              </div>

              <div>
                <dt>Minimum increment</dt>

                <dd>
                  {formatMoney(
                    auction.minimumBidIncrement,
                  )}
                </dd>
              </div>

              <div>
                <dt>Number of bids</dt>

                <dd>{auction.bidCount}</dd>
              </div>

              <div>
                <dt>
                  <UserRound
                    size={15}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  Leading bidder
                </dt>

                <dd>
                  {auction.leadingBidderName ??
                    "No bids yet"}
                </dd>
              </div>
            </dl>

            {/* Real-time Activity */}

            {liveBidMessage && (
              <div
                className="auction-live-activity"
                role="status"
              >
                <Radio
                  size={18}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                <div>
                  <strong>Latest bid activity</strong>

                  <p>{liveBidMessage}</p>
                </div>
              </div>
            )}

            {/* Bidding Form */}

            <BidSection
              authenticated={authenticated}
              canBid={canBid}
              bidAmount={bidAmount}
              minimumNextBid={minimumNextBid}
              submittingBid={placeBidMutation.isPending}
              errorMessage={bidErrorMessage}
              successMessage={bidMessage}
              onBidAmountChange={setBidAmount}
              onSubmit={handleBidSubmit}
            />
          </section>

          {/* Informational Note */}

          <div className="auction-bidding-note">
            <Info
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <p>
              Bids are validated by the server
              using the latest auction price
              and availability.
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ========================================
   Error and Missing Auction State
   ======================================== */

interface AuctionDetailsStateProps {
  title: string;
  message: string;
  onRetry?: () => void;
  loading?: boolean;
}

function AuctionDetailsState({
  title,
  message,
  onRetry,
  loading = false,
}: AuctionDetailsStateProps) {
  return (
    <section className="auction-details-state">
      <div className="auction-details-state-icon">
        <CircleAlert
          size={34}
          strokeWidth={1.6}
          aria-hidden="true"
        />
      </div>

      <h1>{title}</h1>

      <p role="alert">{message}</p>

      <div className="auction-details-state-actions">
        <Link
          className="auction-state-secondary-button"
          to="/"
        >
          <ArrowLeft size={17} />

          Back to auctions
        </Link>

        {onRetry && (
          <button
            className="auction-state-primary-button"
            type="button"
            onClick={onRetry}
            disabled={loading}
          >
            <RefreshCw
              size={17}
              className={
                loading
                  ? "bid-spinner"
                  : undefined
              }
            />

            {loading
              ? "Loading..."
              : "Try again"}
          </button>
        )}
      </div>
    </section>
  );
}

/* ========================================
   Loading Skeleton
   ======================================== */

function AuctionDetailsSkeleton() {
  return (
    <section
      className="auction-details"
      aria-busy="true"
      aria-label="Loading auction details"
    >
      <div
        className="details-skeleton-back details-skeleton-shimmer"
        aria-hidden="true"
      />

      <div
        className="auction-details-layout"
        aria-hidden="true"
      >
        <div className="auction-product-column">
          <div className="details-skeleton-gallery details-skeleton-shimmer" />

          <div className="details-skeleton-thumbnails">
            {Array.from(
              { length: 4 },
              (_, index) => (
                <div
                  key={index}
                  className="details-skeleton-thumbnail details-skeleton-shimmer"
                />
              ),
            )}
          </div>

          <div className="details-skeleton-panel">
            <div className="details-skeleton-heading details-skeleton-shimmer" />

            <div className="details-skeleton-line details-skeleton-shimmer" />
            <div className="details-skeleton-line details-skeleton-shimmer" />
          </div>
        </div>

        <div className="auction-bidding-column">
          <div className="details-skeleton-label details-skeleton-shimmer" />

          <div className="details-skeleton-title details-skeleton-shimmer" />

          <div className="details-skeleton-panel">
            <div className="details-skeleton-label details-skeleton-shimmer" />

            <div className="details-skeleton-price details-skeleton-shimmer" />

            <div className="details-skeleton-timer details-skeleton-shimmer" />

            {Array.from(
              { length: 4 },
              (_, index) => (
                <div
                  key={index}
                  className="details-skeleton-line details-skeleton-shimmer"
                />
              ),
            )}

            <div className="details-skeleton-button details-skeleton-shimmer" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default AuctionDetailsPage;