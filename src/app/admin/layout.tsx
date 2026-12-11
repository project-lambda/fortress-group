import type { Metadata } from "next";
import { Suspense } from "react";
import "./admin.css";
import { AdminConfigProvider } from "@/components/admin/AdminConfig";
import AdminChrome from "@/components/admin/AdminChrome";
import UserMenu, { UserMenuSkeleton } from "@/components/admin/UserMenu";
import { ToastProvider } from "@/components/admin/ui/Toast";
import { CONTENT_BRANCH, CONTENT_REPO } from "@/server/github";

export const metadata: Metadata = {
  title: { default: "Back office — Fortress Group", template: "%s — Fortress back office" },
  robots: { index: false, follow: false },
};

// Root layout of the back office (the public site has its own under src/app/(site)): no site chrome, no smooth
// scroll, light theme. The session is read only inside <UserMenu>, behind Suspense, so the shell stays static.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const config = {
    previewUrl: process.env.NEXT_PUBLIC_PREVIEW_URL ?? "https://fortress-group-nine.vercel.app",
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "https://emroze.dev/fortress-group",
    mediaBase: `https://raw.githubusercontent.com/${CONTENT_REPO}/${CONTENT_BRANCH}/public/images/`,
    contentBranch: CONTENT_BRANCH,
  };
  return (
    <html lang="en" data-admin>
      <body>
        <AdminConfigProvider value={config}>
          <ToastProvider>
            <AdminChrome
              userMenu={
                <Suspense fallback={<UserMenuSkeleton />}>
                  <UserMenu />
                </Suspense>
              }
            >
              {children}
            </AdminChrome>
          </ToastProvider>
        </AdminConfigProvider>
      </body>
    </html>
  );
}
