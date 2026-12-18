import {
  StrictMode,
} from "react";

import {
  createRoot,
} from "react-dom/client";

import {
  QueryClientProvider,
} from "@tanstack/react-query";

import {
  ReactQueryDevtools,
} from "@tanstack/react-query-devtools";

import App from "./App";

import {
  queryClient,
} from "./query/queryClient";

import {
  RealtimeProvider,
} from "./context/RealtimeProvider";

import "./index.css";

createRoot(
  document.getElementById("root")!,
).render(
  <StrictMode>
    <QueryClientProvider
      client={queryClient}
    >
      <RealtimeProvider>
        <App />
      </RealtimeProvider>

      <ReactQueryDevtools
        initialIsOpen={false}
      />
    </QueryClientProvider>
  </StrictMode>,
);