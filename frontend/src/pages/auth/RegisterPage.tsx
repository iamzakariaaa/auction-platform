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
  History,
  Mail,
  UserRound,
  UserRoundPlus,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  LoaderCircle,
  CircleAlert,
  Info,
} from "lucide-react";

import {
  register as registerUser,
} from "../../api/authApi";

import {
  getApiErrorMessage,
} from "../../api/getApiErrorMessage";

import useAuth from "../../hooks/useAuth";

import {
  registerSchema,
  type RegisterFormValues,
} from "../../schemas/authSchemas";

import "./AuthPage.css";

interface LocationState {
  from?: string;
}

function RegisterPage() {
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

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const {
    register,
    handleSubmit,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),

    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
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
     Registration
     ======================================== */

  const onSubmit = handleSubmit(
    async (values) => {
      setServerErrorMessage("");

      try {
        const response = await registerUser({
          firstName: values.firstName.trim(),

          lastName: values.lastName.trim(),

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
            "Registration failed. Please check your information.",
          ),
        );
      }
    },
  );

  return (
    <section className="auth-page auth-page-register">
      <div className="auth-layout auth-layout-register">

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
              JOIN THE MARKETPLACE
            </span>

            <h2>
              Great finds
              <br />
              start here.
            </h2>

            <p>
              Create your account and
              discover a new way to shop.
              Find something you love
              and make your next bid count.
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
                    Explore available auctions
                  </strong>

                  <p>
                    Discover something new.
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
                    Place your first bid
                  </strong>

                  <p>
                    Join auctions in real time.
                  </p>
                </div>
              </div>

              <div className="auth-feature">
                <span className="auth-feature-icon">
                  <History
                    size={20}
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                </span>

                <div>
                  <strong>
                    Track your auction activity
                  </strong>

                  <p>
                    View your bids and won auctions.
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
            Registration Form Panel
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

          <div className="form-card register-card">

            {/* Form Header */}

            <header className="form-header">
              <div className="auth-form-icon">
                <UserRoundPlus
                  size={26}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </div>

              <h1>Create an account.</h1>

              <p className="form-description">
                Start your auction experience today.
              </p>
            </header>

            {/* Registration Form */}

            <form
              onSubmit={onSubmit}
              noValidate
            >

              {/* First and Last Name */}

              <div className="form-row">

                {/* First Name */}

                <div className="form-field">
                  <label htmlFor="firstName">
                    First name
                  </label>

                  <div className="auth-input-wrapper">
                    <UserRound
                      className="auth-input-icon"
                      size={19}
                      strokeWidth={1.7}
                      aria-hidden="true"
                    />

                    <input
                      id="firstName"
                      type="text"
                      autoComplete="given-name"
                      placeholder="First name"
                      aria-invalid={!!errors.firstName}
                      aria-describedby={
                        errors.firstName
                          ? "first-name-error"
                          : undefined
                      }
                      disabled={isSubmitting}
                      {...register("firstName")}
                    />
                  </div>

                  {errors.firstName && (
                    <p
                      id="first-name-error"
                      className="auth-field-error"
                      role="alert"
                    >
                      {errors.firstName.message}
                    </p>
                  )}
                </div>

                {/* Last Name */}

                <div className="form-field">
                  <label htmlFor="lastName">
                    Last name
                  </label>

                  <div className="auth-input-wrapper">
                    <UserRound
                      className="auth-input-icon"
                      size={19}
                      strokeWidth={1.7}
                      aria-hidden="true"
                    />

                    <input
                      id="lastName"
                      type="text"
                      autoComplete="family-name"
                      placeholder="Last name"
                      aria-invalid={!!errors.lastName}
                      aria-describedby={
                        errors.lastName
                          ? "last-name-error"
                          : undefined
                      }
                      disabled={isSubmitting}
                      {...register("lastName")}
                    />
                  </div>

                  {errors.lastName && (
                    <p
                      id="last-name-error"
                      className="auth-field-error"
                      role="alert"
                    >
                      {errors.lastName.message}
                    </p>
                  )}
                </div>

              </div>

              {/* Email Address */}

              <div className="form-field">
                <label htmlFor="register-email">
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
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    aria-invalid={!!errors.email}
                    aria-describedby={
                      errors.email
                        ? "register-email-error"
                        : undefined
                    }
                    disabled={isSubmitting}
                    {...register("email")}
                  />
                </div>

                {errors.email && (
                  <p
                    id="register-email-error"
                    className="auth-field-error"
                    role="alert"
                  >
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Password */}

              <div className="form-field">
                <label htmlFor="register-password">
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
                    id="register-password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    autoComplete="new-password"
                    placeholder="Create a password"
                    aria-invalid={!!errors.password}
                    aria-describedby={
                      errors.password
                        ? "register-password-help register-password-error"
                        : "register-password-help"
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
                    aria-controls="register-password"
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

                {/* Password Requirements */}

                <p
                  id="register-password-help"
                  className="field-help"
                >
                  <Info
                    size={14}
                    aria-hidden="true"
                  />

                  Use between 8 and 100 characters.
                </p>

                {errors.password && (
                  <p
                    id="register-password-error"
                    className="auth-field-error"
                    role="alert"
                  >
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Confirm Password */}

              <div className="form-field">
                <label htmlFor="confirmPassword">
                  Confirm password
                </label>

                <div className="auth-input-wrapper auth-password-wrapper">
                  <LockKeyhole
                    className="auth-input-icon"
                    size={19}
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />

                  <input
                    id="confirmPassword"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    autoComplete="new-password"
                    placeholder="Repeat your password"
                    aria-invalid={
                      !!errors.confirmPassword
                    }
                    aria-describedby={
                      errors.confirmPassword
                        ? "confirm-password-error"
                        : undefined
                    }
                    disabled={isSubmitting}
                    {...register("confirmPassword")}
                  />

                  <button
                    type="button"
                    className="auth-password-toggle"
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirmed password"
                        : "Show confirmed password"
                    }
                    aria-controls="confirmPassword"
                    disabled={isSubmitting}
                    onClick={() =>
                      setShowConfirmPassword(
                        (current) => !current,
                      )
                    }
                  >
                    {showConfirmPassword ? (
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

                {errors.confirmPassword && (
                  <p
                    id="confirm-password-error"
                    className="auth-field-error"
                    role="alert"
                  >
                    {errors.confirmPassword.message}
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

                    <span>Creating account...</span>
                  </>
                ) : (
                  <>
                    <span>Create account</span>

                    <ArrowRight
                      size={19}
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>
            </form>

            {/* Login Link */}

            <p className="form-footer">
              Already have an account?{" "}

              <Link
                to="/login"
                state={locationState}
              >
                Sign in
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

export default RegisterPage;
