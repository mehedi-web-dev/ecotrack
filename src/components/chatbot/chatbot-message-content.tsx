"use client";

import { memo, type ReactNode } from "react";
import Link from "next/link";

const INTERNAL_ROUTE_LABELS: Record<string, string> = {
  "/dashboard": "Customer Dashboard",
  "/dashboard/payments": "Payment History",
  "/dashboard/requests": "My Requests",
  "/dashboard/profile": "My Profile",
  "/dashboard/request-pickup": "Request Pickup",
  "/notifications": "Notifications",
  "/waste-categories": "Waste Categories",
  "/services": "Services",
  "/operator/dashboard": "Operator Dashboard",
  "/operator/requests": "Assigned Requests",
  "/operator/recycling": "Recycling Processing",
  "/operator/profile": "Operator Profile",
  "/admin/dashboard": "Admin Dashboard",
  "/admin/collections": "Collection Requests",
  "/admin/recycling": "Recycling Management",
  "/admin/categories": "Waste Categories",
  "/admin/areas": "Service Areas",
  "/admin/operators": "Operators",
  "/admin/profile": "Admin Profile",
};

const KNOWN_INTERNAL_PREFIXES = [
  "/dashboard/payments",
  "/dashboard/requests",
  "/dashboard/profile",
  "/dashboard/request-pickup",
  "/dashboard",
  "/notifications",
  "/waste-categories",
  "/services",
  "/operator/dashboard",
  "/operator/requests",
  "/operator/recycling",
  "/operator/profile",
  "/admin/dashboard",
  "/admin/collections",
  "/admin/recycling",
  "/admin/categories",
  "/admin/areas",
  "/admin/operators",
  "/admin/profile",
];

const ECOTRACK_ORIGINS = new Set([
  "https://ecotrack-five-kohl.vercel.app",
  "http://localhost:3000",
]);

function normalizeInternalRoute(rawHref: string): string | null {
  const trimmed = rawHref.trim().replace(/[.,;:!?]+$/, "");
  if (!trimmed) return null;

  let pathname = trimmed;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (!ECOTRACK_ORIGINS.has(parsed.origin)) {
        return null;
      }
      pathname = parsed.pathname;
    } catch {
      return null;
    }
  } else if (!trimmed.startsWith("/")) {
    return null;
  }

  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  const matched = KNOWN_INTERNAL_PREFIXES.some(
    (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
  );

  return matched ? cleanPath : null;
}

function getFriendlyRouteLabel(route: string, rawLabel?: string): string {
  const mapped = INTERNAL_ROUTE_LABELS[route];
  if (!rawLabel) {
    return mapped ?? route;
  }

  const cleanedLabel = rawLabel.trim();
  if (
    !cleanedLabel ||
    cleanedLabel === route ||
    normalizeInternalRoute(cleanedLabel) === route
  ) {
    return mapped ?? route;
  }

  return cleanedLabel;
}

const INLINE_TOKEN_PATTERN =
  "(\\[[^\\]]+\\]\\([^)]+\\)|`[^`]+`|https?:\\/\\/[^\\s<>()]+|\\/(?:dashboard|notifications|waste-categories|services|operator|admin)(?:\\/[a-zA-Z0-9_-]+)*|\\*\\*[^*]+\\*\\*|__[^_]+__|\\*[^*\\n]+\\*)";

const MAX_INLINE_DEPTH = 4;

function renderInlineTokens(
  text: string,
  keyPrefix: string,
  onNavigate?: () => void,
  depth = 0
): ReactNode[] {
  if (!text || depth >= MAX_INLINE_DEPTH) {
    return [text];
  }

  // Always create a per-call RegExp instance so recursive calls cannot reset lastIndex.
  const regex = new RegExp(INLINE_TOKEN_PATTERN, "g");
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let tokenIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match[0].length === 0) {
      regex.lastIndex += 1;
      continue;
    }

    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${tokenIndex++}`;

    if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const [, rawLabel, rawUrl] = linkMatch;
        const internalRoute = normalizeInternalRoute(rawUrl);
        if (internalRoute) {
          nodes.push(
            <Link
              key={key}
              href={internalRoute}
              onClick={onNavigate}
              className="inline-flex items-center gap-1 font-semibold text-emerald-700 underline decoration-emerald-400 underline-offset-2 transition-colors hover:text-emerald-900"
            >
              {getFriendlyRouteLabel(internalRoute, rawLabel)}
              <span aria-hidden="true" className="text-[11px]">
                &rarr;
              </span>
            </Link>
          );
        } else {
          // Reject unsafe or external URLs: render label as plain text only
          nodes.push(<span key={key}>{rawLabel}</span>);
        }
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith("`") && token.endsWith("`")) {
      const codeText = token.slice(1, -1);
      const internalRoute = normalizeInternalRoute(codeText);
      if (internalRoute) {
        nodes.push(
          <Link
            key={key}
            href={internalRoute}
            onClick={onNavigate}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-xs font-semibold text-emerald-800 underline decoration-emerald-400 underline-offset-2 transition-colors hover:bg-emerald-100"
          >
            {getFriendlyRouteLabel(internalRoute)}
            <span aria-hidden="true" className="text-[10px]">
              &rarr;
            </span>
          </Link>
        );
      } else {
        nodes.push(
          <code
            key={key}
            className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-xs text-emerald-900"
          >
            {codeText}
          </code>
        );
      }
    } else if (token.startsWith("http://") || token.startsWith("https://")) {
      const trailingMatch = /[.,;:!?]+$/.exec(token);
      const trailing = trailingMatch ? trailingMatch[0] : "";
      const urlWithoutTrailing = trailing
        ? token.slice(0, -trailing.length)
        : token;
      const internalRoute = normalizeInternalRoute(urlWithoutTrailing);
      if (internalRoute) {
        nodes.push(
          <Link
            key={key}
            href={internalRoute}
            onClick={onNavigate}
            className="inline-flex items-center gap-1 font-semibold text-emerald-700 underline decoration-emerald-400 underline-offset-2 transition-colors hover:text-emerald-900"
          >
            {getFriendlyRouteLabel(internalRoute)}
            <span aria-hidden="true" className="text-[11px]">
              &rarr;
            </span>
          </Link>
        );
        if (trailing) nodes.push(trailing);
      } else {
        // Prevent clickable unsafe/external links
        nodes.push(token);
      }
    } else if (token.startsWith("/")) {
      const internalRoute = normalizeInternalRoute(token);
      if (internalRoute) {
        nodes.push(
          <Link
            key={key}
            href={internalRoute}
            onClick={onNavigate}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-xs font-semibold text-emerald-800 underline decoration-emerald-400 underline-offset-2 transition-colors hover:bg-emerald-100"
          >
            {getFriendlyRouteLabel(internalRoute)}
            <span aria-hidden="true" className="text-[10px]">
              &rarr;
            </span>
          </Link>
        );
      } else {
        nodes.push(token);
      }
    } else if (
      (token.startsWith("**") && token.endsWith("**")) ||
      (token.startsWith("__") && token.endsWith("__"))
    ) {
      const inner = token.slice(2, -2);
      nodes.push(
        <strong key={key} className="font-semibold text-zinc-950">
          {renderInlineTokens(inner, `${key}-b`, onNavigate, depth + 1)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      const inner = token.slice(1, -1);
      nodes.push(
        <em key={key} className="italic">
          {renderInlineTokens(inner, `${key}-i`, onNavigate, depth + 1)}
        </em>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

interface ChatbotMessageContentProps {
  text: string;
  onNavigate?: () => void;
}

export const ChatbotMessageContent = memo(function ChatbotMessageContent({
  text,
  onNavigate,
}: ChatbotMessageContentProps) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    const headingMatch = /^#{1,4}\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push(
        <p key={`h-${i}`} className="font-semibold text-zinc-950">
          {renderInlineTokens(headingMatch[1], `h-${i}`, onNavigate)}
        </p>
      );
      i += 1;
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${startIdx}`} className="list-disc space-y-1 pl-4">
          {items.map((item, idx) => (
            <li key={`ul-${startIdx}-${idx}`} className="leading-relaxed">
              {renderInlineTokens(item, `ul-${startIdx}-${idx}`, onNavigate)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${startIdx}`} className="list-decimal space-y-1 pl-4">
          {items.map((item, idx) => (
            <li key={`ol-${startIdx}-${idx}`} className="leading-relaxed">
              {renderInlineTokens(item, `ol-${startIdx}-${idx}`, onNavigate)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    const paragraphLines: string[] = [];
    const startIdx = i;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+[.)]\s+/.test(lines[i].trim())
    ) {
      paragraphLines.push(lines[i].trim());
      i += 1;
    }

    blocks.push(
      <p key={`p-${startIdx}`} className="leading-relaxed">
        {renderInlineTokens(
          paragraphLines.join(" "),
          `p-${startIdx}`,
          onNavigate
        )}
      </p>
    );
  }

  return <div className="space-y-2">{blocks}</div>;
});
