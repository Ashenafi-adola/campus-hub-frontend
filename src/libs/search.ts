import type { Community } from "./types";

/** Lower-case, strip accents, collapse spaces: "  Café  Club " -> "cafe club". */
function normalize(text: string): string {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Searches communities by name, description and category. Every word you type has to
 * match somewhere; matches in the name rank above matches in the description.
 * Runs in the browser on the already-loaded community list (see useCommunities).
 */
export function matchCommunities(communities: Community[], query: string): Community[] {
    const words = normalize(query).split(" ").filter(Boolean);
    if (words.length === 0) return [];

    const scored: { community: Community; score: number }[] = [];
    for (const community of communities) {
        const name = normalize(community.name);
        const slug = normalize(community.slug ?? "");
        const rest = normalize(`${community.description ?? ""} ${community.category?.name ?? ""}`);

        let score = 0;
        let allMatch = true;
        for (const word of words) {
            if (name.startsWith(word)) score += 6;
            else if (name.split(" ").some((part) => part.startsWith(word))) score += 5;
            else if (name.includes(word) || slug.includes(word)) score += 3;
            else if (rest.includes(word)) score += 1;
            else {
                allMatch = false;
                break;
            }
        }
        if (allMatch) scored.push({ community, score });
    }

    return scored
        .sort((a, b) => b.score - a.score || b.community.member_count - a.community.member_count)
        .map((s) => s.community);
}
