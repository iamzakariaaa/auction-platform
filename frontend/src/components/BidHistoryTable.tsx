import {
  Gavel,
  Trophy,
  TrendingUp,
  CircleMinus,
  CircleX,
} from "lucide-react";

import type {
  AuctionDetails,
} from "../types/auction";

import type {
  BidResponse,
} from "../types/bid";

import {
  formatDateTime,
  formatMoney,
} from "../utils/formats";

interface BidHistoryTableProps {
  auction: AuctionDetails;
  bids: BidResponse[];
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) =>
      part.charAt(0).toUpperCase(),
    )
    .join("") || "?";
}

function BidHistoryTable({
  auction,
  bids,
}: BidHistoryTableProps) {
  if (bids.length === 0) {
    return (
      <div className="admin-bids-empty">
        <span className="admin-bids-empty-icon">
          <Gavel
            size={32}
            strokeWidth={1.6}
            aria-hidden="true"
          />
        </span>

        <h3>No bids yet</h3>

        <p>
          Bids placed on this auction
          will appear here.
        </p>
      </div>
    );
  }

  return (
    <div
      className="admin-bids-table-wrapper"
      role="region"
      aria-label="Auction bid history"
      tabIndex={0}
    >
      <table className="admin-bids-table">
        <thead>
          <tr>
            <th scope="col">Position</th>

            <th scope="col">Bidder</th>

            <th scope="col">Bid amount</th>

            <th scope="col">Placed at</th>

            <th scope="col">Result</th>
          </tr>
        </thead>

        <tbody>
          {bids.map((bid, index) => {
            const isHighest =
              index === 0;

            const isWinning =
              auction.status === "ENDED" &&
              auction.winningBidId === bid.id;

            const isLeading =
              isHighest &&
              auction.status === "ACTIVE";

            const isCancelled =
              auction.status === "CANCELLED";

            return (
              <tr
                key={bid.id}
                className={
                  isWinning || isLeading
                    ? "admin-bid-highlighted"
                    : undefined
                }
              >
                {/* Position */}

                <td>
                  <span
                    className={`admin-bid-position ${
                      isWinning || isLeading
                        ? "admin-bid-position-first"
                        : ""
                    }`}
                  >
                    {isWinning ? (
                      <Trophy
                        size={17}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    ) : (
                      `#${index + 1}`
                    )}
                  </span>
                </td>

                {/* Bidder */}

                <td>
                  <div className="admin-bidder">
                    <span
                      className="admin-bidder-avatar"
                      aria-hidden="true"
                    >
                      {getInitials(
                        bid.bidderName,
                      )}
                    </span>

                    <strong className="admin-bidder-name">
                      {bid.bidderName}
                    </strong>
                  </div>
                </td>

                {/* Bid Amount */}

                <td className="admin-bid-amount">
                  {formatMoney(
                    bid.amount,
                  )}
                </td>

                {/* Timestamp */}

                <td>
                  <time
                    className="admin-bid-date"
                    dateTime={bid.createdAt}
                  >
                    {formatDateTime(
                      bid.createdAt,
                    )}
                  </time>
                </td>

                {/* Bid Result */}

                <td>
                  {isWinning ? (
                    <span className="bid-result bid-result-winner">
                      <Trophy
                        size={14}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />

                      Winner
                    </span>

                  ) : isLeading ? (
                    <span className="bid-result bid-result-leading">
                      <TrendingUp
                        size={14}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />

                      Leading
                    </span>

                  ) : isCancelled ? (
                    <span className="bid-result bid-result-neutral">
                      <CircleX
                        size={14}
                        aria-hidden="true"
                      />

                      Cancelled
                    </span>

                  ) : auction.status === "ACTIVE" ||
                      (
                        auction.status === "ENDED" &&
                        auction.winningBidId
                      ) ? (
                    <span className="bid-result bid-result-outbid">
                      <CircleMinus
                        size={14}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />

                      Outbid
                    </span>

                  ) : (
                    <span className="bid-result bid-result-neutral">
                      Recorded
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default BidHistoryTable;
