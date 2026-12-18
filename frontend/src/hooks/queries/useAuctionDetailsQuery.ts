import { useQuery } from "@tanstack/react-query";

import { getAuctionDetails } from "../../api/auctionApi";

import { auctionKeys } from "../../query/auctionKeys";

function useAuctionDetailsQuery(
  auctionId: string | undefined,
) {
  const selectedAuctionId = auctionId ?? "";

  return useQuery({
    queryKey:
      auctionKeys.detail(selectedAuctionId),

    queryFn: () =>
      getAuctionDetails(selectedAuctionId),

    enabled: selectedAuctionId.length > 0,

    refetchInterval: (query) => {
      const status = query.state.data?.status;

      return status === "ACTIVE" ||
        status === "SCHEDULED"
        ? 5000
        : false;
    },

    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
}

export default useAuctionDetailsQuery;