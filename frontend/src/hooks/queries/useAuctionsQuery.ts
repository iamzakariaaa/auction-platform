import {
  keepPreviousData,
  useQuery,
} from "@tanstack/react-query";

import {
  getAuctions,
} from "../../api/auctionApi";

import {
  auctionKeys,
  type AuctionListQueryParameters,
} from "../../query/auctionKeys";

/* ========================================
   Auction List Query
   ======================================== */

function useAuctionsQuery(
  parameters:
    AuctionListQueryParameters,
) {
  return useQuery({
    queryKey:
      auctionKeys.list(
        parameters,
      ),

    queryFn: () =>
      getAuctions({
        page: parameters.page,
        size: parameters.size,

        search: parameters.search,

        status:
          parameters.status === "ALL"
            ? undefined
            : parameters.status,

        minimumPrice:
          parameters.minimumPrice,

        maximumPrice:
          parameters.maximumPrice,

        sort: parameters.sort,
      }),

    /* Preserve existing results while loading */

    placeholderData:
      keepPreviousData,

    /* Automatic marketplace synchronization */

    refetchInterval: 10000,

    refetchIntervalInBackground: false,

    refetchOnWindowFocus: true,

    refetchOnReconnect: true,
  });
}

export default useAuctionsQuery;