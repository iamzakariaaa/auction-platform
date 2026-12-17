import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  Eye,
  Gavel,
  Images,
  Pencil,
  Trash2,
  CircleX,
  ImageOff,
  CalendarDays,
  Clock3,
  LoaderCircle,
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

interface AdminAuctionCardProps {
  auction: AuctionSummary;
  editable: boolean;
  cancellable: boolean;
  deleting: boolean;
  cancelling: boolean;

  onDelete: (
    auction: AuctionSummary,
  ) => void;

  onCancel: (
    auction: AuctionSummary,
  ) => void;
}

const STATUS_LABELS: Record<AuctionStatus, string> = {
  DRAFT: "Draft",
  SCHEDULED: "Scheduled",
  ACTIVE: "Active",
  ENDED: "Ended",
  CANCELLED: "Cancelled",
};

function AdminAuctionCard({
  auction,
  editable,
  cancellable,
  deleting,
  cancelling,
  onDelete,
  onCancel,
}: AdminAuctionCardProps) {
  const navigate = useNavigate();

  const busy = deleting || cancelling;

  const publicPath =
    `/auctions/${auction.id}`;

  const adminPath =
    `/admin/auctions/${auction.id}`;

  return (
    <article
      className="admin-auction-card"
      aria-busy={busy}
    >
      {/* =================================
          Auction Information
          ================================= */}

      <div className="admin-auction-card-top">
        <Link
          className="admin-auction-thumbnail"
          to={publicPath}
          aria-label={`View ${auction.title}`}
        >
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
            <span className="admin-auction-thumbnail-placeholder">
              <ImageOff
                size={26}
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </span>
          )}
        </Link>

        <div className="admin-auction-card-heading">
          <span
            className={`admin-auction-status admin-auction-status-${auction.status.toLowerCase()}`}
          >
            <span
              className="admin-auction-status-dot"
              aria-hidden="true"
            />

            {STATUS_LABELS[auction.status]}
          </span>

          <h3>
            <Link to={publicPath}>
              {auction.title}
            </Link>
          </h3>

          <div className="admin-auction-price">
            <span>
              {auction.status === "DRAFT" ||
              auction.status === "SCHEDULED"
                ? "Starting price"
                : auction.status === "ENDED"
                  ? "Final price"
                  : "Current price"}
            </span>

            <strong>
              {formatMoney(
                auction.currentPrice,
              )}
            </strong>
          </div>
        </div>
      </div>

      {/* =================================
          Auction Schedule
          ================================= */}

      <dl className="admin-auction-details">
        <div>
          <dt>
            <CalendarDays
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            Starts
          </dt>

          <dd>
            <time dateTime={auction.startTime}>
              {formatDateTime(
                auction.startTime,
              )}
            </time>
          </dd>
        </div>

        <div>
          <dt>
            <Clock3
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            Ends
          </dt>

          <dd>
            <time dateTime={auction.endTime}>
              {formatDateTime(
                auction.endTime,
              )}
            </time>
          </dd>
        </div>
      </dl>

      {/* =================================
          Management Actions
          ================================= */}

      <div className="admin-card-actions">
        <Link
          className="admin-card-action"
          to={publicPath}
          aria-label={`View ${auction.title}`}
        >
          <Eye
            size={16}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <span>View</span>
        </Link>

        <Link
          className="admin-card-action"
          to={`${adminPath}/bids`}
          aria-label={`View bids for ${auction.title}`}
        >
          <Gavel
            size={16}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <span>Bids</span>
        </Link>

        <button
          className="admin-card-action"
          type="button"
          disabled={busy}
          onClick={() =>
            navigate(`${adminPath}/images`)
          }
        >
          <Images
            size={16}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <span>Images</span>
        </button>

        {editable && (
          <button
            className="admin-card-action admin-card-action-edit"
            type="button"
            disabled={busy}
            onClick={() =>
              navigate(`${adminPath}/edit`)
            }
          >
            <Pencil
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span>Edit</span>
          </button>
        )}
      </div>

      {/* =================================
          Destructive Actions
          ================================= */}

      {(editable || cancellable) && (
        <div className="admin-card-danger-actions">
          {cancellable && (
            <button
              className="admin-card-action admin-card-action-danger"
              type="button"
              disabled={busy}
              onClick={() => onCancel(auction)}
            >
              {cancelling ? (
                <LoaderCircle
                  className="admin-auctions-spinner"
                  size={16}
                  aria-hidden="true"
                />
              ) : (
                <CircleX
                  size={16}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              )}

              <span>
                {cancelling
                  ? "Cancelling..."
                  : "Cancel auction"}
              </span>
            </button>
          )}

          {editable && (
            <button
              className="admin-card-action admin-card-action-danger"
              type="button"
              disabled={busy}
              onClick={() => onDelete(auction)}
            >
              {deleting ? (
                <LoaderCircle
                  className="admin-auctions-spinner"
                  size={16}
                  aria-hidden="true"
                />
              ) : (
                <Trash2
                  size={16}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              )}

              <span>
                {deleting
                  ? "Deleting..."
                  : "Delete"}
              </span>
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export default AdminAuctionCard;
