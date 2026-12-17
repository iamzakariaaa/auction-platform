import {
  useEffect,
  useState,
} from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  Gavel,
  LayoutGrid,
  Trophy,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  LogIn,
  LoaderCircle,
  CircleAlert,
} from "lucide-react";

import { login } from "../../api/authApi";

import {
  getApiErrorMessage,
} from "../../api/getApiErrorMessage";

import useAuth from "../../hooks/useAuth";

import {
  loginSchema,
  type LoginFormValues,
} from "../../schemas/authSchemas";

import "./AuthPage.css";

interface LocationState {
  from?: string;
}

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    authenticated,
    loading,
    startSession,
  } = useAuth();

  const [serverErrorMessage, setServerErrorMessage] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const {
    register,
    handleSubmit,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),

    defaultValues: {
      email: "",
      password: "",
    },

    mode: "onSubmit",
  });

  const locationState =
    location.state as LocationState | null;

  const destination = getSafeDestination(
    locationState?.from,
  );

  useEffect(() => {
    if (!loading && authenticated) {
      navigate(destination, {
        replace: true,
      });
    }
  }, [
    authenticated,
    destination,
    loading,
    navigate,
  ]);

  /* ========================================
     Authentication
     ======================================== */

  const onSubmit = handleSubmit(
    async (values) => {
      setServerErrorMessage("");

      try {
        const response = await login({
          email: values.email
            .trim()
            .toLowerCase(),

          password: values.password,
        });

        await startSession({
          accessToken: response.accessToken,
          expiresIn: response.expiresIn,
          user: response.user,
        });

        navigate(destination, {
          replace: true,
        });
      } catch (error) {
        setServerErrorMessage(
          getApiErrorMessage(
            error,
            "Login failed. Please check your credentials.",
          ),
        );
      }
    },
  );

  return (
    <section className="auth-page">
      <div className="auth-layout">

        {/* =================================
            Brand Panel
            ================================= */}

        <aside className="auth-brand-panel">

          {/* Desktop Back Navigation */}

          <Link
            className="auth-back-link"
            to="/"
          >
            <ArrowLeft
              size={18}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span>Back to auctions</span>
          </Link>

          {/* Brand Identity */}

          <div className="auth-brand">
            <span className="auth-brand-icon">
              <Gavel
                size={25}
                strokeWidth={2}
                aria-hidden="true"
              />
            </span>

            <span>AuctionPlatform</span>
          </div>

          {/* Brand Introduction */}

          <div className="auth-brand-content">
            <span className="auth-brand-eyebrow">
              THE MARKETPLACE
            </span>

            <h2>
              Your next great
              <br />
              find awaits.
            </h2>

            <p>
              Discover unique items,
              participate in auctions
              and track your bids —
              all in one place.
            </p>

            <div className="auth-feature-list">

              <div className="auth-feature">
                <span className="auth-feature-icon">
                  <LayoutGrid
                    size={20}
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                </span>

                <div>
                  <strong>
                    Discover unique items
                  </strong>

                  <p>
                    Explore available auctions.
                  </p>
                </div>
              </div>

              <div className="auth-feature">
                <span className="auth-feature-icon">
                  <Gavel
                    size={20}
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                </span>

                <div>
                  <strong>
                    Participate in live auctions
                  </strong>

                  <p>
                    Place bids in real time.
                  </p>
                </div>
              </div>

              <div className="auth-feature">
                <span className="auth-feature-icon">
                  <Trophy
                    size={20}
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                </span>

                <div>
                  <strong>
                    Track your winning bids
                  </strong>

                  <p>
                    Manage your auction activity.
                  </p>
                </div>
              </div>

            </div>
          </div>

          {/* Brand Footer */}

          <p className="auth-brand-footer">
            Discover. Bid. Win.
          </p>
        </aside>

        {/* =================================
            Login Form Panel
            ================================= */}

        <div className="auth-form-panel">

          {/* Mobile Back Navigation */}

          <Link
            className="auth-back-link auth-mobile-back-link"
            to="/"
          >
            <ArrowLeft
              size={18}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span>Back to auctions</span>
          </Link>

          <div className="form-card">

            {/* Form Header */}

            <header className="form-header">
              <div className="auth-form-icon">
                <LogIn
                  size={26}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </div>

              <h1>Welcome back.</h1>

              <p className="form-description">
                Sign in to continue to your account.
              </p>
            </header>

            {/* Login Form */}

            <form
              onSubmit={onSubmit}
              noValidate
            >

              {/* Email Address */}

              <div className="form-field">
                <label htmlFor="login-email">
                  Email address
                </label>

                <div className="auth-input-wrapper">
                  <Mail
                    className="auth-input-icon"
                    size={19}
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />

                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    aria-invalid={!!errors.email}
                    aria-describedby={
                      errors.email
                        ? "login-email-error"
                        : undefined
                    }
                    disabled={isSubmitting}
                    {...register("email")}
                  />
                </div>

                {errors.email && (
                  <p
                    id="login-email-error"
                    className="auth-field-error"
                    role="alert"
                  >
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Password */}

              <div className="form-field">
                <label htmlFor="login-password">
                  Password
                </label>

                <div className="auth-input-wrapper auth-password-wrapper">
                  <LockKeyhole
                    className="auth-input-icon"
                    size={19}
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />

                  <input
                    id="login-password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    aria-invalid={!!errors.password}
                    aria-describedby={
                      errors.password
                        ? "login-password-error"
                        : undefined
                    }
                    disabled={isSubmitting}
                    {...register("password")}
                  />

                  <button
                    type="button"
                    className="auth-password-toggle"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    aria-controls="login-password"
                    disabled={isSubmitting}
                    onClick={() =>
                      setShowPassword(
                        (current) => !current,
                      )
                    }
                  >
                    {showPassword ? (
                      <EyeOff
                        size={19}
                        aria-hidden="true"
                      />
                    ) : (
                      <Eye
                        size={19}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </div>

                {errors.password && (
                  <p
                    id="login-password-error"
                    className="auth-field-error"
                    role="alert"
                  >
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Server Error */}

              {serverErrorMessage && (
                <div
                  className="auth-server-error"
                  role="alert"
                >
                  <CircleAlert
                    size={20}
                    aria-hidden="true"
                  />

                  <p>{serverErrorMessage}</p>
                </div>
              )}

              {/* Submit Button */}

              <button
                className="primary-form-button"
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle
                      className="auth-spinner"
                      size={19}
                      aria-hidden="true"
                    />

                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in</span>

                    <ArrowRight
                      size={19}
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>
            </form>

            {/* Registration Link */}

            <p className="form-footer">
              New to AuctionPlatform?{" "}

              <Link
                to="/register"
                state={locationState}
              >
                Create an account
              </Link>
            </p>

          </div>
        </div>
      </div>
    </section>
  );
}

/* ========================================
   Redirect Destination
   ======================================== */

function getSafeDestination(
  requestedDestination: string | undefined,
): string {
  if (
    !requestedDestination ||
    !requestedDestination.startsWith("/") ||
    requestedDestination.startsWith("//")
  ) {
    return "/";
  }

  return requestedDestination;
}

export default LoginPage;
