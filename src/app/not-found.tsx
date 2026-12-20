import Link from "next/link";
import { ErrorPageShell } from "@/components/ui/error-page-shell";

export default function NotFound() {
  return (
    <ErrorPageShell
      code="404"
      badge="Page Not Found"
      title="We couldn't find that page"
      description="The page you're looking for may have been moved, deleted, or the link might be incorrect."
      actions={
        <>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            Return Home
          </Link>
          <Link
            href="/services"
            className="inline-flex h-11 items-center justify-center rounded-full border border-emerald-200 bg-white px-6 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
          >
            Explore Services
          </Link>
        </>
      }
    />
  );
}
