import {
  type ChangeEvent,
  useRef,
  useState,
} from "react";

import {
  Link,
  useLocation,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  Pencil,
  Images,
  CloudUpload,
  Plus,
  Info,
  ImageOff,
  CircleAlert,
  CircleCheck,
  LoaderCircle,
  RefreshCw,
  ArrowUpRight,
} from "lucide-react";

import {
  getApiErrorMessage,
} from "../../../api/getApiErrorMessage";

import AuctionImageCard from
  "../../../components/AuctionImageCard";

import AdminLayout from
  "../../../layouts/AdminLayout";

import useDeleteAuctionImageMutation from
  "../../../hooks/mutations/useDeleteAuctionImageMutation";

import useSetPrimaryAuctionImageMutation from
  "../../../hooks/mutations/useSetPrimaryAuctionImageMutation";

import useUploadAuctionImagesMutation from
  "../../../hooks/mutations/useUploadAuctionImagesMutation";

import useAuctionImagesQuery from
  "../../../hooks/queries/useAuctionImagesQuery";

import "./AuctionImagesPage.css";

const MAX_IMAGES = 8;

interface LocationState {
  message?: string;
}

function AuctionImagesPage() {
  const { auctionId } = useParams<{
    auctionId: string;
  }>();

  const location = useLocation();

  const locationState =
    location.state as LocationState | null;

  const fileInputRef =
    useRef<HTMLInputElement | null>(null);

  const [
    actionErrorMessage,
    setActionErrorMessage,
  ] = useState("");

  const [
    successMessage,
    setSuccessMessage,
  ] = useState(
    locationState?.message ?? "",
  );

  /* ========================================
     Queries and Mutations
     ======================================== */

  const imagesQuery =
    useAuctionImagesQuery(auctionId);

  const uploadMutation =
    useUploadAuctionImagesMutation();

  const setPrimaryMutation =
    useSetPrimaryAuctionImageMutation();

  const deleteMutation =
    useDeleteAuctionImageMutation();

  const images =
    imagesQuery.data ?? [];

  const imageCount =
    images.length;

  const remainingSlots = Math.max(
    0,
    MAX_IMAGES - imageCount,
  );

  const usedPercentage = Math.min(
    100,
    (imageCount / MAX_IMAGES) * 100,
  );

  const actionPending =
    uploadMutation.isPending ||
    setPrimaryMutation.isPending ||
    deleteMutation.isPending;

  const uploadDisabled =
    actionPending ||
    imagesQuery.isPending ||
    imagesQuery.isError ||
    remainingSlots === 0;

  /* ========================================
     Error Messages
     ======================================== */

  const queryErrorMessage =
    imagesQuery.isError
      ? getApiErrorMessage(
          imagesQuery.error,
          "Unable to load auction images.",
        )
      : "";

  const displayedErrorMessage =
    actionErrorMessage ||
    queryErrorMessage;

  /* ========================================
     Upload Images
     ======================================== */

  async function handleUpload(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const files = Array.from(
      event.target.files ?? [],
    );

    event.target.value = "";

    if (
      !auctionId ||
      files.length === 0 ||
      uploadDisabled
    ) {
      return;
    }

    if (
      images.length + files.length >
      MAX_IMAGES
    ) {
      setActionErrorMessage(
        "An auction cannot contain more than 8 images.",
      );

      setSuccessMessage("");

      return;
    }

    setActionErrorMessage("");
    setSuccessMessage("");

    try {
      await uploadMutation.mutateAsync({
        auctionId,
        files,
      });

      setSuccessMessage(
        files.length === 1
          ? "Image uploaded successfully."
          : `${files.length} images uploaded successfully.`,
      );
    } catch (error) {
      setActionErrorMessage(
        getApiErrorMessage(
          error,
          "Unable to upload one or more images.",
        ),
      );
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  /* ========================================
     Set Primary Image
     ======================================== */

  async function handleSetPrimary(
    imageId: string,
  ) {
    if (!auctionId || actionPending) {
      return;
    }

    setActionErrorMessage("");
    setSuccessMessage("");

    try {
      await setPrimaryMutation.mutateAsync({
        auctionId,
        imageId,
      });

      setSuccessMessage(
        "Primary image updated successfully.",
      );
    } catch (error) {
      setActionErrorMessage(
        getApiErrorMessage(
          error,
          "Unable to set the primary image.",
        ),
      );
    }
  }

  /* ========================================
     Delete Image
     ======================================== */

  async function handleDelete(
    imageId: string,
  ) {
    if (!auctionId || actionPending) {
      return;
    }

    const confirmed = window.confirm(
      "Delete this auction image?",
    );

    if (!confirmed) {
      return;
    }

    setActionErrorMessage("");
    setSuccessMessage("");

    try {
      await deleteMutation.mutateAsync({
        auctionId,
        imageId,
      });

      setSuccessMessage(
        "Image deleted successfully.",
      );
    } catch (error) {
      setActionErrorMessage(
        getApiErrorMessage(
          error,
          "Unable to delete the image.",
        ),
      );
    }
  }

  /* ========================================
     Missing Auction ID
     ======================================== */

  if (!auctionId) {
    return (
      <AdminLayout>
        <section className="auction-images-page">
          <div className="auction-images-state">
            <span className="auction-images-state-icon auction-images-state-icon-error">
              <CircleAlert
                size={32}
                strokeWidth={1.7}
                aria-hidden="true"
              />
            </span>

            <h1>Auction not found</h1>

            <p role="alert">
              The auction identifier is missing.
            </p>

            <Link
              className="auction-images-primary-button"
              to="/admin/auctions"
            >
              <ArrowLeft
                size={17}
                aria-hidden="true"
              />

              Back to auctions
            </Link>
          </div>
        </section>
      </AdminLayout>
    );
  }

  /* ========================================
     Page Layout
     ======================================== */

  return (
    <AdminLayout>
      <section className="auction-images-page">

        {/* Back Navigation */}

        <Link
          className="auction-images-back"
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

        <header className="auction-images-header">
          <div>
            <p className="auction-images-eyebrow">
              Auction management
            </p>

            <h1>Auction images.</h1>

            <p className="auction-images-description">
              Manage product photos and choose
              the primary image for your auction.
            </p>
          </div>

          <div className="auction-images-header-actions">
            <Link
              className="auction-images-secondary-button"
              to={`/admin/auctions/${auctionId}/edit`}
            >
              <Pencil
                size={17}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              Edit details
            </Link>

            <Link
              className="auction-images-secondary-button"
              to={`/auctions/${auctionId}`}
            >
              <ArrowUpRight
                size={18}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              View auction
            </Link>
          </div>
        </header>

        {/* =================================
            Feedback Messages
            ================================= */}

        {displayedErrorMessage && (
          <div
            className="auction-images-feedback auction-images-feedback-error"
            role="alert"
          >
            <CircleAlert
              size={20}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <p>{displayedErrorMessage}</p>
          </div>
        )}

        {successMessage && (
          <div
            className="auction-images-feedback auction-images-feedback-success"
            role="status"
          >
            <CircleCheck
              size={20}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <p>{successMessage}</p>
          </div>
        )}

        {/* =================================
            Image Library and Upload
            ================================= */}

        <section className="auction-images-library">
          <header className="auction-images-library-header">
            <div className="auction-images-library-heading">
              <span className="auction-images-library-icon">
                <Images
                  size={24}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </span>

              <div>
                <h2>Image library</h2>

                <p>
                  Upload up to eight images
                  for this auction.
                </p>
              </div>
            </div>

            {imagesQuery.isSuccess && (
              <span className="auction-images-count">
                {imageCount} / {MAX_IMAGES} images
              </span>
            )}
          </header>

          {/* Image Capacity */}

          {imagesQuery.isSuccess && (
            <div className="auction-images-capacity">
              <div className="auction-images-capacity-label">
                <span>Image capacity</span>

                <strong>
                  {imageCount} of {MAX_IMAGES} used
                </strong>
              </div>

              <div
                className="auction-images-capacity-track"
                role="progressbar"
                aria-label="Image slots used"
                aria-valuemin={0}
                aria-valuemax={MAX_IMAGES}
                aria-valuenow={Math.min(
                  imageCount,
                  MAX_IMAGES,
                )}
              >
                <div
                  className={`auction-images-capacity-fill ${
                    remainingSlots === 0
                      ? "auction-images-capacity-full"
                      : ""
                  }`}
                  style={{
                    width: `${usedPercentage}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Upload Area */}

          <div className="auction-images-upload">
            <span className="auction-images-upload-icon">
              {uploadMutation.isPending ? (
                <LoaderCircle
                  className="auction-images-spinner"
                  size={34}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              ) : (
                <CloudUpload
                  size={34}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              )}
            </span>

            <div className="auction-images-upload-content">
              <h3>
                {uploadMutation.isPending
                  ? "Uploading images..."
                  : "Upload product images"}
              </h3>

              <p>
                Choose clear photos that
                accurately represent your item.
              </p>

              <span className="auction-images-upload-formats">
                JPEG, PNG or WebP · Maximum 5 MB each
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              disabled={uploadDisabled}
              onChange={(event) =>
                void handleUpload(event)
              }
            />

            <button
              className="auction-images-primary-button"
              type="button"
              disabled={uploadDisabled}
              onClick={() =>
                fileInputRef.current?.click()
              }
            >
              {uploadMutation.isPending ? (
                <LoaderCircle
                  className="auction-images-spinner"
                  size={18}
                  aria-hidden="true"
                />
              ) : (
                <Plus
                  size={19}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              )}

              {uploadMutation.isPending
                ? "Uploading..."
                : remainingSlots === 0
                  ? "Image limit reached"
                  : "Select images"}
            </button>

            {imagesQuery.isSuccess && (
              <p className="auction-images-remaining">
                {remainingSlots === 0
                  ? "Delete an existing image before uploading another."
                  : `${remainingSlots} image ${
                      remainingSlots === 1
                        ? "slot"
                        : "slots"
                    } remaining`}
              </p>
            )}
          </div>
        </section>

        {/* =================================
            Uploaded Images
            ================================= */}

        <section
          className="auction-images-collection"
          aria-labelledby="uploaded-images-heading"
          aria-busy={
            imagesQuery.isFetching ||
            actionPending
          }
        >
          <header className="auction-images-results-header">
            <div>
              <h2 id="uploaded-images-heading">
                Uploaded images
              </h2>

              <p>
                Choose your main photo
                and manage existing images.
              </p>
            </div>

            <button
              className="auction-images-refresh-button"
              type="button"
              disabled={
                imagesQuery.isFetching ||
                actionPending
              }
              onClick={() => {
                void imagesQuery.refetch();
              }}
            >
              <RefreshCw
                size={16}
                strokeWidth={1.8}
                className={
                  imagesQuery.isFetching
                    ? "auction-images-spinner"
                    : undefined
                }
                aria-hidden="true"
              />

              Refresh
            </button>
          </header>

          {/* Loading State */}

          {imagesQuery.isPending ? (
            <div
              className="auction-images-grid"
              aria-hidden="true"
            >
              {Array.from(
                { length: 3 },
                (_, index) => (
                  <AuctionImageSkeleton
                    key={index}
                  />
                ),
              )}
            </div>

          /* Error State */

          ) : imagesQuery.isError &&
            images.length === 0 ? (
            <div className="auction-images-state">
              <span className="auction-images-state-icon auction-images-state-icon-error">
                <CircleAlert
                  size={32}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
              </span>

              <h3>Images unavailable</h3>

              <p>
                The auction images could not
                be loaded. Please try again.
              </p>

              <button
                className="auction-images-secondary-button"
                type="button"
                disabled={imagesQuery.isFetching}
                onClick={() => {
                  void imagesQuery.refetch();
                }}
              >
                <RefreshCw
                  size={17}
                  aria-hidden="true"
                />

                Try again
              </button>
            </div>

          /* Empty State */

          ) : images.length === 0 ? (
            <div className="auction-images-state">
              <span className="auction-images-state-icon">
                <ImageOff
                  size={34}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </span>

              <h3>No images uploaded yet</h3>

              <p>
                Add your first product image
                to help bidders discover
                and evaluate your item.
              </p>

              <button
                className="auction-images-secondary-button"
                type="button"
                disabled={uploadDisabled}
                onClick={() =>
                  fileInputRef.current?.click()
                }
              >
                <Plus
                  size={18}
                  aria-hidden="true"
                />

                Add first image
              </button>
            </div>

          /* Image Cards */

          ) : (
            <div className="auction-images-grid">
              {images.map((image) => (
                <AuctionImageCard
                  key={image.id}
                  image={image}
                  busy={actionPending}
                  onSetPrimary={(imageId) =>
                    void handleSetPrimary(
                      imageId,
                    )
                  }
                  onDelete={(imageId) =>
                    void handleDelete(
                      imageId,
                    )
                  }
                />
              ))}
            </div>
          )}
        </section>

        {/* =================================
            Information Note
            ================================= */}

        <div className="auction-images-note">
          <Info
            size={19}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <div>
            <strong>About primary images</strong>

            <p>
              The primary image is displayed
              on marketplace auction cards.
              Image changes are saved immediately.
            </p>
          </div>
        </div>

        {/* Footer Navigation */}

        <div className="auction-images-footer">
          <Link
            className="auction-images-secondary-button"
            to={`/admin/auctions/${auctionId}/edit`}
          >
            <Pencil
              size={17}
              aria-hidden="true"
            />

            Edit auction details
          </Link>

          <Link
            className="auction-images-primary-button"
            to="/admin/auctions"
          >
            <CheckIcon />

            Back to auctions
          </Link>
        </div>
      </section>
    </AdminLayout>
  );
}

/* ========================================
   Footer Icon
   ======================================== */

function CheckIcon() {
  return (
    <CircleCheck
      size={18}
      strokeWidth={1.8}
      aria-hidden="true"
    />
  );
}

/* ========================================
   Image Loading Skeleton
   ======================================== */

function AuctionImageSkeleton() {
  return (
    <article className="auction-image-card">
      <div className="auction-image-preview auction-images-shimmer" />

      <div className="auction-image-details">
        <div className="auction-images-skeleton-name auction-images-shimmer" />

        <div className="auction-images-skeleton-size auction-images-shimmer" />
      </div>

      <div className="auction-image-actions">
        <div className="auction-images-skeleton-button auction-images-shimmer" />

        <div className="auction-images-skeleton-delete auction-images-shimmer" />
      </div>
    </article>
  );
}

export default AuctionImagesPage;
