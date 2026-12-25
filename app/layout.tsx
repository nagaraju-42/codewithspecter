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

const lexend = Lexend({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-lexend",
});

const josefin = Josefin_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-josefin",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-playfair",
});

const nanum = Nanum_Pen_Script({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-nanum",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "CodeWithSpecter | Java Series, DSA Vault & Preparation Workspace",
  description:
    "24/7 coding workspace for the @HeyNagaraju Java YouTube series: solved problems, clean Java code, DSA sheets, study roadmaps, notes, and interview prep.",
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
