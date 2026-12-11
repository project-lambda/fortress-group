import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "../globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Splash from "@/components/Splash";
import Announcement from "@/components/Announcement";
import FloatingContact from "@/components/FloatingContact";
import ScrollToTop from "@/components/ScrollToTop";
import { company, settings } from "@/lib/data";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-display",
});
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });

const { seo, defaultTheme } = settings;
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://emroze.dev/fortress-group";

// Site-wide SEO comes from content/settings.json (edited at /admin/settings); page titles fill the template.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: seo.title, template: `%s — ${company.name}` },
  description: seo.description,
  openGraph: { type: "website", siteName: company.name, title: seo.title, description: seo.description, ...(seo.ogImage ? { images: [seo.ogImage] } : {}) },
};

// Runs before first paint: a theme the visitor chose with the toggle wins, otherwise settings.defaultTheme applies.
const THEME_SCRIPT = `var t=null;try{t=localStorage.getItem('fg:theme')}catch(e){}if((t||${JSON.stringify(defaultTheme)})==='light')document.documentElement.setAttribute('data-theme','light')`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="grain">
        <SmoothScroll>
          <Splash />
          <ScrollToTop />
          <Announcement />
          <Navbar />
          <main>{children}</main>
          <Footer />
          <FloatingContact />
        </SmoothScroll>
      </body>
    </html>
  );
}
