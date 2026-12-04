"use client";

import { MarketingNav } from "./marketing-nav";
import { Hero } from "./hero";
import { OnlineOffline } from "./online-offline";
import { Providers } from "./providers";
import { LocalModels } from "./local-models";
import { PrivacyAccessibility } from "./privacy-accessibility";
import { FeatureShowcase } from "./feature-showcase";
import { Faq } from "./faq";
import { Footer } from "./footer";

export function LandingPage() {
  return (
    <div className="relative flex min-h-screen scroll-smooth flex-col bg-background text-foreground">
      <MarketingNav />

      <main className="flex-1">
        <Hero />
        <OnlineOffline />
        <Providers />
        <LocalModels />
        <PrivacyAccessibility />
        <FeatureShowcase />
        <Faq />
      </main>

      <Footer />
    </div>
  );
}

export default LandingPage;
