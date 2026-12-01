import { getCommunities } from "@/libs/api";
import { useQuery } from "@/hooks/use-query";

/** All communities. Shared and cached: every caller reuses one request. */
export function useCommunities() {
    const { data, loading, error, refetch } = useQuery("communities:all", () => getCommunities());
    return { communities: data ?? [], loading, error, refetch };
}

/** Communities the signed-in user belongs to (sidebar). */
export function useMyCommunities() {
    const { data, loading, error, refetch } = useQuery("communities:mine", () =>
        getCommunities(undefined, true)
    );
    return { communities: data, loading, error, refetch };
}
