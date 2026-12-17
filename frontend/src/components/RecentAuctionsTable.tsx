
import { Link } from "react-router-dom";

import {
  ImageOff,
  Eye,
  Gavel,
  PackageOpen,
  Plus,
} from "lucide-react";

import {
  resolveAuctionImageUrl,
} from "../api/auctionApi";

import type {
  AuctionSummary,
  AuctionStatus,
} from "../types/auction";

import {
  formatDateTime,
  formatMoney,
} from "../utils/formats";

interface RecentAuctionsTableProps {
  auctions: AuctionSummary[];
}

const STATUS_LABELS: Record<AuctionStatus, string> = {
  DRAFT: "Draft",
  SCHEDULED: "Scheduled",
  ACTIVE: "Active",
  ENDED: "Ended",
  CANCELLED: "Cancelled",
};

function RecentAuctionsTable({
  auctions,
}: RecentAuctionsTableProps) {
  if (auctions.length === 0) {
    return (
      <div className="dashboard-empty">
        <span className="dashboard-empty-icon">
          <PackageOpen
            size={30}
            strokeWidth={1.6}
            aria-hidden="true"
          />
        </span>

        <h3>No auctions yet</h3>

        <p>
          Create your first auction to start
          building the marketplace.
        </p>

        <Link
          className="dashboard-primary-link"
          to="/admin/auctions/new"
        >
          <Plus
            size={17}
            aria-hidden="true"
          />

          Create auction
        </Link>
      </div>
    );
  }

  return (
    <div className="dashboard-table-wrapper">
      <table className="dashboard-table">
        <thead>
          <tr>
            <th scope="col">Auction</th>

            <th scope="col">Status</th>

            <th scope="col">Current price</th>

            <th scope="col">Starts</th>

            <th scope="col">Ends</th>

            <th scope="col">Actions</th>
          </tr>
        </thead>

        <tbody>
          {auctions.map((auction) => (
            <tr key={auction.id}>
              {/* Auction Information */}

              <td>
                <div className="dashboard-auction-cell">
                  <div className="dashboard-auction-thumbnail">
                    {auction.primaryImageUrl ? (
                      <img
                        src={resolveAuctionImageUrl(
                          auction.primaryImageUrl,
                        )}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <ImageOff
                        size={22}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <Link
                    className="dashboard-auction-title"
                    to={`/auctions/${auction.id}`}
                  >
                    {auction.title}
                  </Link>
                </div>
              </td>

              {/* Auction Status */}

              <td>
                <span
                  className={`dashboard-status dashboard-status-${auction.status.toLowerCase()}`}
                >
                  <span
                    className="dashboard-status-dot"
                    aria-hidden="true"
                  />

                  {STATUS_LABELS[auction.status]}
                </span>
              </td>

              {/* Price */}

              <td className="dashboard-table-price">
                {formatMoney(
                  auction.currentPrice,
                )}
              </td>

              {/* Schedule */}

              <td>
                <time
                  className="dashboard-table-date"
                  dateTime={auction.startTime}
                >
                  {formatDateTime(
                    auction.startTime,
                  )}
                </time>
              </td>

              <td>
                <time
                  className="dashboard-table-date"
                  dateTime={auction.endTime}
                >
                  {formatDateTime(
                    auction.endTime,
                  )}
                </time>
              </td>

              {/* Actions */}

              <td>
                <div className="dashboard-table-actions">
                  <Link
                    className="dashboard-table-action"
                    to={`/auctions/${auction.id}`}
                    aria-label={`View ${auction.title}`}
                    title="View auction"
                  >
                    <Eye
                      size={16}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />

                    <span>View</span>
                  </Link>

                  <Link
                    className="dashboard-table-action"
                    to={`/admin/auctions/${auction.id}/bids`}
                    aria-label={`View bids for ${auction.title}`}
                    title="View bids"
                  >
                    <Gavel
                      size={16}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />

                    <span>Bids</span>
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default RecentAuctionsTable;
