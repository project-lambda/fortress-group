"use client";
import { createContext, useContext, type ReactNode } from "react";

export interface AdminConfig {
  /** Vercel deployment that rebuilds on every push (Preview button) */
  previewUrl: string;
  /** public site */
  siteUrl: string;
  /** raw.githubusercontent.com base for public/images on the content branch, so new uploads show before a redeploy */
  mediaBase: string;
  /** "main" or a throwaway test branch */
  contentBranch: string;
}

const Ctx = createContext<AdminConfig>({ previewUrl: "#", siteUrl: "#", mediaBase: "/images/", contentBranch: "main" });

export function AdminConfigProvider({ value, children }: { value: AdminConfig; children: ReactNode }) {
  return <Ctx value={value}>{children}</Ctx>;
}

export const useAdminConfig = () => useContext(Ctx);

/** Absolute URL of an image stored as "/images/<file>" (or any other src), through the content branch. */
export function useImageUrl() {
  const { mediaBase } = useAdminConfig();
  return (src: string | null | undefined) => (!src ? "" : src.startsWith("/images/") ? mediaBase + src.slice("/images/".length) : src);
}
