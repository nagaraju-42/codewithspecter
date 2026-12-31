import type { Metadata } from "next";
import {
  Lexend,
  Josefin_Sans,
  Playfair_Display,
  Nanum_Pen_Script,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://codewithspecter.vercel.app";

function getGoogleVerificationToken(): string | undefined {
  const raw = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
  if (!raw) return undefined;
  const match = raw.match(/content=["']([^"']+)["']/i);
  return match ? match[1].trim() : raw;
}

const googleVerificationToken = getGoogleVerificationToken();

const lexend = Lexend({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  variable: "--font-lexend",
});

const josefin = Josefin_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  variable: "--font-josefin",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  variable: "--font-playfair",
});

const nanum = Nanum_Pen_Script({
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
  variable: "--font-nanum",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "CodeWithSpecter",
  title: {
    default:
      "CodeWithSpecter (Code With Specter) — JAVA WITH DSA & Sheets by Nagaraju (@HeyNagaraju)",
    template: "%s | CodeWithSpecter",
  },
  description:
    "CodeWithSpecter (Code With Specter / Specter Code With Nagaraju / @HeyNagaraju) — free 24/7 workspace featuring JAVA WITH DSA YouTube series, DSA Sheets, 20 DSA Patterns, Package Wise DSA, and SQL Sheet.",
  keywords: [
    "CodeWithSpecter",
    "Code With Specter",
    "Specter",
    "Specter Code With Nagaraju",
    "Code With Nagaraju",
    "HeyNagaraju",
    "Nagaraju Mundrathi",
    "JAVA WITH DSA",
    "Java YouTube Series",
    "DSA Sheets",
    "Striver A2Z Sheet",
    "Love Babbar DSA Sheet",
    "20 DSA Patterns",
    "Package Wise DSA",
    "SQL Sheet",
  ],
  authors: [{ name: "Nagaraju (HeyNagaraju)", url: "https://www.youtube.com/@HeyNagaraju" }],
  creator: "Nagaraju (HeyNagaraju)",
  publisher: "CodeWithSpecter",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "CodeWithSpecter",
    title: "CodeWithSpecter — Java Series & DSA Workspace by Nagaraju (@HeyNagaraju)",
    description:
      "Official CodeWithSpecter coding platform by Nagaraju (@HeyNagaraju): YouTube Series notes, curated DSA Sheets, 20 DSA Patterns, Package Wise DSA, and SQL Sheet.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CodeWithSpecter | Code With Nagaraju (@HeyNagaraju)",
    description:
      "Master Java, DSA Sheets, 20 Patterns, Package Wise DSA & SQL with CodeWithSpecter by Nagaraju (@HeyNagaraju).",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  verification: googleVerificationToken
    ? { google: googleVerificationToken }
    : undefined,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${lexend.variable} ${josefin.variable} ${playfair.variable} ${nanum.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased bg-white text-black dark:bg-black dark:text-white">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
