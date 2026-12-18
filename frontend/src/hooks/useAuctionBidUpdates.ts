import {
  useEffect,
} from "react";

import {
  Client,
} from "@stomp/stompjs";

import {
  useQueryClient,
} from "@tanstack/react-query";

import {
  auctionKeys,
} from "../query/auctionKeys";

import {
  bidKeys,
} from "../query/bidKeys";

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
   Real-time Auction Updates
   ======================================== */

function useAuctionBidUpdates({
  auctionId,
  onBidPlaced,
}: UseAuctionBidUpdatesOptions) {
  const queryClient =
    useQueryClient();

  useEffect(() => {
    if (!auctionId) {
      return;
    }

    const selectedAuctionId =
      auctionId;

    let disposed = false;

    /* ========================================
       Synchronize Auction Information
       ======================================== */

    function synchronizeAuction() {
      if (disposed) {
        return;
      }

      void queryClient.invalidateQueries({
        queryKey:
          auctionKeys.detail(
            selectedAuctionId,
          ),
        exact: true,
      });

      void queryClient.invalidateQueries({
        queryKey:
          auctionKeys.lists(),
      });

      void queryClient.invalidateQueries({
        queryKey:
          bidKeys.all,
      });
    }

    /* ========================================
       WebSocket Client
       ======================================== */

    const client = new Client({
      brokerURL:
        import.meta.env.VITE_WS_URL,

      reconnectDelay: 5000,

      connectionTimeout: 10000,

      /* ========================================
         Connection Established
         ======================================== */

      onConnect: () => {
        if (disposed) {
          return;
        }

        client.subscribe(
          `/topic/auctions/${selectedAuctionId}/bids`,

          (message) => {
            if (disposed) {
              return;
            }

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

              /* Refresh Authoritative Server Data */

              synchronizeAuction();

              /* Notify the Page */

              onBidPlaced?.(
                bidUpdate,
              );
            } catch (error) {
              console.error(
                "Unable to process the bid update.",
                error,
              );
            }
          },
        );

        /* Recover Missed Updates */

        synchronizeAuction();
      },

      /* ========================================
         Connection Errors
         ======================================== */

      onStompError: (frame) => {
        if (disposed) {
          return;
        }

        console.error(
          "The WebSocket broker reported an error.",
          frame,
        );
      },

      onWebSocketError: (event) => {
        if (disposed) {
          return;
        }

        console.error(
          "The WebSocket connection failed.",
          event,
        );
      },
    });

    /* ========================================
       Activate Connection
       ======================================== */

    client.activate();

    /* ========================================
       Cleanup
       ======================================== */

    return () => {
      disposed = true;

      void client.deactivate();
    };
  }, [
    auctionId,
    onBidPlaced,
    queryClient,
  ]);
}

export default useAuctionBidUpdates;