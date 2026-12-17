import {
  lazy,
  Suspense,
  type ReactNode,
} from "react";

import {
  BrowserRouter,
  Route,
  Routes,
} from "react-router-dom";

import {
  AuthProvider,
} from "./context/AuthProvider";

import MainLayout from "./layouts/MainLayout";

import ProtectedRoute from "./routes/ProtectedRoute";

import AdminRoute from "./routes/AdminRoute";

/* Public Pages */

const AuctionsPage = lazy(
  () => import("./pages/public/AuctionsPage"),
);

const AuctionDetailsPage = lazy(
  () => import("./pages/public/AuctionDetailsPage"),
);

const NotFoundPage = lazy(
  () => import("./pages/public/NotFoundPage"),
);

/* Authentication Pages */

const LoginPage = lazy(
  () => import("./pages/auth/LoginPage"),
);

const RegisterPage = lazy(
  () => import("./pages/auth/RegisterPage"),
);

/* Customer Pages */

const MyBidsPage = lazy(
  () => import("./pages/account/MyBidsPage"),
);

const WonAuctionsPage = lazy(
  () => import("./pages/account/WonAuctionsPage"),
);

/* Administration Pages */

const AdminDashboardPage = lazy(
  () => import("./pages/admin/dashboard/AdminDashboardPage"),
);

const AdminAuctionsPage = lazy(
  () => import("./pages/admin/auctions/AdminAuctionsPage"),
);

const AuctionFormPage = lazy(
  () => import("./pages/admin/auctions/AuctionFormPage"),
);

const AuctionImagesPage = lazy(
  () => import("./pages/admin/auctions/AuctionImagesPage"),
);

const AdminAuctionBidsPage = lazy(
  () => import("./pages/admin/auctions/AdminAuctionBidsPage"),
);

/* Loading Fallback */

function RouteLoading() {
  return (
    <div
      className="route-loading"
      role="status"
      aria-live="polite"
    >
      Loading page...
    </div>
  );
}

function LazyPage({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<RouteLoading />}>
      {children}
    </Suspense>
  );
}

/* Application */

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public and Customer Routes */}

          <Route element={<MainLayout />}>
            <Route
              path="/"
              element={
                <LazyPage>
                  <AuctionsPage />
                </LazyPage>
              }
            />

            <Route
              path="/auctions/:auctionId"
              element={
                <LazyPage>
                  <AuctionDetailsPage />
                </LazyPage>
              }
            />

            <Route
              path="/my-bids"
              element={
                <ProtectedRoute>
                  <LazyPage>
                    <MyBidsPage />
                  </LazyPage>
                </ProtectedRoute>
              }
            />

            <Route
              path="/won-auctions"
              element={
                <ProtectedRoute>
                  <LazyPage>
                    <WonAuctionsPage />
                  </LazyPage>
                </ProtectedRoute>
              }
            />

            <Route
              path="*"
              element={
                <LazyPage>
                  <NotFoundPage />
                </LazyPage>
              }
            />
          </Route>

          {/* Administration Routes */}

          <Route
            path="/admin"
            element={
              <AdminRoute>
                <LazyPage>
                  <AdminDashboardPage />
                </LazyPage>
              </AdminRoute>
            }
          />

          <Route
            path="/admin/auctions"
            element={
              <AdminRoute>
                <LazyPage>
                  <AdminAuctionsPage />
                </LazyPage>
              </AdminRoute>
            }
          />

          <Route
            path="/admin/auctions/new"
            element={
              <AdminRoute>
                <LazyPage>
                  <AuctionFormPage />
                </LazyPage>
              </AdminRoute>
            }
          />

          <Route
            path="/admin/auctions/:auctionId/edit"
            element={
              <AdminRoute>
                <LazyPage>
                  <AuctionFormPage />
                </LazyPage>
              </AdminRoute>
            }
          />

          <Route
            path="/admin/auctions/:auctionId/images"
            element={
              <AdminRoute>
                <LazyPage>
                  <AuctionImagesPage />
                </LazyPage>
              </AdminRoute>
            }
          />

          <Route
            path="/admin/auctions/:auctionId/bids"
            element={
              <AdminRoute>
                <LazyPage>
                  <AdminAuctionBidsPage />
                </LazyPage>
              </AdminRoute>
            }
          />

          {/* Authentication Routes */}

          <Route
            path="/login"
            element={
              <LazyPage>
                <LoginPage />
              </LazyPage>
            }
          />

          <Route
            path="/register"
            element={
              <LazyPage>
                <RegisterPage />
              </LazyPage>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
