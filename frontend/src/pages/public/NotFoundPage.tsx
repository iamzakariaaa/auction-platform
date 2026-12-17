import { Link } from "react-router-dom";

import {
  ArrowLeft,
  Search,
  LayoutGrid,
} from "lucide-react";

import "./NotFoundPage.css";

function NotFoundPage() {
  return (
    <section className="not-found-page">
      <div
        className="not-found-icon"
        aria-hidden="true"
      >
        <Search
          size={38}
          strokeWidth={1.6}
        />
      </div>

      <span className="not-found-code">
        404
      </span>

      <h1>Page not found.</h1>

      <p>
        The page you're looking for may
        have been moved, removed, or
        never existed.
      </p>

      <div className="not-found-actions">
        <Link
          className="not-found-primary"
          to="/"
        >
          <LayoutGrid
            size={18}
            aria-hidden="true"
          />

          Browse auctions
        </Link>

        <Link
          className="not-found-secondary"
          to="/"
        >
          <ArrowLeft
            size={18}
            aria-hidden="true"
          />

          Back to home
        </Link>
      </div>
    </section>
  );
}

export default NotFoundPage;
