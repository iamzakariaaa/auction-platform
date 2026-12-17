import { Link } from "react-router-dom";

import {
  Trophy,
  CircleCheck,
  ArrowUpRight,
  CalendarDays,
  Hash,
} from "lucide-react";

import type {
  WonAuction,
} from "../types/auction";

import {
  formatDateTime,
  formatMoney,
} from "../utils/formats";

interface WonAuctionCardProps {
  auction: WonAuction;
}

function WonAuctionCard({
  auction,
}: WonAuctionCardProps) {
  return (
    <article className="account-item-card won-auction-card">
      <div className="account-card-top">
        <span className="account-item-icon won-item-icon">
          <Trophy
            size={23}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </span>

        <span className="account-status won-badge">
          <CircleCheck
            size={14}
            strokeWidth={2}
            aria-hidden="true"
          />

          Won
        </span>
      </div>

      <div className="account-card-title">
        <span className="account-item-label">
          Winning auction
        </span>

        <h2>
          <Link
            to={`/auctions/${auction.auctionId}`}
          >
            {auction.title}
          </Link>
        </h2>
      </div>

      <div className="won-price-panel">
        <span>Winning amount</span>

        <strong>
          {auction.winningAmount === null
            ? "Not available"
            : formatMoney(
                auction.winningAmount,
              )}
        </strong>
      </div>

      <dl className="account-card-details">
        <div>
          <dt>
            <CalendarDays
              size={15}
              aria-hidden="true"
            />

            Auction ended
          </dt>

          <dd>
            <time dateTime={auction.endedAt}>
              {formatDateTime(
                auction.endedAt,
              )}
            </time>
          </dd>
        </div>

        <div>
          <dt>
            <Hash
              size={15}
              aria-hidden="true"
            />

            Winning bid
          </dt>

          <dd
            className="won-bid-reference"
            title={
              auction.winningBidId ??
              undefined
            }
          >
            {auction.winningBidId
              ? auction.winningBidId.slice(0, 8)
              : "Not available"}
          </dd>
        </div>
      </dl>

      <div className="account-card-footer">
        <Link
          className="account-card-link"
          to={`/auctions/${auction.auctionId}`}
          aria-label={`View auction: ${auction.title}`}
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

export default WonAuctionCard;
