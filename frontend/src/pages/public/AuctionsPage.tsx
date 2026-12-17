import { useState } from "react";

import {
  ArrowUpRight,
  SearchX,
  CircleAlert,
  RefreshCw,
  PackageOpen,
} from "lucide-react";

import {
  getApiErrorMessage,
} from "../../api/getApiErrorMessage";

import AuctionCard from
  "../../components/AuctionCard";

import AuctionFilters from
  "../../components/AuctionFilters";

import type {
  AuctionFiltersState,
} from "../../components/AuctionFilters";

import ErrorMessage from
  "../../components/ErrorMessage";

import Pagination from
  "../../components/Pagination";

import useAuctionsQuery from
  "../../hooks/queries/useAuctionsQuery";

import "./AuctionsPage.css";

const PAGE_SIZE = 12;

const INITIAL_FILTERS: AuctionFiltersState = {
  search: "",
  status: "ALL",
  minimumPrice: "",
  maximumPrice: "",
  sort: "NEWEST",
};

function AuctionsPage() {
  const [formFilters, setFormFilters] =
    useState<AuctionFiltersState>(
      INITIAL_FILTERS,
    );

  const [appliedFilters, setAppliedFilters] =
    useState<AuctionFiltersState>(
      INITIAL_FILTERS,
    );

  const [page, setPage] =
    useState(0);

  const [validationError, setValidationError] =
    useState("");

  /* ========================================
     Auction Query
     ======================================== */

  const auctionsQuery = useAuctionsQuery({
    page,
    size: PAGE_SIZE,

    search: appliedFilters.search,

    status: appliedFilters.status,

    minimumPrice: parseOptionalNumber(
      appliedFilters.minimumPrice,
    ),

    maximumPrice: parseOptionalNumber(
      appliedFilters.maximumPrice,
    ),

    sort: appliedFilters.sort,
  });

  const auctions =
    auctionsQuery.data?.content ?? [];

  const totalPages =
    auctionsQuery.data?.totalPages ?? 0;

  const totalElements =
    auctionsQuery.data?.totalElements ?? 0;

  const queryError =
    auctionsQuery.isError
      ? getApiErrorMessage(
          auctionsQuery.error,
          "Unable to load auctions.",
        )
      : "";

  const displayedError =
    validationError || queryError;

  /* ========================================
     Filter Actions
     ======================================== */

  function handleApplyFilters() {
    const minimum = parseOptionalNumber(
      formFilters.minimumPrice,
    );

    const maximum = parseOptionalNumber(
      formFilters.maximumPrice,
    );

    if (
      minimum !== undefined &&
      maximum !== undefined &&
      minimum > maximum
    ) {
      setValidationError(
        "Minimum price cannot be greater than maximum price.",
      );

      return;
    }

    setValidationError("");
    setPage(0);

    setAppliedFilters({
      ...formFilters,

      search: formFilters.search.trim(),
    });
  }

  function handleClearFilters() {
    setFormFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);

    setValidationError("");
    setPage(0);
  }

  const filtersAreActive =
    appliedFilters.search !== "" ||
    appliedFilters.status !== "ALL" ||
    appliedFilters.minimumPrice !== "" ||
    appliedFilters.maximumPrice !== "" ||
    appliedFilters.sort !== "NEWEST";

  const hasBlockingError =
    auctionsQuery.isError &&
    auctions.length === 0;

  /* ========================================
     Page Layout
     ======================================== */

  return (
    <section className="auctions-page">
      {/* Page Introduction */}

      <header className="auctions-header">
        <div className="auctions-header-content">
          <div className="auctions-eyebrow">
            <span
              className="auctions-eyebrow-dot"
              aria-hidden="true"
            />

            The marketplace
          </div>

          <h1>Explore auctions.</h1>

          <p>
            Discover unique finds, explore available
            auctions and place your next winning bid.
          </p>
        </div>

        <div
          className="auctions-header-decoration"
          aria-hidden="true"
        >
          <ArrowUpRight
            size={34}
            strokeWidth={1.5}
          />
        </div>
      </header>

      {/* Filters */}

      <AuctionFilters
        filters={formFilters}
        loading={auctionsQuery.isFetching}
        onChange={setFormFilters}
        onSubmit={handleApplyFilters}
        onClear={handleClearFilters}
      />

      {/* Error Feedback */}

      <ErrorMessage
        message={
          hasBlockingError
            ? validationError
            : displayedError
        }
      />

      {/* Marketplace Results */}

      <section
        className="auctions-results"
        aria-labelledby="auctions-results-heading"
        aria-busy={auctionsQuery.isFetching}
      >
        <div className="auctions-results-header">
          <div>
            <h2 id="auctions-results-heading">
              Available auctions
            </h2>

            <p
              className="auction-result-count"
              aria-live="polite"
            >
              {auctionsQuery.isPending
                ? "Finding auctions..."
                : hasBlockingError
                  ? "Unable to load results"
                  : `${totalElements} auction${
                      totalElements === 1
                        ? ""
                        : "s"
                    } found`}
            </p>
          </div>

          {filtersAreActive && (
            <span className="auction-active-filter-label">
              Filters applied
            </span>
          )}
        </div>

        {/* Loading */}

        {auctionsQuery.isPending ? (
          <div
            className="auction-grid"
            aria-label="Loading auctions"
          >
            {Array.from(
              { length: 8 },
              (_, index) => (
                <AuctionCardSkeleton
                  key={index}
                />
              ),
            )}
          </div>

        /* Request Error */

        ) : hasBlockingError ? (
          <div className="auctions-empty-state">
            <div className="auctions-state-icon auctions-state-icon-error">
              <CircleAlert
                size={29}
                strokeWidth={1.7}
                aria-hidden="true"
              />
            </div>

            <h2>Something went wrong</h2>

            <p role="alert">
              {queryError ||
                "We couldn't load the auctions. Please try again."}
            </p>

            <button
              className="auctions-state-button"
              type="button"
              disabled={auctionsQuery.isFetching}
              onClick={() => {
                void auctionsQuery.refetch();
              }}
            >
              <RefreshCw
                size={16}
                aria-hidden="true"
              />

              Try again
            </button>
          </div>

        /* Empty Results */

        ) : auctions.length === 0 ? (
          <div className="auctions-empty-state">
            <div className="auctions-state-icon">
              {filtersAreActive ? (
                <SearchX
                  size={30}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              ) : (
                <PackageOpen
                  size={30}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              )}
            </div>

            <h2>
              {filtersAreActive
                ? "No matching auctions"
                : "No auctions yet"}
            </h2>

            <p>
              {filtersAreActive
                ? "Try a different search or adjust your filters."
                : "There are currently no auctions available. Check back again soon."}
            </p>

            {filtersAreActive && (
              <button
                className="auctions-state-button"
                type="button"
                onClick={handleClearFilters}
              >
                Clear filters
              </button>
            )}
          </div>

        /* Auction Grid */

        ) : (
          <>
            <div
              className={`auction-grid ${
                auctionsQuery.isPlaceholderData
                  ? "auction-grid-updating"
                  : ""
              }`}
            >
              {auctions.map((auction) => (
                <AuctionCard
                  key={auction.id}
                  auction={auction}
                />
              ))}
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              loading={auctionsQuery.isFetching}
              onPageChange={setPage}
            />
          </>
        )}
      </section>
    </section>
  );
}

/* ========================================
   Auction Card Skeleton
   ======================================== */

function AuctionCardSkeleton() {
  return (
    <article
      className="auction-card-skeleton"
      aria-hidden="true"
    >
      <div className="auction-skeleton-image auction-skeleton-shimmer" />

      <div className="auction-skeleton-content">
        <div className="auction-skeleton-title auction-skeleton-shimmer" />

        <div className="auction-skeleton-label auction-skeleton-shimmer" />

        <div className="auction-skeleton-price auction-skeleton-shimmer" />

        <div className="auction-skeleton-date auction-skeleton-shimmer" />

        <div className="auction-skeleton-action auction-skeleton-shimmer" />
      </div>
    </article>
  );
}

/* ========================================
   Utilities
   ======================================== */

function parseOptionalNumber(
  value: string,
): number | undefined {
  if (value.trim() === "") {
    return undefined;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed)
    ? parsed
    : undefined;
}

export default AuctionsPage;
