const CLOUDINARY_VERSION = "v1";

export function resolveImageUrl(src: string): string {
    const apiOrigin = new URL(
        process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000",
    ).origin;
    const imageUrl = new URL(src, apiOrigin);
    if (
        imageUrl.origin !== apiOrigin ||
        !imageUrl.pathname.startsWith("/media/media/")
    ) {
        return src;
    }

    const cloudinaryUrl = process.env.NEXT_PUBLIC_CLOUDINARY_URL;
    if (!cloudinaryUrl) {
        throw new Error("NEXT_PUBLIC_CLOUDINARY_URL is required for API media URLs");
    }

    const uploadUrl = new URL(cloudinaryUrl);
    uploadUrl.pathname = `${uploadUrl.pathname.replace(/\/+$/, "")}/${CLOUDINARY_VERSION}${imageUrl.pathname.replace(/^\/media\/media\//, "/media/")}`;
    uploadUrl.search = imageUrl.search;
    return uploadUrl.toString();
}
