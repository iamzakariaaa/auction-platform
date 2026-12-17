import { Link } from "react-router-dom";

import {
  Layers,
  Radio,
  CalendarDays,
  CircleCheck,
  CircleX,
  Plus,
  ArrowUpRight,
  RefreshCw,
  CircleAlert,
  LayoutList,
} from "lucide-react";

import {
  getApiErrorMessage,
} from "../../../api/getApiErrorMessage";

import DashboardStatCard from
  "../../../components/DashboardStatCard";

import RecentAuctionsTable from
  "../../../components/RecentAuctionsTable";

import AdminLayout from
  "../../../layouts/AdminLayout";

import useAdminDashboardQuery from
  "../../../hooks/queries/useAdminDashboardQuery";

import type {
  AdminDashboardResponse,
} from "../../../types/auction";

import "./AdminDashboardPage.css";

function AdminDashboardPage() {
  const dashboardQuery =
    useAdminDashboardQuery();

  const dashboard =
    dashboardQuery.data;

  return (
    <AdminLayout>
      <section className="admin-dashboard-page">
        {/* =================================
            Dashboard Header
            ================================= */}

        <header className="dashboard-header">
          <div>
            <p className="dashboard-eyebrow">
              Administration overview
            </p>

            <h1>Dashboard.</h1>

            <p className="dashboard-description">
              Monitor auction activity and manage
              your marketplace.
            </p>
          </div>

          <div className="dashboard-header-actions">
            <Link
              className="dashboard-secondary-link"
              to="/admin/auctions"
            >
              <LayoutList
                size={18}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              Manage auctions
            </Link>

            <Link
              className="dashboard-primary-link"
              to="/admin/auctions/new"
            >
              <Plus
                size={19}
                strokeWidth={2}
                aria-hidden="true"
              />

              Create auction
            </Link>
          </div>
        </header>

        {/* =================================
            Loading State
            ================================= */}

        {dashboardQuery.isPending ? (
          <DashboardSkeleton />

        /* Error State */

        ) : !dashboard ? (
          <div className="dashboard-error-state">
            <span className="dashboard-error-icon">
              <CircleAlert
                size={32}
                strokeWidth={1.7}
                aria-hidden="true"
              />
            </span>

            <h2>Unable to load dashboard</h2>

            <p role="alert">
              {dashboardQuery.isError
                ? getApiErrorMessage(
                    dashboardQuery.error,
                    "Something went wrong.",
                  )
                : "Dashboard could not be loaded."}
            </p>

            <button
              className="dashboard-primary-link"
              type="button"
              disabled={dashboardQuery.isFetching}
              onClick={() => {
                void dashboardQuery.refetch();
              }}
            >
              <RefreshCw
                size={17}
                aria-hidden="true"
              />

              Try again
            </button>
          </div>
        ) : (
          <>
            {/* Refresh Warning */}

            {dashboardQuery.isError && (
              <div
                className="dashboard-warning"
                role="alert"
              >
                <CircleAlert
                  size={18}
                  aria-hidden="true"
                />

                <span>
                  Unable to refresh the dashboard.
                  Showing the last available data.
                </span>
              </div>
            )}

            {/* =================================
                Statistics Header
                ================================= */}

            <div className="dashboard-overview-heading">
              <div>
                <h2>Auction overview</h2>

                <p>
                  Current auction statistics
                  across the platform.
                </p>
              </div>

              <button
                className="dashboard-refresh-button"
                type="button"
                disabled={dashboardQuery.isFetching}
                onClick={() => {
                  void dashboardQuery.refetch();
                }}
              >
                <RefreshCw
                  size={16}
                  strokeWidth={1.8}
                  className={
                    dashboardQuery.isFetching
                      ? "dashboard-spinner"
                      : undefined
                  }
                  aria-hidden="true"
                />

                <span>
                  {dashboardQuery.isFetching
                    ? "Refreshing..."
                    : "Refresh"}
                </span>
              </button>
            </div>

            {/* =================================
                Statistics Cards
                ================================= */}

            <section
              className="dashboard-stat-grid"
              aria-label="Auction statistics"
              aria-busy={dashboardQuery.isFetching}
            >
              <DashboardStatCard
                label="Total auctions"
                value={dashboard.totalAuctions}
                icon={Layers}
                tone="primary"
                linkLabel="Manage auctions"
                to="/admin/auctions"
              />

              <DashboardStatCard
                label="Active"
                value={dashboard.activeAuctions}
                icon={Radio}
                tone="success"
                linkLabel="Manage auctions"
                to="/admin/auctions"
              />

              <DashboardStatCard
                label="Scheduled"
                value={dashboard.scheduledAuctions}
                icon={CalendarDays}
                tone="info"
                linkLabel="Manage auctions"
                to="/admin/auctions"
              />

              <DashboardStatCard
                label="Ended"
                value={dashboard.endedAuctions}
                icon={CircleCheck}
                tone="neutral"
                linkLabel="Manage auctions"
                to="/admin/auctions"
              />

              <DashboardStatCard
                label="Cancelled"
                value={dashboard.cancelledAuctions}
                icon={CircleX}
                tone="danger"
                linkLabel="Manage auctions"
                to="/admin/auctions"
              />
            </section>

            {/* =================================
                Auction Status Distribution
                ================================= */}

            <AuctionDistribution
              dashboard={dashboard}
            />

            {/* =================================
                Recent Auctions
                ================================= */}

            <section className="dashboard-recent-card">
              <div className="dashboard-section-heading">
                <div>
                  <h2>Recent auctions</h2>

                  <p>
                    The latest auctions added
                    to the marketplace.
                  </p>
                </div>

                <Link
                  className="dashboard-view-all-link"
                  to="/admin/auctions"
                >
                  View all auctions

                  <ArrowUpRight
                    size={17}
                    aria-hidden="true"
                  />
                </Link>
              </div>

              <RecentAuctionsTable
                auctions={dashboard.recentAuctions}
              />
            </section>
          </>
        )}
      </section>
    </AdminLayout>
  );
}

/* ========================================
   Auction Distribution
   ======================================== */

interface AuctionDistributionProps {
  dashboard: AdminDashboardResponse;
}

function AuctionDistribution({
  dashboard,
}: AuctionDistributionProps) {
  const otherAuctions = Math.max(
    0,
    dashboard.totalAuctions -
      dashboard.activeAuctions -
      dashboard.scheduledAuctions -
      dashboard.endedAuctions -
      dashboard.cancelledAuctions,
  );

  const segments = [
    {
      label: "Active",
      value: dashboard.activeAuctions,
      color: "#22c55e",
    },
    {
      label: "Scheduled",
      value: dashboard.scheduledAuctions,
      color: "#6366f1",
    },
    {
      label: "Ended",
      value: dashboard.endedAuctions,
      color: "#94a3b8",
    },
    {
      label: "Cancelled",
      value: dashboard.cancelledAuctions,
      color: "#ef4444",
    },
    {
      label: "Other",
      value: otherAuctions,
      color: "#cbd5e1",
    },
  ];

  const total = segments.reduce(
    (sum, segment) =>
      sum + segment.value,
    0,
  );

  return (
    <section className="dashboard-distribution">
      <div className="dashboard-distribution-heading">
        <div>
          <h2>Auction distribution</h2>

          <p>
            Breakdown by auction status.
          </p>
        </div>

        <span className="dashboard-distribution-total">
          {dashboard.totalAuctions} total
        </span>
      </div>

      {/* Distribution Bar */}

      <div
        className="dashboard-distribution-track"
        aria-hidden="true"
      >
        {total > 0 &&
          segments
            .filter(
              (segment) => segment.value > 0,
            )
            .map((segment) => (
              <div
                key={segment.label}
                className="dashboard-distribution-segment"
                style={{
                  flexGrow: segment.value,
                  backgroundColor: segment.color,
                }}
                title={`${segment.label}: ${segment.value}`}
              />
            ))}
      </div>

      {/* Distribution Legend */}

      <div className="dashboard-distribution-legend">
        {segments
          .filter(
            (segment) =>
              segment.label !== "Other" ||
              segment.value > 0,
          )
          .map((segment) => (
            <div
              key={segment.label}
              className="dashboard-distribution-item"
            >
              <span
                className="dashboard-distribution-dot"
                style={{
                  backgroundColor:
                    segment.color,
                }}
                aria-hidden="true"
              />

              <span className="dashboard-distribution-label">
                {segment.label}
              </span>

              <strong>
                {segment.value}
              </strong>
            </div>
          ))}
      </div>
    </section>
  );
}

/* ========================================
   Loading Skeleton
   ======================================== */

function DashboardSkeleton() {
  return (
    <section
      className="dashboard-skeleton"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      <div
        className="dashboard-stat-grid"
        aria-hidden="true"
      >
        {Array.from(
          { length: 5 },
          (_, index) => (
            <div
              key={index}
              className="dashboard-stat-card"
            >
              <div className="dashboard-skeleton-icon dashboard-shimmer" />

              <div className="dashboard-skeleton-label dashboard-shimmer" />

              <div className="dashboard-skeleton-value dashboard-shimmer" />

              <div className="dashboard-skeleton-link dashboard-shimmer" />
            </div>
          ),
        )}
      </div>

      <div
        className="dashboard-distribution"
        aria-hidden="true"
      >
        <div className="dashboard-skeleton-heading dashboard-shimmer" />

        <div className="dashboard-skeleton-track dashboard-shimmer" />
      </div>

      <div
        className="dashboard-recent-card"
        aria-hidden="true"
      >
        <div className="dashboard-skeleton-heading dashboard-shimmer" />

        {Array.from(
          { length: 5 },
          (_, index) => (
            <div
              key={index}
              className="dashboard-skeleton-row dashboard-shimmer"
            />
          ),
        )}
      </div>
    </section>
  );
}

export default AdminDashboardPage;
