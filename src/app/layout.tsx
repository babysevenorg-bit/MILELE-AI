import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { AppProviders } from "@/components/app-providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetMono = JetBrains_Mono({
  variable: "--font-mono-jet",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "MILELE AI — Intelligence Without Boundaries",
  description:
    "Experience a smarter way to work, create and explore with AI. Powerful cloud intelligence today, with offline AI capabilities through MILELE mobile.",
  keywords: [
    "MILELE AI",
    "AI assistant",
    "cloud AI",
    "on-device AI",
    "offline AI",
    "NVIDIA AI",
    "OpenRouter",
    "intelligence without boundaries",
  ],
  authors: [{ name: "MILELE AI" }],
  applicationName: "MILELE AI",
  icons: { icon: "/logo.svg" },
  openGraph: {
    title: "MILELE AI — Intelligence Without Boundaries",
    description:
      "Powerful cloud intelligence today, with offline AI capabilities through MILELE mobile.",
    siteName: "MILELE AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MILELE AI — Intelligence Without Boundaries",
    description:
      "Powerful cloud intelligence today, with offline AI capabilities through MILELE mobile.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${jetMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <AppProviders>{children}</AppProviders>
          <Toaster />
          <SonnerToaster position="bottom-right" richColors closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
