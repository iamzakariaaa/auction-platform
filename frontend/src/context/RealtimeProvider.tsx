import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Client,
  type IMessage,
  type StompSubscription,
} from "@stomp/stompjs";

import {
  useQueryClient,
} from "@tanstack/react-query";

import {
  RealtimeContext,
  RealtimeConnectionContext,
  type SubscribeToTopic,
} from "./RealtimeContext";

import {
  auctionKeys,
} from "../query/auctionKeys";

import {
  bidKeys,
} from "../query/bidKeys";

/* ========================================
   Subscription Registry
   ======================================== */

interface TopicSubscription {
  destination: string;

  listener: (
    message: IMessage,
  ) => void;

  subscription?: StompSubscription;

  active: boolean;
}

/* ========================================
   Provider Props
   ======================================== */

interface RealtimeProviderProps {
  children: ReactNode;
}

/* ========================================
   Real-time Provider
   ======================================== */

export function RealtimeProvider({
  children,
}: RealtimeProviderProps) {
  const queryClient =
    useQueryClient();

  const [connected, setConnected] =
    useState(false);

  const clientRef =
    useRef<Client | null>(null);

  const subscriptionsRef =
    useRef(
      new Set<TopicSubscription>(),
    );

  /* ========================================
     Register Topic Subscriptions
     ======================================== */

  const subscribe =
    useCallback<SubscribeToTopic>(
      (destination, listener) => {
        const entry: TopicSubscription = {
          destination,
          listener,
          active: true,
        };

        subscriptionsRef.current.add(
          entry,
        );

        const client = clientRef.current;

        if (client?.connected) {
          entry.subscription =
            client.subscribe(
              destination,

              (message) => {
                if (
                  entry.active &&
                  clientRef.current === client
                ) {
                  listener(message);
                }
              },
            );
        }

        /* Remove Subscription */

        return () => {
          entry.active = false;

          subscriptionsRef.current.delete(
            entry,
          );

          if (
            clientRef.current?.connected &&
            entry.subscription
          ) {
            entry.subscription.unsubscribe();
          }

          entry.subscription = undefined;
        };
      },
      [],
    );

  /* ========================================
     Shared WebSocket Connection
     ======================================== */

  useEffect(() => {
    const brokerURL =
      import.meta.env.VITE_WS_URL;

    if (!brokerURL) {
      console.error(
        "WebSocket URL is not configured.",
      );

      return;
    }

    let disposed = false;

    /* ========================================
       Synchronize Cached Data
       ======================================== */

    function synchronizeAuctions() {
      if (disposed) {
        return;
      }

      void queryClient.invalidateQueries({
        queryKey: auctionKeys.all,
      });

      void queryClient.invalidateQueries({
        queryKey: bidKeys.all,
      });
    }

    /* ========================================
       Create STOMP Client
       ======================================== */

    const client = new Client({
      brokerURL,

      reconnectDelay: 5000,

      connectionTimeout: 10000,

      /* ========================================
         Connection Established
         ======================================== */

      onConnect: () => {
        if (disposed) {
          return;
        }

        /* Global Lifecycle Events */

        client.subscribe(
          "/topic/auctions/lifecycle",

          () => {
            synchronizeAuctions();
          },
        );

        /* Global Marketplace Bid Events */

        client.subscribe(
        "/topic/auctions/bids",

        () => {
            if (disposed) {
            return;
            }

            void queryClient.invalidateQueries({
            queryKey: auctionKeys.lists(),
            });

            void queryClient.invalidateQueries({
            queryKey: bidKeys.all,
            });

            void queryClient.invalidateQueries({
            queryKey: auctionKeys.adminDashboard(),
            });
        },
        );
        /* Restore Registered Subscriptions */

        for (
          const entry of subscriptionsRef.current
        ) {
          if (!entry.active) {
            continue;
          }

          entry.subscription =
            client.subscribe(
              entry.destination,

              (message) => {
                if (
                  !disposed &&
                  entry.active &&
                  clientRef.current === client
                ) {
                  entry.listener(message);
                }
              },
            );
        }

        /* Update Connection Status */

        setConnected(true);

        /* Recover Missed Changes */

        synchronizeAuctions();
      },

      /* ========================================
         Connection Closed
         ======================================== */

      onWebSocketClose: () => {
        if (disposed) {
          return;
        }

        setConnected(false);

        for (
          const entry of subscriptionsRef.current
        ) {
          entry.subscription = undefined;
        }
      },

      /* ========================================
         Error Handling
         ======================================== */

      onStompError: (frame) => {
        if (disposed) {
          return;
        }

        setConnected(false);

        console.error(
          "WebSocket broker error.",
          frame,
        );
      },

      onWebSocketError: (event) => {
        if (disposed) {
          return;
        }

        setConnected(false);

        console.error(
          "WebSocket connection error.",
          event,
        );
      },
    });

    clientRef.current = client;

    client.activate();

    /* ========================================
       Connection Cleanup
       ======================================== */

    return () => {
      disposed = true;

      if (clientRef.current === client) {
        clientRef.current = null;
      }

      for (
        const entry of subscriptionsRef.current
      ) {
        entry.subscription = undefined;
      }

      void client.deactivate();
    };
  }, [queryClient]);

  /* ========================================
     Provider
     ======================================== */

  return (
    <RealtimeConnectionContext.Provider
      value={connected}
    >
      <RealtimeContext.Provider
        value={subscribe}
      >
        {children}
      </RealtimeContext.Provider>
    </RealtimeConnectionContext.Provider>
  );
}