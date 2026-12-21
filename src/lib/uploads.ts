import { apiFetch } from "./auth";
import { readApiError } from "./collections";

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export type UploadPurpose = "category" | "proof" | "profile" | "general";

export interface UploadedImageResult {
  url: string;
  publicId?: string;
  format?: string;
  width?: number;
  height?: number;
  bytes?: number;
}

/**
 * Validates that an image file is JPEG, PNG, or WebP and at most 5 MB.
 */
export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return "Only JPEG, PNG, and WebP images are allowed.";
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "Image size must not exceed 5 MB.";
  }
  return null;
}

/**
 * Uploads an image file to the EcoTrack backend (POST /api/uploads/image)
 * and returns the stored Cloudinary URL.
 */
export async function uploadImage(
  file: File,
  purpose: UploadPurpose
): Promise<UploadedImageResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const formData = new FormData();
  formData.append("image", file);
  formData.append("purpose", purpose);

  const response = await apiFetch("/api/uploads/image", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(
      await readApiError(response, "Unable to upload image. Please try again.")
    );
  }

  const data = (await response.json()) as Partial<UploadedImageResult>;
  if (!data.url || typeof data.url !== "string") {
    throw new Error("Upload service did not return an image URL.");
  }

  return data as UploadedImageResult;
}
