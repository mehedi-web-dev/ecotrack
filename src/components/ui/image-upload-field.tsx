"use client";

import { useId, useRef, useState, type ChangeEvent } from "react";
import { uploadImage, type UploadPurpose } from "@/lib/uploads";

interface ImageUploadFieldProps {
  label: string;
  purpose: UploadPurpose;
  value: string;
  onChange: (url: string) => void;
  required?: boolean;
  disabled?: boolean;
  helperText?: string;
}

export function ImageUploadField({
  label,
  purpose,
  value,
  onChange,
  required = false,
  disabled = false,
  helperText = "JPEG, PNG, or WebP up to 5 MB.",
}: ImageUploadFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Allow selecting the same file again after an error or removal
    event.target.value = "";

    if (!file || isUploading || disabled) return;

    setErrorMessage("");
    setIsUploading(true);

    try {
      const result = await uploadImage(file, purpose);
      onChange(result.url);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to upload image."
      );
    } finally {
      setIsUploading(false);
    }
  }

  function handleRemove() {
    if (isUploading || disabled) return;
    setErrorMessage("");
    onChange("");
  }

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        className="block text-xs font-medium text-zinc-800 sm:text-sm"
      >
        {label}
        {required ? " *" : ""}
      </label>

      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        disabled={disabled || isUploading}
        className="sr-only"
      />

      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt={label}
            className="h-14 w-14 shrink-0 rounded-lg border border-emerald-100 object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-emerald-900">
              Image uploaded
            </p>
            <p className="truncate font-mono text-[11px] text-zinc-500">
              {value}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              disabled={disabled || isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-8 items-center rounded-full border border-emerald-200 bg-white px-3 text-xs font-medium text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
            >
              {isUploading ? "Uploading..." : "Replace"}
            </button>
            {!required ? (
              <button
                type="button"
                disabled={disabled || isUploading}
                onClick={handleRemove}
                className="inline-flex h-8 items-center rounded-full border border-red-200 bg-white px-3 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                Remove
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/60 px-3.5 py-3">
          <button
            type="button"
            disabled={disabled || isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isUploading ? (
              <>
                <span
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600"
                  aria-hidden="true"
                />
                Uploading...
              </>
            ) : (
              "Upload Image"
            )}
          </button>
          <span className="text-xs text-zinc-500">{helperText}</span>
        </div>
      )}

      {errorMessage ? (
        <p role="alert" className="text-xs font-medium text-red-600">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
