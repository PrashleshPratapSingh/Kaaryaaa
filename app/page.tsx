import { AppExperience } from "@/components/landing/AppExperience";
import { CtaSection } from "@/components/landing/CtaSection";
import { Features } from "@/components/landing/Features";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { LandingNav } from "@/components/landing/LandingNav";
import { Marquee } from "@/components/landing/Marquee";

export default function Home() {
  const clerkEnabled = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  return (
    <div className="landing-root min-h-screen bg-kaarya-cream font-inter text-kaarya-black selection:bg-kaarya-yellow selection:text-black">
      <LandingNav clerkEnabled={clerkEnabled} />
      <Hero />
      <Marquee />
      <Features />
      <HowItWorks />
      <AppExperience />
      <CtaSection />
      <Footer />
    </div>
  );
}
