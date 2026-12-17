import { Link } from "react-router-dom";

import {
  Gavel,
  ArrowUpRight,
  Clock3,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  CircleCheck,
  CircleMinus,
} from "lucide-react";

import type {
  UserBidResponse,
} from "../types/bid";

import {
  formatDateTime,
  formatMoney,
} from "../utils/formats";

interface BidCardProps {
  bid: UserBidResponse;
}

const STATUS_LABELS = {
  DRAFT: "Draft",
  SCHEDULED: "Upcoming",
  ACTIVE: "Live now",
  ENDED: "Ended",
  CANCELLED: "Cancelled",
};

function BidCard({
  bid,
}: BidCardProps) {
  const isActive =
    bid.auctionStatus === "ACTIVE";

  const isEnded =
    bid.auctionStatus === "ENDED";

  const statusLabel = isActive
    ? bid.leading
      ? "Leading"
      : "Outbid"
    : STATUS_LABELS[bid.auctionStatus];

  const statusClass = isActive
    ? bid.leading
      ? "bid-status-leading"
      : "bid-status-outbid"
    : "bid-status-neutral";

  const StatusIcon = isActive
    ? bid.leading
      ? TrendingUp
      : TrendingDown
    : isEnded
      ? CircleCheck
      : CircleMinus;

  return (
    <article className="account-item-card bid-card">
      <div className="account-card-top">
        <span className="account-item-icon">
          <Gavel
            size={22}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </span>

        <span
          className={`account-status ${statusClass}`}
        >
          <StatusIcon
            size={14}
            strokeWidth={2}
            aria-hidden="true"
          />

          {statusLabel}
        </span>
      </div>

      <div className="account-card-title">
        <span className="account-item-label">
          Auction
        </span>

        <h2>
          <Link
            to={`/auctions/${bid.auctionId}`}
          >
            {bid.auctionTitle}
          </Link>
        </h2>
      </div>

      <dl className="account-price-grid">
        <div>
          <dt>Your bid</dt>

          <dd>
            {formatMoney(bid.bidAmount)}
          </dd>
        </div>

        <div>
          <dt>Current price</dt>

          <dd>
            {formatMoney(bid.currentPrice)}
          </dd>
        </div>
      </dl>

      <dl className="account-card-details">
        <div>
          <dt>Auction status</dt>

          <dd
            className={`account-auction-status account-auction-status-${bid.auctionStatus.toLowerCase()}`}
          >
            <span
              className="account-status-dot"
              aria-hidden="true"
            />

            {STATUS_LABELS[bid.auctionStatus]}
          </dd>
        </div>

        <div>
          <dt>
            <Clock3
              size={15}
              aria-hidden="true"
            />

            {isEnded ? "Ended" : "Ends"}
          </dt>

          <dd>
            <time dateTime={bid.auctionEndTime}>
              {formatDateTime(
                bid.auctionEndTime,
              )}
            </time>
          </dd>
        </div>

        <div>
          <dt>
            <CalendarDays
              size={15}
              aria-hidden="true"
            />

            Bid placed
          </dt>

          <dd>
            <time dateTime={bid.createdAt}>
              {formatDateTime(
                bid.createdAt,
              )}
            </time>
          </dd>
        </div>
      </dl>

      <div className="account-card-footer">
        <Link
          className="account-card-link"
          to={`/auctions/${bid.auctionId}`}
          aria-label={`View auction: ${bid.auctionTitle}`}
        >
          <span>View auction</span>

          <ArrowUpRight
            size={18}
            aria-hidden="true"
          />
        </Link>
      </div>
    </article>
  );
}

export default BidCard;
