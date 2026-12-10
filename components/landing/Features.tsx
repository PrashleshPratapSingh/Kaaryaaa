"use client";

import { motion } from "framer-motion";
import {
  CirclePlus,
  MessageCircle,
  Trophy,
  Users,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";

type Feature = {
  icon: LucideIcon;
  color: string;
  title: string;
  description: string;
};

const features: Feature[] = [
  {
    icon: Zap,
    color: "bg-white",
    title: "Micro-Gig Discovery",
    description:
      "A Tinder-style swipeable deck for discovering micro-gigs. Filter by category, budget, and skills.",
  },
  {
    icon: MessageCircle,
    color: "bg-white",
    title: "Direct coordination",
    description:
      "Once escrow is funded, reach your counterparty directly by email — every gig detail stays tracked on your dashboard.",
  },
  {
    icon: Trophy,
    color: "bg-kaarya-yellow",
    title: "Verifiable Portfolio",
    description:
      "Every gig you complete is added to your on-chain portfolio. Show, don't just tell.",
  },
  {
    icon: Wallet,
    color: "bg-white",
    title: "Instant Payments",
    description:
      "Unified wallet for all earnings. Track every transaction and withdraw instantly to UPI.",
  },
  {
    icon: Users,
    color: "bg-kaarya-purple text-white",
    title: "Exclusive Community",
    description:
      "India's first student-only network. High trust, low friction, zero gatekeeping.",
  },
  {
    icon: CirclePlus,
    color: "bg-white",
    title: "Fast Gigs",
    description:
      "Post a gig in 6 simple steps. Hire your peers in minutes, not days.",
  },
];

function FeatureCard({ icon: Icon, color, title, description }: Feature) {
  return (
    <motion.div
      whileHover={{ y: -10 }}
      className={`p-8 border-4 border-black brutal-shadow-lg ${color} flex flex-col gap-4`}
    >
      <div className="w-16 h-16 bg-white border-2 border-black flex items-center justify-center brutal-shadow">
        <Icon size={32} />
      </div>
      <h3 className="font-archivo text-3xl uppercase leading-tight">{title}</h3>
      <p className="font-medium text-gray-800">{description}</p>
    </motion.div>
  );
}

export function Features() {
  return (
    <section id="features" className="scroll-mt-24 py-24 px-6 bg-white border-y-4 border-black">
      <div className="max-w-7xl mx-auto">
        <div className="mb-20">
          <h2 className="font-archivo text-5xl md:text-7xl uppercase mb-6">
            Built for the
            <br />
            <span className="bg-kaarya-yellow px-4 italic-small">
              next-gen workforce
            </span>
          </h2>
          <p className="text-xl max-w-2xl font-medium">
            We've rethinking how students gig. No corporate jargon. No BS.
            Just pure work and skill-building.
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((f) => (
            <FeatureCard key={f.title} {...f} />
          ))}
        </div>
      </div>
    </section>
  );
}
