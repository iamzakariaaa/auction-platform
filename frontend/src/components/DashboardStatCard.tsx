import { Link } from "react-router-dom";

import {
  Layers,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";

type DashboardStatTone =
  | "primary"
  | "success"
  | "info"
  | "neutral"
  | "danger";

interface DashboardStatCardProps {
  label: string;
  value: number;
  linkLabel: string;
  to: string;

  icon?: LucideIcon;
  tone?: DashboardStatTone;
}

function DashboardStatCard({
  label,
  value,
  linkLabel,
  to,
  icon: Icon = Layers,
  tone = "primary",
}: DashboardStatCardProps) {
  return (
    <article className="dashboard-stat-card">
      <div className="dashboard-stat-top">
        <span
          className={`dashboard-stat-icon dashboard-stat-icon-${tone}`}
        >
          <Icon
            size={22}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </span>

        <ArrowUpRight
          className="dashboard-stat-decoration"
          size={17}
          strokeWidth={1.7}
          aria-hidden="true"
        />
      </div>

      <div className="dashboard-stat-content">
        <span className="dashboard-stat-label">
          {label}
        </span>

        <strong className="dashboard-stat-value">
          {value.toLocaleString()}
        </strong>
      </div>

      <Link
        className="dashboard-stat-link"
        to={to}
      >
        <span>{linkLabel}</span>

        <ArrowUpRight
          size={14}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </Link>
    </article>
  );
}

export default DashboardStatCard;
