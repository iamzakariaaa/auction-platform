import { Link } from "react-router-dom";

import {
  ArrowUpRight,
  CalendarDays,
  Clock3,
  ImageOff,
} from "lucide-react";

import {
  resolveAuctionImageUrl,
} from "../api/auctionApi";

import type {
  AuctionStatus,
  AuctionSummary,
} from "../types/auction";

import {
  formatMoney,
  formatDateTime,
  formatRemainingTime,
} from "../utils/formats";

import useCurrentTime from
  "../hooks/useCurrentTime";

interface AuctionCardProps {
  auction: AuctionSummary;
}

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
   Auction Card
   ======================================== */

function AuctionCard({
  auction,
}: AuctionCardProps) {
  const detailsPath =
    `/auctions/${auction.id}`;

  const currentTime = useCurrentTime();

  /* ========================================
     Auction Status
     ======================================== */

  const isScheduled =
    auction.status === "SCHEDULED";

  const isActive =
    auction.status === "ACTIVE";

  const isEnded =
    auction.status === "ENDED";

  const showDate =
    isScheduled || isActive || isEnded;

  /* ========================================
     Live Countdown
     ======================================== */

  const auctionDate =
    isScheduled
      ? auction.startTime
      : auction.endTime;

  const targetTime =
    new Date(auctionDate).getTime();

  const remainingSeconds = Math.max(
    0,
    Math.ceil(
      (targetTime - currentTime) / 1000,
    ),
  );

  const hasReachedDeadline =
    remainingSeconds === 0;

  /* ========================================
     Status and Time Labels
     ======================================== */

  const statusLabel =
    isActive && hasReachedDeadline
      ? "Finalizing"
      : STATUS_LABELS[auction.status];

  const timeLabel =
    isScheduled
      ? "Starts in"
      : isEnded
        ? "Ended"
        : "Ends in";

  const timeValue =
    !Number.isFinite(targetTime)
      ? "Unavailable"
      : isEnded
        ? formatDateTime(auctionDate)
        : remainingSeconds > 0
          ? formatRemainingTime(
              remainingSeconds,
            )
          : isScheduled
            ? "Starting soon..."
            : "Finalizing auction...";

  /* ========================================
     Price Information
     ======================================== */

  const priceLabel =
    isScheduled || auction.status === "DRAFT"
      ? "Starting price"
      : isEnded
        ? "Final price"
        : "Current price";

  return (
    <article className="auction-card">
      {/* Product Image */}

      <Link
        to={detailsPath}
        className="auction-card-image-wrapper"
        aria-label={`View ${auction.title}`}
      >
        {auction.primaryImageUrl ? (
          <img
            className="auction-card-image"
            src={resolveAuctionImageUrl(
              auction.primaryImageUrl,
            )}
            alt={auction.title}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="auction-card-placeholder">
            <ImageOff
              size={32}
              strokeWidth={1.5}
              aria-hidden="true"
            />

            <span>No image available</span>
          </div>
        )}

        <span
          className={`auction-card-status auction-card-status-${auction.status.toLowerCase()}`}
        >
          <span
            className="auction-status-dot"
            aria-hidden="true"
          />

          {statusLabel}
        </span>
      </Link>

      {/* Product Information */}

      <div className="auction-card-content">
        <h2 className="auction-card-title">
          <Link to={detailsPath}>
            {auction.title}
          </Link>
        </h2>

        {/* Auction Price */}

        <div className="auction-card-price-section">
          <span className="auction-card-price-label">
            {priceLabel}
          </span>

          <strong className="auction-card-price">
            {formatMoney(auction.currentPrice)}
          </strong>
        </div>

        {/* Auction Countdown and Schedule */}

        {showDate && (
          <div className="auction-card-date">
            {isScheduled ? (
              <CalendarDays
                size={15}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            ) : (
              <Clock3
                size={15}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            )}

            <div className="auction-card-date-content">
              <span>{timeLabel}</span>

              <time
                dateTime={auctionDate}
                title={formatDateTime(auctionDate)}
              >
                {timeValue}
              </time>
            </div>
          </div>
        )}

        {/* Details Action */}

        <div className="auction-card-actions">
          <Link
            to={detailsPath}
            aria-label={`View auction: ${auction.title}`}
          >
            <span>View auction</span>

            <ArrowUpRight
              size={17}
              strokeWidth={2}
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default AuctionCard;