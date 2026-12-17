
import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Images,
} from "lucide-react";

import {
  resolveAuctionImageUrl,
} from "../api/auctionApi";

import type {
  AuctionImage,
} from "../types/auction";

interface AuctionGalleryProps {
  title: string;
  images: AuctionImage[];
  selectedImageId: string | null;

  onSelectImage: (
    imageId: string,
  ) => void;
}

function AuctionGallery({
  title,
  images,
  selectedImageId,
  onSelectImage,
}: AuctionGalleryProps) {
  const selectedImage =
    images.find(
      (image) =>
        image.id === selectedImageId,
    ) ??
    images.find(
      (image) => image.primaryImage,
    ) ??
    images[0];

  if (!selectedImage) {
    return (
      <section
        className="auction-gallery"
        aria-label="Product images"
      >
        <div className="auction-details-placeholder">
          <ImageOff
            size={48}
            strokeWidth={1.3}
            aria-hidden="true"
          />

          <span>No images available</span>
        </div>
      </section>
    );
  }

  const selectedIndex = images.findIndex(
    (image) =>
      image.id === selectedImage.id,
  );

  function selectPreviousImage() {
    const previousIndex =
      (selectedIndex - 1 + images.length) %
      images.length;

    onSelectImage(
      images[previousIndex].id,
    );
  }

  function selectNextImage() {
    const nextIndex =
      (selectedIndex + 1) %
      images.length;

    onSelectImage(
      images[nextIndex].id,
    );
  }

  return (
    <section
      className="auction-gallery"
      aria-label="Product images"
    >
      {/* Main Product Image */}

      <div className="auction-gallery-main">
        <img
          src={resolveAuctionImageUrl(
            selectedImage.url,
          )}
          alt={`${title} — image ${selectedIndex + 1}`}
          decoding="async"
        />

        {/* Image Counter */}

        <div className="auction-gallery-counter">
          <Images
            size={15}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <span>
            {selectedIndex + 1} / {images.length}
          </span>
        </div>

        {/* Gallery Navigation */}

        {images.length > 1 && (
          <>
            <button
              type="button"
              className="auction-gallery-arrow auction-gallery-arrow-prev"
              aria-label="Previous product image"
              onClick={selectPreviousImage}
            >
              <ChevronLeft
                size={22}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              className="auction-gallery-arrow auction-gallery-arrow-next"
              aria-label="Next product image"
              onClick={selectNextImage}
            >
              <ChevronRight
                size={22}
                aria-hidden="true"
              />
            </button>
          </>
        )}
      </div>

      {/* Image Thumbnails */}

      {images.length > 1 && (
        <div className="auction-gallery-thumbnails">
          {images.map((image, index) => {
            const isSelected =
              image.id === selectedImage.id;

            return (
              <button
                key={image.id}
                type="button"
                className={`auction-gallery-thumbnail ${
                  isSelected
                    ? "auction-gallery-thumbnail-selected"
                    : ""
                }`}
                aria-label={`View product image ${index + 1}`}
                aria-pressed={isSelected}
                onClick={() =>
                  onSelectImage(image.id)
                }
              >
                <img
                  src={resolveAuctionImageUrl(
                    image.url,
                  )}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default AuctionGallery;
