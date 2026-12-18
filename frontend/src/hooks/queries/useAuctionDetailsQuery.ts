import { useContext } from "react";

import {
  useQuery,
} from "@tanstack/react-query";

import {
  getAuctionDetails,
} from "../../api/auctionApi";

import {
  auctionKeys,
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
  5_000;

/* ========================================
   Auction Details Query
   ======================================== */

function useAuctionDetailsQuery(
  auctionId: string | undefined,
) {
  const connected =
    useContext(
      RealtimeConnectionContext,
    );

  const selectedAuctionId =
    auctionId ?? "";

  return useQuery({
    queryKey:
      auctionKeys.detail(
        selectedAuctionId,
      ),

    queryFn: () =>
      getAuctionDetails(
        selectedAuctionId,
      ),

    enabled:
      selectedAuctionId.length > 0,

    /* Connection-aware polling */

    refetchInterval: (query) => {
      const status =
        query.state.data?.status;

      const isLiveAuction =
        status === "ACTIVE" ||
        status === "SCHEDULED";

      if (!isLiveAuction) {
        return false;
      }

      return connected
        ? CONNECTED_POLLING_INTERVAL
        : FALLBACK_POLLING_INTERVAL;
    },

    refetchIntervalInBackground:
      false,

    refetchOnWindowFocus:
      true,

    refetchOnReconnect:
      true,
  });
}

export default useAuctionDetailsQuery;