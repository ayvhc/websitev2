import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PerspectiveSwitch } from "./components/PerspectiveSwitch";
import { ProjectTransition } from "./components/ProjectTransition";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Mono only labels engineer pages, so it loads when used instead of being
// preloaded on every page.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Yihung Chen",
  description:
    "The portfolio and investment philosophy of Yihung Chen, engineer, early-stage investor, and entrepreneur.",
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "Yihung Chen",
    description:
      "Engineer, early-stage investor, and entrepreneur. Explore Yihung Chen's approach to founders, teams, and meaningful problems.",
    type: "website",
    images: [{ url: "/og.png", width: 1731, height: 909, alt: "Yihung Chen portfolio" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Yihung Chen",
    description: "Engineer, early-stage investor, and entrepreneur.",
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var path = window.location.pathname;
                  var isEngineer = path === '/engineer' || path.indexOf('/engineer/') === 0;
                  document.documentElement.dataset.perspective = isEngineer ? 'engineer' : 'investor';
                  if (path === '/' || isEngineer || path.indexOf('/journey') === 0) {
                    var perspectiveTheme = isEngineer ? 'dark' : 'light';
                    document.documentElement.dataset.theme = perspectiveTheme;
                    document.documentElement.style.colorScheme = perspectiveTheme;
                    return;
                  }
                  var saved = window.localStorage.getItem('yihung-theme');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  var theme = saved === 'dark' || (!saved && prefersDark) ? 'dark' : 'light';
                  document.documentElement.dataset.theme = theme;
                  document.documentElement.style.colorScheme = theme;
                } catch (_) {
                  document.documentElement.dataset.theme = 'light';
                  document.documentElement.style.colorScheme = 'light';
                }
              })();
            `,
          }}
        />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <PerspectiveSwitch><ProjectTransition>{children}</ProjectTransition></PerspectiveSwitch>
      </body>
    </html>
  );
}
