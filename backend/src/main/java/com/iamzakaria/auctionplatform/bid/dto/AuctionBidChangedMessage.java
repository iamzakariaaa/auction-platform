package com.iamzakaria.auctionplatform.bid.dto;

import java.util.UUID;

public record AuctionBidChangedMessage(
        UUID auctionId
) {
}