import {
  useContext,
} from "react";

import {
  keepPreviousData,
  useQuery,
} from "@tanstack/react-query";

import {
  getAuctions,
} from "../../api/auctionApi";

import {
  auctionKeys,
  type AuctionListQueryParameters,
} from "../../query/auctionKeys";

import {
  RealtimeConnectionContext,
} from "../../context/RealtimeContext";

/* ========================================
   Polling Configuration
   ======================================== */

const CONNECTED_POLLING_INTERVAL =
  30_000;

const FALLBACK_POLLING_INTERVAL =
  10_000;

/* ========================================
   Auction List Query
   ======================================== */

function useAuctionsQuery(
  parameters:
    AuctionListQueryParameters,
) {
  const connected =
    useContext(
      RealtimeConnectionContext,
    );

  return useQuery({
    queryKey:
      auctionKeys.list(
        parameters,
      ),

    queryFn: () =>
      getAuctions({
        page: parameters.page,
        size: parameters.size,

        search: parameters.search,

        status:
          parameters.status === "ALL"
            ? undefined
            : parameters.status,

        minimumPrice:
          parameters.minimumPrice,

        maximumPrice:
          parameters.maximumPrice,

        sort: parameters.sort,
      }),

    /* Preserve Existing Results */

    placeholderData:
      keepPreviousData,

    /* Connection-aware Polling */

    refetchInterval:
      connected
        ? CONNECTED_POLLING_INTERVAL
        : FALLBACK_POLLING_INTERVAL,

    refetchIntervalInBackground:
      false,

    refetchOnWindowFocus:
      true,

    refetchOnReconnect:
      true,
  });
}

export default useAuctionsQuery;