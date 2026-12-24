import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ShareSheet } from "@/components/share-build";
import { applySharedBuild, decodeBuild } from "@/lib/build-share";
import { previewPathPrefix } from "@/lib/preview-path-prefix";

export const Route = createFileRoute("/b/$token")({
  component: SharedBuildPage,
});

function SharedBuildPage() {
  const { token } = Route.useParams();
  const snapshot = useMemo(() => decodeBuild(token), [token]);

  if (!snapshot) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#071018] px-4 text-center text-white">
        <p className="text-3xl font-semibold tracking-wide text-cyan-300">Axlehouse</p>
        <h1 className="text-lg">This build card link is not valid.</h1>
        <p className="max-w-md text-sm text-[#8aa0b2]">Ask for a fresh share link, or open the garage and make your own card.</p>
        <Link to="/" className="min-h-11 rounded-2xl bg-cyan-300 px-4 py-3 text-sm font-medium text-[#071018]">
          Open the garage
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#071018] text-white">
      <ShareSheet
        snapshot={snapshot}
        startBuild={() => {
          applySharedBuild(snapshot);
          const prefix = previewPathPrefix(window.location.hostname, window.location.pathname) ?? "";
          window.location.assign(`${prefix}/`);
        }}
      />
    </main>
  );
}
