import type {
  SyntheticEvent,
} from "react";

import {
  Link,
  useLocation,
} from "react-router-dom";

import {
  Gavel,
  LogIn,
  LockKeyhole,
  Info,
  LoaderCircle,
  ArrowRight,
  CircleAlert,
  CircleCheck,
} from "lucide-react";

import {
  formatMoney,
} from "../utils/formats";

interface BidSectionProps {
  authenticated: boolean;
  canBid: boolean;

  bidAmount: string;
  minimumNextBid: number;

  submittingBid: boolean;

  errorMessage: string;
  successMessage: string;

  onBidAmountChange: (
    value: string,
  ) => void;

  onSubmit: (
    event: SyntheticEvent<
      HTMLFormElement,
      SubmitEvent
    >,
  ) => void;
}

function BidSection({
  authenticated,
  canBid,
  bidAmount,
  minimumNextBid,
  submittingBid,
  errorMessage,
  successMessage,
  onBidAmountChange,
  onSubmit,
}: BidSectionProps) {

  const location = useLocation();

  const returnLocation =
    location.pathname +
    location.search +
    location.hash;

  const authState = {
    from: returnLocation,
  };

  return (
    <section
      className="bid-section"
      aria-labelledby="bid-section-heading"
    >
      <div className="bid-section-heading">
        <Gavel
          size={19}
          strokeWidth={1.9}
          aria-hidden="true"
        />

        <h2 id="bid-section-heading">
          Place your bid
        </h2>
      </div>

      {/* Guest State */}

      {!authenticated ? (
        <div className="bid-auth-state">
          <p>
            Sign in to your account to
            participate in this auction.
          </p>

          <Link
            className="bid-primary-button"
            to="/login"
            state={authState}
          >
            <LogIn
              size={18}
              strokeWidth={1.9}
              aria-hidden="true"
            />

            <span>Sign in to bid</span>

            <ArrowRight
              className="bid-button-trailing-icon"
              size={17}
              aria-hidden="true"
            />
          </Link>

          <p className="bid-register-prompt">
            Don't have an account?{" "}
            <Link
              to="/register"
              state={authState}
            >
              Create one
            </Link>
          </p>
        </div>

      /* Bidding Unavailable */

      ) : !canBid ? (
        <div className="bid-unavailable-state">
          <LockKeyhole
            size={23}
            strokeWidth={1.7}
            aria-hidden="true"
          />

          <div>
            <strong>
              Bidding unavailable
            </strong>

            <p>
              This auction is not currently
              accepting bids.
            </p>
          </div>
        </div>

      /* Bid Form */

      ) : (
        <form
          className="bid-form"
          onSubmit={onSubmit}
        >
          <div className="bid-input-label">
            <label htmlFor="bidAmount">
              Your bid amount
            </label>

            <button
              className="bid-minimum-button"
              type="button"
              disabled={submittingBid}
              onClick={() =>
                onBidAmountChange(
                  minimumNextBid.toFixed(2),
                )
              }
            >
              Use minimum
            </button>
          </div>

          <div className="bid-input-wrapper">
            <input
              id="bidAmount"
              type="number"
              min={minimumNextBid.toFixed(2)}
              step="0.01"
              inputMode="decimal"
              value={bidAmount}
              placeholder={minimumNextBid.toFixed(2)}
              disabled={submittingBid}
              aria-describedby="minimum-bid-description"
              onChange={(event) =>
                onBidAmountChange(
                  event.target.value,
                )
              }
              required
            />

            <span className="bid-input-currency">
              MAD
            </span>
          </div>

          <div
            id="minimum-bid-description"
            className="minimum-bid"
          >
            <Info
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span>
              Minimum next bid:{" "}

              <strong>
                {formatMoney(minimumNextBid)}
              </strong>
            </span>
          </div>

          <button
            className="bid-primary-button"
            type="submit"
            disabled={submittingBid}
          >
            {submittingBid ? (
              <LoaderCircle
                className="bid-spinner"
                size={19}
                aria-hidden="true"
              />
            ) : (
              <Gavel
                size={19}
                strokeWidth={1.9}
                aria-hidden="true"
              />
            )}

            <span>
              {submittingBid
                ? "Placing your bid..."
                : "Place bid"}
            </span>
          </button>
        </form>
      )}

      {/* Error Feedback */}

      {errorMessage && (
        <div
          className="bid-feedback bid-feedback-error"
          role="alert"
        >
          <CircleAlert
            size={19}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <p>{errorMessage}</p>
        </div>
      )}

      {/* Success Feedback */}

      {successMessage && (
        <div
          className="bid-feedback bid-feedback-success"
          role="status"
        >
          <CircleCheck
            size={19}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <p>{successMessage}</p>
        </div>
      )}
    </section>
  );
}

export default BidSection;
