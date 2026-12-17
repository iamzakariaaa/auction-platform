import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  Gavel,
  LayoutGrid,
  LayoutDashboard,
  ChevronDown,
  History,
  Trophy,
  LogOut,
  ArrowUpRight,
  UserRound,
} from "lucide-react";

import useAuth from "../hooks/useAuth";

import "./MainLayout.css";

/* ========================================
   Main Layout
   ======================================== */

function MainLayout() {
  const location = useLocation();

  const {
    user,
    loading,
    authenticated,
  } = useAuth();

  const isAuthPage =
    location.pathname === "/login" ||
    location.pathname === "/register";

  if (isAuthPage) {
    return (
      <main className="auth-shell">
        <Outlet />
      </main>
    );
  }

  return (
    <div className="app-shell">
      <a
        href="#main-content"
        className="skip-link"
      >
        Skip to content
      </a>

      <header className="site-header">
        <div className="site-header-inner">

          {/* Brand */}

          <Link
            className="brand"
            to="/"
            aria-label="Auction Platform home"
          >
            <span className="brand-icon">
              <Gavel
                size={23}
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </span>

            <span className="brand-content">
              <span className="brand-name">
                Auction<span>Platform</span>
              </span>

              <span className="brand-tagline">
                Discover. Bid. Win.
              </span>
            </span>
          </Link>

          {/* Navigation */}

          <nav
            className="main-navigation"
            aria-label="Main navigation"
          >
            <NavLink
              className={({ isActive }) =>
                `navlink ${
                  isActive ? "navlink-active" : ""
                }`
              }
              to="/"
              end
            >
              <LayoutGrid
                size={17}
                strokeWidth={1.9}
                aria-hidden="true"
              />

              <span>Auctions</span>
            </NavLink>
          </nav>

          {/* Authentication */}

          <div className="header-actions">
            {loading ? (
              <div
                className="header-auth-placeholder"
                role="status"
                aria-label="Loading account"
              />
            ) : authenticated && user ? (
              <AccountMenu
                key={location.key}
                displayName={
                  `${user.firstName} ${user.lastName}`.trim()
                }
                firstName={user.firstName}
                lastName={user.lastName}
                role={user.role}
              />
            ) : (
              <div className="guest-navigation">
                <NavLink
                  className="login-navlink"
                  to="/login"
                >
                  Sign in
                </NavLink>

                <Link
                  className="register-navlink"
                  to="/register"
                >
                  <span>Get started</span>

                  <ArrowUpRight
                    size={16}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="page-container"
        tabIndex={-1}
      >
        <Outlet />
      </main>
    </div>
  );
}

/* ========================================
   Account Menu
   ======================================== */

interface AccountMenuProps {
  displayName: string;
  firstName: string;
  lastName: string;
  role: string;
}

function AccountMenu({
  displayName,
  firstName,
  lastName,
  role,
}: AccountMenuProps) {
  const navigate = useNavigate();

  const { logout } = useAuth();

  const menuRef =
    useRef<HTMLDivElement | null>(null);

  const buttonRef =
    useRef<HTMLButtonElement | null>(null);

  const [menuOpen, setMenuOpen] =
    useState(false);

  const initials = [
    firstName.trim().charAt(0),
    lastName.trim().charAt(0),
  ]
    .join("")
    .toUpperCase();

  const roleLabel =
    role === "ADMIN"
      ? "Administrator"
      : "Customer";

  /* Close on outside click or Escape */

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function handleOutsideClick(
      event: PointerEvent,
    ) {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(
          event.target,
        )
      ) {
        setMenuOpen(false);
      }
    }

    function handleEscape(
      event: KeyboardEvent,
    ) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      handleOutsideClick,
    );

    document.addEventListener(
      "keydown",
      handleEscape,
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick,
      );

      document.removeEventListener(
        "keydown",
        handleEscape,
      );
    };
  }, [menuOpen]);

  function handleLogout() {
    setMenuOpen(false);

    logout();

    navigate("/");
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div
      className="account-menu"
      ref={menuRef}
    >
      <button
        ref={buttonRef}
        type="button"
        className={`account-menu-button ${
          menuOpen
            ? "account-menu-button-active"
            : ""
        }`}
        aria-expanded={menuOpen}
        aria-controls={
          menuOpen
            ? "account-dropdown"
            : undefined
        }
        aria-label={`Account options for ${displayName}`}
        onClick={() =>
          setMenuOpen((current) => !current)
        }
      >
        <span
          className="account-avatar"
          aria-hidden="true"
        >
          {initials || <UserRound size={17} />}
        </span>

        <span className="account-menu-details">
          <span className="account-menu-name">
            {displayName || "My Account"}
          </span>

          <span className="account-menu-role">
            {roleLabel}
          </span>
        </span>

        <ChevronDown
          size={16}
          strokeWidth={2}
          className={`account-menu-arrow ${
            menuOpen
              ? "account-menu-arrow-open"
              : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {menuOpen && (
        <div
          id="account-dropdown"
          className="account-dropdown"
        >
          {/* Account Information */}

          <div className="account-dropdown-header">
            <span
              className="account-avatar account-avatar-large"
              aria-hidden="true"
            >
              {initials || <UserRound size={22} />}
            </span>

            <div className="account-dropdown-info">
              <strong>
                {displayName || "My Account"}
              </strong>

              <span>{roleLabel}</span>
            </div>
          </div>

          <div className="account-dropdown-divider" />

          {/* Customer Navigation */}

          <div className="account-dropdown-group">
            <span className="account-dropdown-label">
              ACCOUNT
            </span>

            <Link
              className="account-dropdown-link"
              to="/my-bids"
              onClick={closeMenu}
            >
              <History
                size={17}
                strokeWidth={1.9}
                aria-hidden="true"
              />

              <span>My bids</span>
            </Link>

            <Link
              className="account-dropdown-link"
              to="/won-auctions"
              onClick={closeMenu}
            >
              <Trophy
                size={17}
                strokeWidth={1.9}
                aria-hidden="true"
              />

              <span>Won auctions</span>
            </Link>
          </div>

          {/* Administrator Navigation */}

          {role === "ADMIN" && (
            <>
              <div className="account-dropdown-divider" />

              <div className="account-dropdown-group">
                <span className="account-dropdown-label">
                  ADMINISTRATION
                </span>

                <Link
                  className="account-dropdown-link"
                  to="/admin"
                  onClick={closeMenu}
                >
                  <LayoutDashboard
                    size={17}
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />

                  <span>Admin dashboard</span>
                </Link>
              </div>
            </>
          )}

          <div className="account-dropdown-divider" />

          {/* Logout */}

          <button
            className="account-logout-button"
            type="button"
            onClick={handleLogout}
          >
            <LogOut
              size={17}
              strokeWidth={1.9}
              aria-hidden="true"
            />

            <span>Sign out</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default MainLayout;
