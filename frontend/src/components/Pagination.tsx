
import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import "./Pagination.css";

interface PaginationProps {
  page: number;
  totalPages: number;
  loading?: boolean;
  onPageChange: (page: number) => void;
}

function Pagination({
  page,
  totalPages,
  loading = false,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      className="pagination"
      aria-label="Pagination"
      aria-busy={loading}
    >
      <button
        type="button"
        aria-label="Previous page"
        disabled={loading || page === 0}
        onClick={() =>
          onPageChange(
            Math.max(page - 1, 0),
          )
        }
      >
        <ChevronLeft
          size={17}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        Previous
      </button>

      <span aria-live="polite">
        Page <strong>{page + 1}</strong> of{" "}
        <strong>{totalPages}</strong>
      </span>

      <button
        type="button"
        aria-label="Next page"
        disabled={
          loading ||
          page >= totalPages - 1
        }
        onClick={() =>
          onPageChange(
            Math.min(
              page + 1,
              totalPages - 1,
            ),
          )
        }
      >
        Next

        <ChevronRight
          size={17}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </button>
    </nav>
  );
}

export default Pagination;
