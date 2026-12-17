import {
  useState,
  type ReactNode,
} from "react";

import {
  Link,
  NavLink,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  Gavel,
  LayoutDashboard,
  Layers,
  PlusCircle,
  ExternalLink,
  LogOut,
  Menu,
  X,
  ChevronRight,
  UserRound,
} from "lucide-react";

import useAuth from "../hooks/useAuth";

import "./AdminLayout.css";

interface AdminLayoutProps {
  children: ReactNode;
}

function AdminLayout({
  children,
}: AdminLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const auctionsActive =
    (
      location.pathname === "/admin/auctions" ||
      location.pathname.startsWith("/admin/auctions/")
    ) &&
    location.pathname !== "/admin/auctions/new";

  const { user, logout } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] =
    useState(false);

  const displayName = user
    ? `${user.firstName} ${user.lastName}`.trim()
    : "Administrator";

  const initials = user
    ? [
        user.firstName.charAt(0),
        user.lastName.charAt(0),
      ]
        .join("")
        .toUpperCase()
    : "";

  function closeMenu() {
    setMobileMenuOpen(false);
  }

  function handleLogout() {
    closeMenu();

    logout();

    navigate("/");
  }

  return (
    <div className="admin-shell">
      <a
        className="admin-skip-link"
        href="#admin-main-content"
      >
        Skip to content
      </a>

      {/* =================================
          Top Header
          ================================= */}

      <header className="admin-topbar">
        <div className="admin-topbar-left">
          <button
            type="button"
            className="admin-mobile-menu-button"
            aria-label={
              mobileMenuOpen
                ? "Close navigation"
                : "Open navigation"
            }
            aria-expanded={mobileMenuOpen}
            aria-controls="admin-sidebar"
            onClick={() =>
              setMobileMenuOpen(
                (current) => !current,
              )
            }
          >
            {mobileMenuOpen ? (
              <X size={23} />
            ) : (
              <Menu size={23} />
            )}
          </button>

          <Link
            className="admin-brand"
            to="/admin"
            onClick={closeMenu}
          >
            <span className="admin-brand-icon">
              <Gavel
                size={23}
                strokeWidth={2.1}
                aria-hidden="true"
              />
            </span>

            <span className="admin-brand-content">
              <strong>
                Auction<span>Platform</span>
              </strong>

              <small>Administration</small>
            </span>
          </Link>
        </div>

        <div className="admin-topbar-right">
          <Link
            className="admin-marketplace-link"
            to="/"
          >
            <span>Marketplace</span>

            <ExternalLink
              size={17}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </Link>

          <div className="admin-topbar-divider" />

          <div className="admin-user">
            <span className="admin-user-avatar">
              {initials || (
                <UserRound size={19} />
              )}
            </span>

            <div className="admin-user-details">
              <strong>{displayName}</strong>

              <span>Administrator</span>
            </div>
          </div>
        </div>
      </header>

      {/* =================================
          Administration Workspace
          ================================= */}

      <div className="admin-workspace">
        {mobileMenuOpen && (
          <button
            type="button"
            className="admin-mobile-overlay"
            aria-label="Close navigation"
            onClick={closeMenu}
          />
        )}

        {/* Sidebar */}

        <aside
          id="admin-sidebar"
          className={`admin-sidebar ${
            mobileMenuOpen
              ? "admin-sidebar-open"
              : ""
          }`}
        >
          <div className="admin-sidebar-content">
            <span className="admin-sidebar-label">
              WORKSPACE
            </span>

            <nav
              className="admin-navigation"
              aria-label="Administration navigation"
            >
              <NavLink
                to="/admin"
                end
                onClick={closeMenu}
                className={({ isActive }) =>
                  `admin-navlink ${
                    isActive
                      ? "admin-navlink-active"
                      : ""
                  }`
                }
              >
                <LayoutDashboard
                  size={20}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                <span>Dashboard</span>
              </NavLink>

              <NavLink
                to="/admin/auctions"
                end
                onClick={closeMenu}
                className={`admin-navlink ${
                  auctionsActive
                    ? "admin-navlink-active"
                    : ""
                }`}
              >
                <Layers
                  size={20}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                <span>Auctions</span>
              </NavLink>

              <NavLink
                to="/admin/auctions/new"
                onClick={closeMenu}
                className={({ isActive }) =>
                  `admin-navlink ${
                    isActive
                      ? "admin-navlink-active"
                      : ""
                  }`
                }
              >
                <PlusCircle
                  size={20}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                <span>Create auction</span>
              </NavLink>
            </nav>

            <div className="admin-sidebar-separator" />

            <span className="admin-sidebar-label">
              GENERAL
            </span>

            <nav
              className="admin-navigation"
              aria-label="General navigation"
            >
              <Link
                className="admin-navlink"
                to="/"
                onClick={closeMenu}
              >
                <ExternalLink
                  size={19}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />

                <span>Marketplace</span>

                <ChevronRight
                  className="admin-navlink-trailing"
                  size={15}
                  aria-hidden="true"
                />
              </Link>
            </nav>
          </div>

          {/* Sidebar Footer */}

          <div className="admin-sidebar-footer">
            <div className="admin-sidebar-profile">
              <span className="admin-user-avatar">
                {initials || (
                  <UserRound size={18} />
                )}
              </span>

              <div>
                <strong>{displayName}</strong>

                <span>Administrator</span>
              </div>
            </div>

            <button
              type="button"
              className="admin-logout-button"
              onClick={handleLogout}
            >
              <LogOut
                size={19}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              <span>Sign out</span>
            </button>
          </div>
        </aside>

        {/* Page Content */}

        <main
          id="admin-main-content"
          className="admin-main-content"
          tabIndex={-1}
        >
          <div className="admin-content-container">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
