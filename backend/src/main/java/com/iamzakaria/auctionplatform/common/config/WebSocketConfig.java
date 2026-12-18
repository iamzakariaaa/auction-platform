package com.iamzakaria.auctionplatform.common.config;

import org.jspecify.annotations.NonNull;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

import java.util.regex.Pattern;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig
        implements WebSocketMessageBrokerConfigurer {

    private static final Pattern AUCTION_BID_TOPIC =
            Pattern.compile(
                    "^/topic/auctions/"
                            + "[0-9a-fA-F]{8}-"
                            + "[0-9a-fA-F]{4}-"
                            + "[0-9a-fA-F]{4}-"
                            + "[0-9a-fA-F]{4}-"
                            + "[0-9a-fA-F]{12}"
                            + "/bids$"
            );

    /* ========================================
       Message Broker
       ======================================== */

    @Override
    public void configureMessageBroker(
            MessageBrokerRegistry registry
    ) {
        registry.enableSimpleBroker("/topic");

        registry.setApplicationDestinationPrefixes(
                "/app"
        );
    }

    /* ========================================
       WebSocket Endpoint
       ======================================== */

    @Override
    public void registerStompEndpoints(
            StompEndpointRegistry registry
    ) {
        registry
                .addEndpoint("/ws")
                .setAllowedOriginPatterns(
                        "http://localhost:5173"
                );
    }

    /* ========================================
       Inbound Message Security
       ======================================== */

    @Override
    public void configureClientInboundChannel(
            ChannelRegistration registration
    ) {
        registration.interceptors(
                new ChannelInterceptor() {

                    @Override
                    public Message<?> preSend(
                            @NonNull Message<?> message,
                            @NonNull MessageChannel channel
                    ) {
                        StompHeaderAccessor accessor =
                                StompHeaderAccessor.wrap(
                                        message
                                );

                        StompCommand command =
                                accessor.getCommand();

                        /* Reject Client Publishing */

                        if (command == StompCommand.SEND) {
                            throw new AccessDeniedException(
                                    "Client WebSocket publishing is not allowed."
                            );
                        }

                        /* Validate Topic Subscriptions */

                        if (command == StompCommand.SUBSCRIBE) {
                            String destination =
                                    accessor.getDestination();

                            if (destination == null
                                    || (
                                    !AUCTION_BID_TOPIC
                                            .matcher(destination)
                                            .matches()

                                            && !"/topic/auctions/lifecycle"
                                            .equals(destination)

                                            && !"/topic/auctions/bids"
                                            .equals(destination)
                            )) {

                                throw new AccessDeniedException(
                                        "Subscription to this destination is not allowed."
                                );
                            }
                        }

                        return message;
                    }
                }
        );
    }
}