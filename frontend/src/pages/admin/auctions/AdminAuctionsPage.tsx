
import { useState } from "react";

import { Link } from "react-router-dom";

import {
  Plus,
  Layers,
  ListFilter,
  ChevronDown,
  RefreshCw,
  CircleAlert,
  PackageOpen,
  RotateCcw,
} from "lucide-react";

import {
  getApiErrorMessage,
} from "../../../api/getApiErrorMessage";

import AdminAuctionCard from
  "../../../components/AdminAuctionCard";

import ErrorMessage from
  "../../../components/ErrorMessage";

import SuccessMessage from
  "../../../components/SuccessMessage";

import Pagination from
  "../../../components/Pagination";

import AdminLayout from
  "../../../layouts/AdminLayout";

import useCancelAuctionMutation from
  "../../../hooks/mutations/useCancelAuctionMutation";

import useDeleteAuctionMutation from
  "../../../hooks/mutations/useDeleteAuctionMutation";

import useAdminAuctionsQuery from
  "../../../hooks/queries/useAdminAuctionsQuery";

import type {
  AuctionStatus,
  AuctionSummary,
} from "../../../types/auction";

import useCurrentTime from
  "../../../hooks/useCurrentTime";

import "./AdminAuctionsPage.css";

const PAGE_SIZE = 12;

type StatusFilter =
  | AuctionStatus
  | "ALL";

const STATUS_OPTIONS: {
  value: StatusFilter;
  label: string;
}[] = [
  {
    value: "ALL",
    label: "All statuses",
  },
  {
    value: "DRAFT",
    label: "Draft",
  },
  {
    value: "SCHEDULED",
    label: "Scheduled",
  },
  {
    value: "ACTIVE",
    label: "Active",
  },
  {
    value: "ENDED",
    label: "Ended",
  },
  {
    value: "CANCELLED",
    label: "Cancelled",
  },
];

function AdminAuctionsPage() {
  const currentTime = useCurrentTime();
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("ALL");

  const [page, setPage] =
    useState(0);

  const [
    actionErrorMessage,
    setActionErrorMessage,
  ] = useState("");

  const [
    successMessage,
    setSuccessMessage,
  ] = useState("");

  /* ========================================
     Queries and Mutations
     ======================================== */

  const auctionsQuery =
    useAdminAuctionsQuery({
      page,
      size: PAGE_SIZE,
      status: statusFilter,
    });

  const cancelMutation =
    useCancelAuctionMutation();

  const deleteMutation =
    useDeleteAuctionMutation();

  const auctions =
    auctionsQuery.data?.content ?? [];

  const totalPages =
    auctionsQuery.data?.totalPages ?? 0;

  const totalElements =
    auctionsQuery.data?.totalElements ?? 0;

  const actionPending =
    cancelMutation.isPending ||
    deleteMutation.isPending;

  const queryErrorMessage =
    auctionsQuery.isError
      ? getApiErrorMessage(
          auctionsQuery.error,
          "Unable to load auctions.",
        )
      : "";

  const hasBlockingError =
    auctionsQuery.isError &&
    auctions.length === 0;

  /* ========================================
     Filter Actions
     ======================================== */

  function handleStatusChange(
    value: StatusFilter,
  ) {
    setStatusFilter(value);
    setPage(0);

    setActionErrorMessage("");
    setSuccessMessage("");
  }

  function handlePageChange(
    nextPage: number,
  ) {
    setActionErrorMessage("");
    setSuccessMessage("");

    setPage(nextPage);
  }

  /* ========================================
     Existing Auction Eligibility Rules
     ======================================== */
 
    function isEditable(
      auction: AuctionSummary,
    ): boolean {
      if (auction.status === "DRAFT") {
        return true;
      }

      return (
        auction.status === "SCHEDULED" &&
        new Date(
          auction.startTime,
        ).getTime() > currentTime
      );
    }

    function isCancellable(
      auction: AuctionSummary,
    ): boolean {
      const cancellableStatus =
        auction.status === "SCHEDULED" ||
        auction.status === "ACTIVE";

      const hasNotEnded =
        new Date(
          auction.endTime,
        ).getTime() > currentTime;

      return (
        cancellableStatus &&
        hasNotEnded
      );
    }


  /* ========================================
     Cancel Auction
     ======================================== */

  async function handleCancel(
    auction: AuctionSummary,
  ) {
    if (actionPending) {
      return;
    }

    const confirmed = window.confirm(
      `Cancel "${auction.title}"?\n\nExisting bids will remain, but no additional bids will be accepted.`,
    );

    if (!confirmed) {
      return;
    }

    setActionErrorMessage("");
    setSuccessMessage("");

    try {
      await cancelMutation.mutateAsync(
        auction.id,
      );

      setSuccessMessage(
        `"${auction.title}" was cancelled.`,
      );
    } catch (error) {
      setActionErrorMessage(
        getApiErrorMessage(
          error,
          "Unable to cancel this auction.",
        ),
      );
    }
  }

  /* ========================================
     Delete Auction
     ======================================== */

  async function handleDelete(
    auction: AuctionSummary,
  ) {
    if (actionPending) {
      return;
    }

    const confirmed = window.confirm(
      `Delete "${auction.title}"? This cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    setActionErrorMessage("");
    setSuccessMessage("");

    try {
      await deleteMutation.mutateAsync(
        auction.id,
      );

      setSuccessMessage(
        `"${auction.title}" was deleted.`,
      );

      if (
        auctions.length === 1 &&
        page > 0
      ) {
        setPage(
          (current) =>
            current - 1,
        );
      }
    } catch (error) {
      setActionErrorMessage(
        getApiErrorMessage(
          error,
          "Unable to delete this auction.",
        ),
      );
    }
  }

  const selectedStatusLabel =
    STATUS_OPTIONS.find(
      (option) =>
        option.value === statusFilter,
    )?.label ?? "All statuses";

  /* ========================================
     Page Layout
     ======================================== */

  return (
    <AdminLayout>
      <section className="admin-auctions-page">

        {/* Page Header */}

        <header className="admin-auctions-header">
          <div>
            <p className="admin-auctions-eyebrow">
              Administration
            </p>

            <h1>Auctions.</h1>

            <p className="admin-auctions-description">
              Create, review and manage
              auctions across your marketplace.
            </p>
          </div>

          <Link
            className="admin-auctions-primary-button"
            to="/admin/auctions/new"
          >
            <Plus
              size={19}
              strokeWidth={2}
              aria-hidden="true"
            />

            Create auction
          </Link>
        </header>

        {/* Action Feedback */}

        <ErrorMessage
          message={
            actionErrorMessage ||
            (
              hasBlockingError
                ? ""
                : queryErrorMessage
            )
          }
          className="admin-auctions-message admin-auctions-error"
        />

        <SuccessMessage
          message={successMessage}
          className="admin-auctions-message admin-auctions-success"
        />

        {/* =================================
            Management Toolbar
            ================================= */}

        <div className="admin-auctions-toolbar">
          <div className="admin-auctions-toolbar-info">
            <span className="admin-auctions-toolbar-icon">
              <Layers
                size={23}
                strokeWidth={1.7}
                aria-hidden="true"
              />
            </span>

            <div>
              <h2>
                {statusFilter === "ALL"
                  ? "All auctions"
                  : `${selectedStatusLabel} auctions`}
              </h2>

              <p aria-live="polite">
                {auctionsQuery.isPending
                  ? "Loading auctions..."
                  : hasBlockingError
                    ? "Unable to load auctions"
                    : auctionsQuery.isPlaceholderData
                      ? "Updating auctions..."
                      : `${totalElements} auction${
                          totalElements === 1
                            ? ""
                            : "s"
                        } found`}
              </p>
            </div>
          </div>

          <div className="admin-auctions-toolbar-actions">

            {/* Status Filter */}

            <div className="admin-auctions-filter">
              <label
                className="sr-only"
                htmlFor="admin-auction-status"
              >
                Filter auctions by status
              </label>

              <ListFilter
                className="admin-auctions-filter-icon"
                size={18}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              <select
                id="admin-auction-status"
                value={statusFilter}
                disabled={
                  auctionsQuery.isFetching ||
                  actionPending
                }
                onChange={(event) =>
                  handleStatusChange(
                    event.target.value as StatusFilter,
                  )
                }
              >
                {STATUS_OPTIONS.map(
                  (option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ),
                )}
              </select>

              <ChevronDown
                className="admin-auctions-select-arrow"
                size={16}
                aria-hidden="true"
              />
            </div>

            {/* Reset Filter */}

            {statusFilter !== "ALL" && (
              <button
                className="admin-auctions-icon-button"
                type="button"
                title="Reset filter"
                aria-label="Reset status filter"
                disabled={
                  auctionsQuery.isFetching ||
                  actionPending
                }
                onClick={() =>
                  handleStatusChange("ALL")
                }
              >
                <RotateCcw
                  size={18}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </button>
            )}

            {/* Refresh */}

            <button
              className="admin-auctions-icon-button"
              type="button"
              title="Refresh auctions"
              aria-label="Refresh auctions"
              disabled={
                auctionsQuery.isFetching ||
                actionPending
              }
              onClick={() => {
                void auctionsQuery.refetch();
              }}
            >
              <RefreshCw
                size={18}
                strokeWidth={1.8}
                className={
                  auctionsQuery.isFetching
                    ? "admin-auctions-spinner"
                    : undefined
                }
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* =================================
            Auction Results
            ================================= */}

        <section
          className="admin-auctions-results"
          aria-label="Auction management results"
          aria-busy={auctionsQuery.isFetching}
        >

          {/* Loading State */}

          {auctionsQuery.isPending ? (
            <div
              className="admin-auction-grid"
              aria-hidden="true"
            >
              {Array.from(
                { length: 6 },
                (_, index) => (
                  <AdminAuctionSkeleton
                    key={index}
                  />
                ),
              )}
            </div>

          /* Error State */

          ) : hasBlockingError ? (
            <div className="admin-auctions-state">
              <span className="admin-auctions-state-icon admin-auctions-state-icon-error">
                <CircleAlert
                  size={32}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
              </span>

              <h2>Auctions unavailable</h2>

              <p role="alert">
                {queryErrorMessage ||
                  "The auction list could not be loaded."}
              </p>

              <button
                className="admin-auctions-primary-button"
                type="button"
                disabled={
                  auctionsQuery.isFetching
                }
                onClick={() => {
                  void auctionsQuery.refetch();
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

          ) : auctions.length === 0 ? (
            <div className="admin-auctions-state">
              <span className="admin-auctions-state-icon">
                <PackageOpen
                  size={34}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              </span>

              <h2>
                {statusFilter !== "ALL"
                  ? "No matching auctions"
                  : totalElements > 0
                    ? "No auctions on this page"
                    : "No auctions yet"}
              </h2>

              <p>
                {statusFilter !== "ALL"
                  ? "No auctions match the selected status on this page."
                  : totalElements > 0
                    ? "Return to the first page to see available auctions."
                    : "Create your first auction to start building your marketplace."}
              </p>

              {statusFilter !== "ALL" ? (
                <button
                  className="admin-auctions-primary-button"
                  type="button"
                  disabled={actionPending}
                  onClick={() =>
                    handleStatusChange("ALL")
                  }
                >
                  <RotateCcw
                    size={17}
                    aria-hidden="true"
                  />

                  Reset filter
                </button>
              ) : totalElements > 0 ? (
                <button
                  className="admin-auctions-primary-button"
                  type="button"
                  onClick={() => setPage(0)}
                >
                  Return to first page
                </button>
              ) : (
                <Link
                  className="admin-auctions-primary-button"
                  to="/admin/auctions/new"
                >
                  <Plus
                    size={18}
                    aria-hidden="true"
                  />

                  Create auction
                </Link>
              )}
            </div>

          /* Auction Grid */

          ) : (
            <div
              className={`admin-auction-grid ${
                auctionsQuery.isPlaceholderData
                  ? "admin-auction-grid-updating"
                  : ""
              }`}
            >
              {auctions.map((auction) => {
                const deleting =
                  deleteMutation.isPending &&
                  deleteMutation.variables ===
                    auction.id;

                const cancelling =
                  cancelMutation.isPending &&
                  cancelMutation.variables ===
                    auction.id;

                const actionsDisabled =
                  actionPending ||
                  auctionsQuery.isPlaceholderData;

                return (
                  <AdminAuctionCard
                    key={auction.id}
                    auction={auction}
                    editable={isEditable(auction)}
                    cancellable={isCancellable(auction)}
                    deleting={deleting}
                    cancelling={cancelling}
                    onDelete={(selectedAuction) => {
                      if (!actionsDisabled) {
                        void handleDelete(
                          selectedAuction,
                        );
                      }
                    }}
                    onCancel={(selectedAuction) => {
                      if (!actionsDisabled) {
                        void handleCancel(
                          selectedAuction,
                        );
                      }
                    }}
                  />
                );
              })}
            </div>
          )}

          {/* Pagination */}

          <Pagination
            page={page}
            totalPages={totalPages}
            loading={
              auctionsQuery.isFetching ||
              actionPending
            }
            onPageChange={handlePageChange}
          />
        </section>
      </section>
    </AdminLayout>
  );
}

/* ========================================
   Auction Loading Skeleton
   ======================================== */

function AdminAuctionSkeleton() {
  return (
    <article className="admin-auction-card admin-auction-skeleton">
      <div className="admin-auction-card-top">
        <div className="admin-skeleton-image admin-skeleton-shimmer" />

        <div className="admin-skeleton-heading">
          <div className="admin-skeleton-status admin-skeleton-shimmer" />

          <div className="admin-skeleton-title admin-skeleton-shimmer" />

          <div className="admin-skeleton-price admin-skeleton-shimmer" />
        </div>
      </div>

      <div className="admin-skeleton-line admin-skeleton-shimmer" />

      <div className="admin-skeleton-line admin-skeleton-shimmer" />

      <div className="admin-skeleton-actions">
        {Array.from(
          { length: 3 },
          (_, index) => (
            <div
              key={index}
              className="admin-skeleton-button admin-skeleton-shimmer"
            />
          ),
        )}
      </div>
    </article>
  );
}

export default AdminAuctionsPage;
