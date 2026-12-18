package com.iamzakaria.auctionplatform.auction.event;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class AuctionLifecycleRealtimePublisher {

    private final SimpMessagingTemplate messagingTemplate;

    public AuctionLifecycleRealtimePublisher(
            SimpMessagingTemplate messagingTemplate
    ) {
        this.messagingTemplate = messagingTemplate;
    }

    /* ========================================
       Publish Committed Lifecycle Changes
       ======================================== */

    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    public void handleAuctionLifecycleChanged(
            AuctionLifecycleChangedEvent event
    ) {
        messagingTemplate.convertAndSend(
                "/topic/auctions/lifecycle",
                event
        );
    }
}