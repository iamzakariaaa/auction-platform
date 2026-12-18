package com.iamzakaria.auctionplatform.auction.event;

import java.time.Instant;

public record AuctionLifecycleChangedEvent(
        int activatedCount,
        int endedCount,
        Instant occurredAt
) {
}