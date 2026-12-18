import {
  useContext,
  useEffect,
} from "react";

import {
  useQueryClient,
} from "@tanstack/react-query";

import {
  RealtimeContext,
} from "../context/RealtimeContext";

import {
  auctionKeys,
} from "../query/auctionKeys";

import type {
  BidPlacedMessage,
} from "../types/bid";

/* ========================================
   Hook Options
   ======================================== */

interface UseAuctionBidUpdatesOptions {
  auctionId: string | undefined;

  onBidPlaced?: (
    bid: BidPlacedMessage,
  ) => void;
}

/* ========================================
   Real-time Bid Updates
   ======================================== */

function useAuctionBidUpdates({
  auctionId,
  onBidPlaced,
}: UseAuctionBidUpdatesOptions) {
  const queryClient =
    useQueryClient();

  const subscribe =
    useContext(RealtimeContext);

  useEffect(() => {
    if (!auctionId || !subscribe) {
      return;
    }

    const selectedAuctionId =
      auctionId;

    /* ========================================
       Refresh Auction Details
       ======================================== */

    function synchronizeAuction() {
      void queryClient.invalidateQueries({
        queryKey:
          auctionKeys.detail(
            selectedAuctionId,
          ),

        exact: true,
      });
    }

    /* ========================================
       Subscribe to Bid Events
       ======================================== */

    const unsubscribe = subscribe(
      `/topic/auctions/${selectedAuctionId}/bids`,

      (message) => {
        try {
          const bidUpdate =
            JSON.parse(
              message.body,
            ) as BidPlacedMessage;

          /* Validate Incoming Message */

          if (
            !bidUpdate ||
            bidUpdate.auctionId !==
              selectedAuctionId ||
            typeof bidUpdate.bidId !== "string" ||
            typeof bidUpdate.bidderName !== "string" ||
            !Number.isFinite(bidUpdate.amount) ||
            bidUpdate.amount <= 0 ||
            !Number.isInteger(bidUpdate.bidCount) ||
            bidUpdate.bidCount <= 0
          ) {
            console.warn(
              "Invalid bid update received.",
            );

            return;
          }

          /* Refresh Authoritative Data */

          synchronizeAuction();

          /* Notify the Page */

          onBidPlaced?.(
            bidUpdate,
          );
        } catch (error) {
          console.error(
            "Unable to process bid update.",
            error,
          );
        }
      },
    );

    /* Recover Changes Since Last Visit */

    synchronizeAuction();

    /* ========================================
       Subscription Cleanup
       ======================================== */

    return unsubscribe;
  }, [
    auctionId,
    subscribe,
    onBidPlaced,
    queryClient,
  ]);
}

export default useAuctionBidUpdates;