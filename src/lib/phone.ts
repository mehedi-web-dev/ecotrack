const PHONE_ALLOWED_CHARS_REGEX = /^\+?[\d\s()-]+$/;

export interface PhoneValidationResult {
  valid: boolean;
  phone: string | null;
  error?: string;
}

/**
 * Validates and normalizes a phone number string using the same rules as the EcoTrack backend.
 */
export function validatePhoneNumber(
  value: string | null | undefined,
  options: { required?: boolean } = {}
): PhoneValidationResult {
  const required = options.required ?? true;

  if (value === undefined || value === null || value === "") {
    if (required) {
      return { valid: false, phone: null, error: "Phone number is required." };
    }
    return { valid: true, phone: null };
  }

  const normalized = value.trim().replace(/\s+/g, " ");
  if (!normalized) {
    if (required) {
      return { valid: false, phone: null, error: "Phone number is required." };
    }
    return { valid: true, phone: null };
  }

  if (normalized.length > 25) {
    return {
      valid: false,
      phone: null,
      error: "Phone number must not exceed 25 characters.",
    };
  }

  if (!PHONE_ALLOWED_CHARS_REGEX.test(normalized)) {
    return {
      valid: false,
      phone: null,
      error: "Phone number contains invalid characters.",
    };
  }

  const digits = normalized.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) {
    return {
      valid: false,
      phone: null,
      error: "Phone number must contain between 7 and 15 digits.",
    };
  }

  return { valid: true, phone: normalized };
}
