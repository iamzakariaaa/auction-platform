import { createContext } from "react";

import type {
  IMessage,
} from "@stomp/stompjs";

/* ========================================
   Topic Subscription
   ======================================== */

export type SubscribeToTopic = (
  destination: string,
  listener: (message: IMessage) => void,
) => () => void;

/* ========================================
   Real-time Subscription Context
   ======================================== */

export const RealtimeContext =
  createContext<SubscribeToTopic | null>(
    null,
  );

/* ========================================
   Connection Status Context
   ======================================== */

export const RealtimeConnectionContext =
  createContext<boolean>(false);