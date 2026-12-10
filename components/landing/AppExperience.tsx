"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Heart,
  MessageCircle,
  Play,
  Star,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

type Tab = {
  title: string;
  icon: LucideIcon;
  description: string;
};

const tabs: Tab[] = [
  {
    title: "Discovery",
    icon: Zap,
    description:
      "Swipe through micro-gigs designed specially for students. From campus errands to remote dev tasks.",
  },
  {
    title: "Chat",
    icon: MessageCircle,
    description:
      "Discuss gig details, agree the scope, and iron out the specifics directly with your counterparty.",
  },
  {
    title: "Portfolio",
    icon: Trophy,
    description:
      "Your work earns you verifiable badges and stats. Build a career while you're still in college.",
  },
];

const gigTitles = ["Logo Revamp", "Video Edit", "Copywriting", "App Feedback"];
const skills = ["UI Design", "React Native"];

export function AppExperience() {
  const [active, setActive] = useState(0);
  const [swipes, setSwipes] = useState(0);

  return (
    <section className="py-16 md:py-24 px-4 md:px-6 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-center">
          <div className="w-full lg:w-1/3 space-y-4 md:space-y-6">
            <h2 className="font-archivo text-3xl md:text-5xl uppercase mb-8 leading-tight">
              See it
              <br />
              in action
            </h2>
            <div className="grid grid-cols-3 lg:grid-cols-1 gap-2 sm:gap-4 md:gap-6">
              {tabs.map(({ title, icon: Icon }, i) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => setActive(i)}
                  className={`flex flex-col lg:flex-row items-center gap-2 md:gap-4 p-3 md:p-6 border-4 border-black brutal-shadow transition-all ${
                    active === i
                      ? "bg-kaarya-yellow translate-x-1 translate-y-1 shadow-none"
                      : "bg-white hover:bg-gray-50"
                  }`}
                >
                  <span
                    className={`w-8 h-8 md:w-12 md:h-12 border-2 border-black flex items-center justify-center shrink-0 ${
                      active === i ? "bg-black text-white" : "bg-gray-100"
                    }`}
                  >
                    <Icon size={18} className="md:w-6 md:h-6" />
                  </span>
                  <h4 className="font-archivo text-[10px] sm:text-xs md:text-xl uppercase leading-tight text-center lg:text-left">
                    {title}
                  </h4>
                </button>
              ))}
            </div>
            <p className="hidden lg:block text-gray-600 font-medium mt-6">
              {tabs[active].description}
            </p>
          </div>

          <div className="w-full lg:w-2/3 h-[450px] md:h-[600px] border-4 border-black brutal-shadow-lg rounded-3xl bg-kaarya-cream relative overflow-hidden flex items-center justify-center p-4 md:p-8">
            <AnimatePresence mode="wait">
              {active === 0 && (
                <motion.div
                  key="discovery"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.1 }}
                  className="w-full h-full flex items-center justify-center relative touch-none"
                >
                  <div className="relative w-56 h-72 md:w-72 md:h-96">
                    <motion.div
                      key={swipes}
                      drag="x"
                      dragConstraints={{ left: 0, right: 0 }}
                      onDragEnd={(_, info) => {
                        if (Math.abs(info.offset.x) > 50) {
                          setSwipes((s) => s + 1);
                        }
                      }}
                      className="absolute inset-0 bg-white border-2 border-black rounded-2xl brutal-shadow p-4 md:p-6 flex flex-col cursor-grab active:cursor-grabbing"
                    >
                      <div className="w-full h-24 md:h-32 bg-gray-100 border border-black rounded-lg mb-4 overflow-hidden">
                        {/* plain img: matches original (URL changes per swipe) */}
                        <img
                          src={`https://picsum.photos/seed/gig-swipe-${swipes}/400/300`}
                          alt="Gig"
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <h4 className="font-archivo text-lg md:text-2xl mb-1 truncate">
                        {gigTitles[swipes % 4]}
                      </h4>
                      <p className="text-xs md:text-sm font-bold text-gray-500 mb-4">
                        {`₹${500 + (swipes % 5) * 500}`}
                      </p>
                      <div className="mt-auto flex justify-between">
                        <div className="p-2 md:p-3 border-2 border-black rounded-full text-red-500 bg-white">
                          <Heart size={18} />
                        </div>
                        <div className="p-2 md:p-3 border-2 border-black rounded-full text-green-500 bg-white">
                          <Zap size={18} fill="currentColor" />
                        </div>
                      </div>
                    </motion.div>
                    <div className="absolute inset-0 bg-gray-200 border-2 border-black rounded-2xl -z-10 translate-x-2 translate-y-2" />
                  </div>
                  <div className="absolute bottom-4 text-[10px] md:text-xs font-black uppercase tracking-widest bg-black text-white px-2 py-1">
                    Swipe card
                  </div>
                </motion.div>
              )}

              {active === 1 && (
                <motion.div
                  key="chat"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="w-full max-w-xs md:max-w-sm flex flex-col gap-4"
                >
                  <div className="bg-white border-2 border-black p-3 md:p-4 rounded-xl rounded-bl-none brutal-shadow self-start max-w-[85%]">
                    <p className="text-xs md:text-sm font-bold">
                      Hey Arjun! Can you help with the logo?
                    </p>
                  </div>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.5 }}
                    className="bg-kaarya-yellow border-2 border-black p-3 md:p-4 rounded-xl rounded-br-none brutal-shadow self-end max-w-[85%]"
                  >
                    <p className="text-xs md:text-sm font-bold">
                      {"Sure! What's the vibe? ⚡️"}
                    </p>
                  </motion.div>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 1 }}
                    className="bg-white border-2 border-black p-3 md:p-4 rounded-xl rounded-bl-none brutal-shadow self-start flex items-center gap-3 w-full"
                  >
                    <div className="w-6 h-6 md:w-8 md:h-8 rounded-full bg-kaarya-purple border border-black flex items-center justify-center text-white shrink-0">
                      <Play size={12} fill="currentColor" />
                    </div>
                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: "100%" }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          ease: "linear",
                        }}
                        className="h-full bg-black"
                      />
                    </div>
                  </motion.div>
                </motion.div>
              )}

              {active === 2 && (
                <motion.div
                  key="portfolio"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.2 }}
                  className="w-full max-w-sm md:max-w-lg grid grid-cols-2 gap-4"
                >
                  <div className="bg-white border-4 border-black p-4 md:p-6 brutal-shadow flex flex-col items-center text-center">
                    <div className="w-10 h-10 md:w-16 md:h-16 bg-kaarya-yellow border-2 border-black flex items-center justify-center mb-4">
                      <Trophy size={20} className="md:w-8 md:h-8" />
                    </div>
                    <div className="font-archivo text-2xl md:text-3xl">12</div>
                    <div className="text-[8px] md:text-[10px] font-black uppercase">
                      Gigs Done
                    </div>
                  </div>
                  <div className="bg-black text-white border-4 border-black p-4 md:p-6 brutal-shadow flex flex-col items-center text-center">
                    <div className="w-10 h-10 md:w-16 md:h-16 bg-kaarya-purple border-2 border-white flex items-center justify-center mb-4">
                      <Star size={20} className="md:w-8 md:h-8" />
                    </div>
                    <div className="font-archivo text-2xl md:text-3xl">4.9</div>
                    <div className="text-[8px] md:text-[10px] font-black uppercase">
                      Rating
                    </div>
                  </div>
                  <div className="col-span-2 bg-white border-4 border-black p-4 md:p-6 brutal-shadow">
                    <h5 className="font-black uppercase text-[10px] md:text-xs mb-4">
                      Skills
                    </h5>
                    <div className="space-y-4">
                      {skills.map((skill, i) => (
                        <div key={skill}>
                          <div className="flex justify-between text-[8px] md:text-[10px] font-black uppercase mb-1">
                            <span>{skill}</span>
                            <span>{80 - i * 10}%</span>
                          </div>
                          <div className="h-3 md:h-4 bg-gray-100 border-2 border-black p-0.5">
                            <motion.div
                              initial={{ width: 0 }}
                              whileInView={{ width: `${80 - i * 10}%` }}
                              transition={{ duration: 1, ease: "easeOut" }}
                              className="h-full bg-kaarya-purple"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
