package com.iamzakaria.auctionplatform.auction.service;

import com.iamzakaria.auctionplatform.auction.entity.Auction;
import com.iamzakaria.auctionplatform.auction.entity.AuctionStatus;
import com.iamzakaria.auctionplatform.auction.event.AuctionLifecycleChangedEvent;
import com.iamzakaria.auctionplatform.auction.repository.AuctionRepository;
import com.iamzakaria.auctionplatform.bid.entity.Bid;
import com.iamzakaria.auctionplatform.bid.repository.BidRepository;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

@Service
public class AuctionLifecycleService {

    private final AuctionRepository auctionRepository;
    private final BidRepository bidRepository;
    private final Clock clock;
    private final ApplicationEventPublisher eventPublisher;

    public AuctionLifecycleService(
            AuctionRepository auctionRepository,
            BidRepository bidRepository,
            Clock clock,
            ApplicationEventPublisher eventPublisher
    ) {
        this.auctionRepository = auctionRepository;
        this.bidRepository = bidRepository;
        this.clock = clock;
        this.eventPublisher = eventPublisher;
    }

    /* ========================================
       Auction Lifecycle Scheduler
       ======================================== */

    @Scheduled(
            fixedDelayString =
                    "${auction.lifecycle.interval:5000}"
    )
    @Transactional
    public void updateAuctionStatuses() {

        Instant now = Instant.now(clock);

        int endedCount =
                endExpiredAuctions(now);

        /*
         * Save pending entity changes before
         * executing the bulk activation query.
         */

        if (endedCount > 0) {
            auctionRepository.flush();
        }

        int activatedCount =
                activateScheduledAuctions(now);

        /* Publish only when statuses change */

        if (activatedCount > 0 || endedCount > 0) {

            eventPublisher.publishEvent(
                    new AuctionLifecycleChangedEvent(
                            activatedCount,
                            endedCount,
                            now
                    )
            );
        }
    }

    /* ========================================
       End Expired Auctions
       ======================================== */

    private int endExpiredAuctions(
            Instant now
    ) {
        List<Auction> expiredAuctions =
                auctionRepository.findExpiredAuctionsForUpdate(
                        List.of(
                                AuctionStatus.SCHEDULED,
                                AuctionStatus.ACTIVE
                        ),
                        now
                );

        for (Auction auction : expiredAuctions) {

            Bid winningBid = bidRepository
                    .findTopByAuctionIdOrderByAmountDescCreatedAtAsc(
                            auction.getId()
                    )
                    .orElse(null);

            auction.setStatus(
                    AuctionStatus.ENDED
            );

            auction.setUpdatedAt(now);

            if (winningBid != null) {

                auction.setWinningBid(
                        winningBid
                );

                auction.setWinner(
                        winningBid.getBidder()
                );

                auction.setCurrentPrice(
                        winningBid.getAmount()
                );

            } else {

                auction.setWinningBid(null);
                auction.setWinner(null);
            }
        }

        return expiredAuctions.size();
    }

    /* ========================================
       Activate Scheduled Auctions
       ======================================== */

    private int activateScheduledAuctions(
            Instant now
    ) {
        return auctionRepository.activateScheduledAuctions(
                AuctionStatus.SCHEDULED,
                AuctionStatus.ACTIVE,
                now
        );
    }
}