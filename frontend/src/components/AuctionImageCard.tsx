import {
  Star,
  Trash2,
  Check,
} from "lucide-react";

import {
  resolveAuctionImageUrl,
} from "../api/auctionApi";

import type {
  AuctionImage,
} from "../types/auction";

interface AuctionImageCardProps {
  image: AuctionImage;
  busy: boolean;

  onSetPrimary: (
    imageId: string,
  ) => void;

  onDelete: (
    imageId: string,
  ) => void;
}

function formatFileSize(
  bytes: number,
): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }

  return `${(
    bytes /
    (1024 * 1024)
  ).toFixed(1)} MB`;
}

function AuctionImageCard({
  image,
  busy,
  onSetPrimary,
  onDelete,
}: AuctionImageCardProps) {
  return (
    <article
      className={`auction-image-card ${
        image.primaryImage
          ? "auction-image-card-primary"
          : ""
      }`}
      aria-busy={busy}
    >
      {/* Image Preview */}

      <div className="auction-image-preview">
        <img
          src={resolveAuctionImageUrl(
            image.url,
          )}
          alt={image.originalFilename}
          loading="lazy"
          decoding="async"
        />

        {image.primaryImage && (
          <span className="primary-image-badge">
            <Star
              size={14}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            Primary image
          </span>
        )}
      </div>

      {/* File Information */}

      <div className="auction-image-details">
        <strong
          title={image.originalFilename}
        >
          {image.originalFilename}
        </strong>

        <span>
          {formatFileSize(image.fileSize)}
        </span>
      </div>

      {/* Image Actions */}

      <div className="auction-image-actions">
        {image.primaryImage ? (
          <span className="auction-image-primary-label">
            <Check
              size={16}
              strokeWidth={2}
              aria-hidden="true"
            />

            Main image
          </span>
        ) : (
          <button
            className="auction-image-primary-button"
            type="button"
            disabled={busy}
            onClick={() =>
              onSetPrimary(image.id)
            }
          >
            <Star
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            Set primary
          </button>
        )}

        <button
          className="auction-image-delete-button"
          type="button"
          title="Delete image"
          aria-label={`Delete ${image.originalFilename}`}
          disabled={busy}
          onClick={() =>
            onDelete(image.id)
          }
        >
          <Trash2
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </button>
      </div>
    </article>
  );
}

export default AuctionImageCard;
