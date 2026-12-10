import {
    Category,
    Comment,
    Community,
    CommunityDetail,
    NewComment,
    NewCommunity,
    NewPost,
    Paginated,
    Post,
    PostQuery,
    Profile,
    SavedPost,
    UserRegistrationData,
} from "./types";
import { invalidateQuery } from "./query-cache";
import { ApiError, buildQueryString, extractApiError, parseJson, toFieldErrors, type QueryValue } from "./api-core";
import { redirect } from "next/navigation";
import { AuthUser } from "./auth/types";

export { ApiError } from "./api-core";

/**
 * Browser API client.
 *
 * Every call goes to our own `/api/proxy/...` route. That route reads the httpOnly
 * session cookie on the server and adds the Authorization header itself, so the
 * access token never exists in client-side JavaScript (an XSS bug can't steal it).
 * For server-side fetching use `api.server.ts` instead.
 */
const PROXY_BASE = "/api/proxy";

// Endpoints without a response type yet. Replace with real types as you add them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type UntypedResponse = any;

interface RequestOptions {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    /** FormData is sent as-is; any other object is sent as JSON. */
    body?: FormData | object;
    query?: Record<string, QueryValue>;
    signal?: AbortSignal;
    /**
     * Message used when the request fails. When omitted, the message is
     * taken from the server's response body instead.
     */
    errorMessage?: string;
}

let redirectingToSignin = false;

async function request<T = UntypedResponse>(path: string, options: RequestOptions = {}): Promise<T> {
    if (typeof window === "undefined") {
        throw new Error("libs/api.ts is browser-only. Use libs/api.server.ts on the server.");
    }

    const { method = "GET", body, query, signal, errorMessage } = options;

    const headers = new Headers();
    let requestBody: BodyInit | undefined;
    if (body instanceof FormData) {
        // Let the browser set the multipart boundary.
        requestBody = body;
    } else if (body !== undefined) {
        headers.set("Content-Type", "application/json");
        requestBody = JSON.stringify(body);
    }

    // /api/proxy/posts, not /api/proxy/posts/ (Next would 308-redirect the slash form).
    // The proxy adds the trailing slash back before calling the Django API.
    const res = await fetch(`${PROXY_BASE}${path.replace(/\/+$/, "")}${buildQueryString(query)}`, {
        method,
        headers,
        body: requestBody,
        signal,
        credentials: "same-origin",
    });

    const data = await parseJson(res);

    if (!res.ok) {
        // The session is gone (expired or revoked): send the user back to sign in once.
        if (res.status === 401 && !redirectingToSignin) {
            redirectingToSignin = true;
            redirect("/signin");
        }
        const message = errorMessage ? `${errorMessage} (${res.status})` : extractApiError(data);
        throw new ApiError(message, res.status, toFieldErrors(data));
    }

    return data as T;
}

/** Appends `items` as `key[0]`, `key[1]`, ... */
function appendIndexed(formData: FormData, key: string, items?: string[]) {
    items?.forEach((item, index) => formData.append(`${key}[${index}]`, item));
}

/* -------------------------------------------------------------------------- */
/*  Auth                                                                      */
/* -------------------------------------------------------------------------- */

export function postRegistrationData(payload: UserRegistrationData): Promise<UserRegistrationData> {
    const formData = new FormData();
    formData.append("first_name", payload.first_name);
    formData.append("last_name", payload.last_name);
    formData.append("username", payload.username);
    formData.append("email", payload.email);
    if (payload.password) formData.append("password", payload.password);

    return request<UserRegistrationData>("/auth/register/", {
        method: "POST",
        body: formData,
    });
}

export function verifyEmail(payload: { email: string; action: string; code?: string }) {
    const formData = new FormData();
    formData.append("action", payload.action);
    formData.append("email", payload.email);
    if (payload.code) formData.append("code", payload.code);

    return request("/auth/verify/", { method: "POST", body: formData });
}

export function forgotPasswordRequest(payload: Record<string, string>) {
    const formData = new FormData();
    formData.append("email", payload.email);

    return request("/auth/password-reset/", { method: "POST", body: formData });
}

export function resetPasswordRequest(payload: Record<string, string>) {
    const formData = new FormData();
    formData.append("new_password", payload.password);
    formData.append("token", payload.token);

    return request("/auth/password-reset/confirm/", { method: "POST", body: formData });
}

/* -------------------------------------------------------------------------- */
/*  Posts                                                                     */
/* -------------------------------------------------------------------------- */



export async function getPostsPage(
    params: PostQuery = {},
    signal?: AbortSignal
): Promise<Paginated<Post>> {
    const data = await request<Post[] | Paginated<Post>>("/posts/", {
        signal,
        query: {
            page: params.page,
            page_size: params.pageSize,
            search: params.search,
            ordering: params.ordering,
            post_type: params.postType,
            community: params.community,
            answered: params.answered,
            my_posts: params.myPosts ? true : undefined,
            created_after: params.createdAfter,
        },
        errorMessage: "Failed to load posts",
    });

    // Backend not paginated yet: treat the array as a single, final page.
    if (Array.isArray(data)) return { count: data.length, next: null, previous: null, results: data };
    return data;
}

export function getPopularPosts(signal?: AbortSignal): Promise<Paginated<Post>> {
    return request<Paginated<Post>>("/posts/popular/", {
        signal,
        errorMessage: "Failed to load popular posts",
    });
}

export function getPosts(signal?: AbortSignal, myPosts?: boolean): Promise<Paginated<Post>> {
  return request<Paginated<Post>>("/posts/", {
    signal,
    query: { my_posts: myPosts ? true : undefined },
    errorMessage: "Failed to load posts",
  });
}

export function getPost(id: number, signal?: AbortSignal): Promise<Post> {
    return request<Post>(`/posts/${id}/`, {
        signal,
        errorMessage: "Failed to load posts",
    });
}

export function createPost(payload: NewPost): Promise<Post> {
    const formData = new FormData();
    formData.append("content", payload.content);
    formData.append("title", payload.title);
    formData.append("post_type", payload.post_type);
    formData.append("community_id", String(payload.community_id));
    appendIndexed(formData, "tags", payload.tags);

    if (payload.post_type === "image") {
        payload.images?.forEach((image, index) => formData.append(`image${index + 1}`, image));
    }

    if (payload.post_type === "poll") {
        formData.append("poll_length", String(payload.poll_length));
        appendIndexed(formData, "polls", payload.polls);
    }

    return request<Post>("/posts/", {
        method: "POST",
        body: formData,
        errorMessage: "Couldn't create a post",
    });
}

export function updatePost(payload: NewPost, id: number): Promise<Post> {
    const formData = new FormData();
    formData.append("content", payload.content);
    formData.append("title", payload.title);
    formData.append("post_type", payload.post_type);
    formData.append("community_id", String(payload.community_id));
    appendIndexed(formData, "tags", payload.tags);

    if (payload.post_type === "image") {
        payload.images?.forEach((image, index) => formData.append(`image${index + 1}`, image));
    }

    if (payload.post_type === "poll") {
        formData.append("poll_length", String(payload.poll_length));
        appendIndexed(formData, "polls", payload.polls);
    }

    return request<Post>(`/posts/${id}/`, {
        method: "PUT",
        body: formData,
        errorMessage: "Couldn't update the post",
    });
}

export function deletePost(id: number) {
    return request(`/posts/${id}/`, {
        method: "DELETE",
    })
}

export function getUserPosts(username: string): Promise<Paginated<Post>> {
    return request(`/posts/user-posts/${username}/`, {
        method: "GET"
    })
}
export function getUserProfile(username: string): Promise<Profile> {
    return request(`/auth/profile/${username}/`)
}

export function upvotePost(id: number): Promise<Post> {
    return request<Post>(`/posts/${id}/upvote/`, {
        method: "POST",
        body: {},
        errorMessage: "Couldn't upvote the post",
    });
}

export function downvotePost(id: number): Promise<Post> {
    return request<Post>(`/posts/${id}/downvote/`, {
        method: "POST",
        body: {},
        errorMessage: "Couldn't downvote the post",
    });
}

/* -------------------------------------------------------------------------- */
/*  Polls                                                                     */
/* -------------------------------------------------------------------------- */

export function votePoll(id: number) {
    return request(`/polls/${id}/vote/`, {
        method: "POST",
        body: {},
        errorMessage: "Couldn't vote on the poll",
    });
}

export function getPollVotes(id: number) {
    return request(`/polls/${id}/`, { errorMessage: "Couldn't get the poll votes" });
}

/* -------------------------------------------------------------------------- */
/*  Communities & categories                                                  */
/* -------------------------------------------------------------------------- */

export function getCommunities(signal?: AbortSignal, my?: boolean): Promise<Community[]> {
    return request<Community[]>("/communities/", {
        signal,
        query: { my_communities: my ? true : undefined },
        errorMessage: "Failed to load communities",
    });
}

export function getCommunity(slug: string | undefined, signal?: AbortSignal): Promise<CommunityDetail> {
    return request<CommunityDetail>(`/communities/${slug}/`, {
        signal,
        errorMessage: "Failed to load community",
    });
}

export function createCommunity(payload: NewCommunity): Promise<Community> {
    const formData = new FormData();
    formData.append("name", payload.name);
    formData.append("description", payload.description);
    formData.append("is_private", String(payload.is_private));
    formData.append("category_id", String(payload.category_id));
    if (payload.icon !== null) formData.append("icon", payload.icon);
    if (payload.banner !== null) formData.append("banner", payload.banner);
    appendIndexed(formData, "rules", payload.rules);

    return request<Community>("/communities/", {
        method: "POST",
        body: formData,
        errorMessage: "Couldn't create a community",
    }).then((community) => {
        invalidateQuery("communities");
        return community;
    });
}

/** Pass `isMember = true` to leave the community, `false` to join it. */
export function joinLeaveCommunity(isMember: boolean, slug: string) {
    const action = isMember ? "leave" : "join";
    return request(`/communities/${slug}/${action}/`, {
        method: "POST",
        errorMessage: `Failed to ${action} the community`,
    }).then((result) => {
        invalidateQuery("communities");
        return result;
    });
}

export function getCategories(signal?: AbortSignal): Promise<Category[]> {
    return request<Category[]>("/categories/", {
        signal,
        errorMessage: "Failed to load categories",
    });
}

/* -------------------------------------------------------------------------- */
/*  Comments                                                                  */
/* -------------------------------------------------------------------------- */

export function getComments(postId: number): Promise<Comment[]> {
    return request<Comment[]>("/comments/", {
        query: { post_id: postId },
        errorMessage: "Couldn't fetch comments",
    });
}

export function postComment(comment: NewComment): Promise<Comment> {
    return request<Comment>("/comments/", {
        method: "POST",
        body: comment,
        errorMessage: "Couldn't post the comment",
    });
}

export function upvoteComment(id: number) {
    return request(`/comments/${id}/upvote/`, {
        method: "POST",
        body: {},
        errorMessage: "Couldn't upvote the comment",
    });
}

export function downvoteComment(id: number) {
    return request(`/comments/${id}/downvote/`, {
        method: "POST",
        body: {},
        errorMessage: "Couldn't downvote the comment",
    });
}

/* -------------------------------------------------------------------------- */
/*  Bookmarks                                                                 */
/* -------------------------------------------------------------------------- */

export function getSavedPosts(): Promise<SavedPost[]> {
    return request<SavedPost[]>("/bookmarks/", { errorMessage: "Couldn't fetch saved posts" });
}

/** Pass `isSaved = true` to remove the bookmark, `false` to create it. */
export function saveUnsave(isSaved: boolean, postId: number) {
    if (isSaved) {
        return request(`/bookmarks/${postId}/`, {
            method: "DELETE",
            errorMessage: "Couldn't delete the saved post",
        });
    }

    const formData = new FormData();
    formData.append("post", String(postId));
    formData.append("post_id", String(postId));

    return request("/bookmarks/", {
        method: "POST",
        body: formData,
        errorMessage: "Couldn't save the post",
    });
}

export async function saveProfile(payload: Profile, username: string): Promise<Profile> {
    const formData = new FormData();
    formData.append("first_name", payload.first_name);
    formData.append("last_name", payload.last_name);
    if (typeof File !== "undefined" && payload.avatar instanceof File) {
        formData.append("avatar", payload.avatar);
    }
    formData.append("university", payload.university);
    formData.append("bio", payload.bio);

    return request(`/auth/profile/${username}/`, {
        method: "PATCH",
        body: formData,
        errorMessage: "Couldn't update profile"
    })
}

export async function saveIdentity(username: string, email: string): Promise<AuthUser> {
    const formData = new FormData();
    formData.append("username", username);

    return request(`/auth/account/${email}/`, {
        method: "PATCH",
        body: formData,
        errorMessage: "Couldn't update identity"
    })
}

export async function ChangePassword(payload:{old_password: string, new_password: string}, email: string) {
    return request(`/auth/account/${email}/change_password/`,  {
        method: "POST",
        body: payload,
        errorMessage: "Couldn't change password"
    })
}