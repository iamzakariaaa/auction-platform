import type {
  SyntheticEvent,
} from "react";

import {
  Search,
  SlidersHorizontal,
  ChevronDown,
  RotateCcw,
  LoaderCircle,
} from "lucide-react";

import type {
  AuctionSort,
} from "../api/auctionApi";

import type {
  AuctionStatus,
} from "../types/auction";

export interface AuctionFiltersState {
  search: string;
  status: AuctionStatus | "ALL";
  minimumPrice: string;
  maximumPrice: string;
  sort: AuctionSort;
}

interface AuctionFiltersProps {
  filters: AuctionFiltersState;
  loading: boolean;

  onChange: (
    filters: AuctionFiltersState,
  ) => void;

  onSubmit: () => void;
  onClear: () => void;
}

function AuctionFilters({
  filters,
  loading,
  onChange,
  onSubmit,
  onClear,
}: AuctionFiltersProps) {
  function handleSubmit(
    event: SyntheticEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    onSubmit();
  }

  function updateFilter<
    Key extends keyof AuctionFiltersState,
  >(
    key: Key,
    value: AuctionFiltersState[Key],
  ) {
    onChange({
      ...filters,
      [key]: value,
    });
  }

  return (
    <form
      className="auction-filters"
      onSubmit={handleSubmit}
      aria-label="Search and filter auctions"
    >
      {/* Primary Search */}

      <div className="auction-filter-search-row">
        <div className="auction-search-field">
          <label
            htmlFor="auction-search"
            className="sr-only"
          >
            Search auctions
          </label>

          <div className="auction-search-input-wrapper">
            <Search
              className="auction-search-icon"
              size={20}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <input
              id="auction-search"
              type="search"
              placeholder="Search for an auction..."
              value={filters.search}
              onChange={(event) =>
                updateFilter(
                  "search",
                  event.target.value,
                )
              }
            />
          </div>
        </div>

        <button
          className="auction-search-button"
          type="submit"
          disabled={loading}
        >
          {loading ? (
            <LoaderCircle
              className="auction-spinner"
              size={17}
              aria-hidden="true"
            />
          ) : (
            <Search
              size={17}
              strokeWidth={2}
              aria-hidden="true"
            />
          )}

          <span>
            {loading ? "Searching..." : "Search"}
          </span>
        </button>
      </div>

      {/* Filter Controls */}

      <div className="auction-filter-toolbar">
        <div className="auction-filter-heading">
          <SlidersHorizontal
            size={17}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <span>Filters</span>
        </div>

        <button
          className="auction-clear-button"
          type="button"
          onClick={onClear}
          disabled={loading}
        >
          <RotateCcw
            size={14}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <span>Reset filters</span>
        </button>
      </div>

      <div className="auction-filter-grid">
        {/* Status */}

        <div className="auction-filter-field">
          <label htmlFor="auction-status">
            Auction status
          </label>

          <div className="auction-select-wrapper">
            <select
              id="auction-status"
              value={filters.status}
              onChange={(event) =>
                updateFilter(
                  "status",
                  event.target.value as
                    | AuctionStatus
                    | "ALL",
                )
              }
            >
              <option value="ALL">
                All statuses
              </option>

              <option value="ACTIVE">
                Live now
              </option>

              <option value="SCHEDULED">
                Upcoming
              </option>

              <option value="ENDED">
                Ended
              </option>

              <option value="DRAFT">
                Draft
              </option>

              <option value="CANCELLED">
                Cancelled
              </option>
            </select>

            <ChevronDown
              className="auction-select-icon"
              size={16}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Minimum Price */}

        <div className="auction-filter-field">
          <label htmlFor="minimum-price">
            Minimum price
          </label>

          <div className="auction-price-input-wrapper">
            <input
              id="minimum-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={filters.minimumPrice}
              onChange={(event) =>
                updateFilter(
                  "minimumPrice",
                  event.target.value,
                )
              }
            />

            <span className="auction-currency">
              MAD
            </span>
          </div>
        </div>

        {/* Maximum Price */}

        <div className="auction-filter-field">
          <label htmlFor="maximum-price">
            Maximum price
          </label>

          <div className="auction-price-input-wrapper">
            <input
              id="maximum-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="Any"
              value={filters.maximumPrice}
              onChange={(event) =>
                updateFilter(
                  "maximumPrice",
                  event.target.value,
                )
              }
            />

            <span className="auction-currency">
              MAD
            </span>
          </div>
        </div>

        {/* Sorting */}

        <div className="auction-filter-field">
          <label htmlFor="auction-sort">
            Sort by
          </label>

          <div className="auction-select-wrapper">
            <select
              id="auction-sort"
              value={filters.sort}
              onChange={(event) =>
                updateFilter(
                  "sort",
                  event.target.value as AuctionSort,
                )
              }
            >
              <option value="NEWEST">
                Recently added
              </option>

              <option value="ENDING_SOON">
                Ending soon
              </option>

              <option value="PRICE_LOW_TO_HIGH">
                Price: low to high
              </option>

              <option value="PRICE_HIGH_TO_LOW">
                Price: high to low
              </option>
            </select>

            <ChevronDown
              className="auction-select-icon"
              size={16}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </form>
  );
}

export default AuctionFilters;
