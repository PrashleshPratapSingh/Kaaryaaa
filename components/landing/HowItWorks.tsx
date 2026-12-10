"use client";

import { motion } from "framer-motion";

const steps = [
  {
    step: "01",
    title: "Join the Club",
    desc: "Select your role, pick your skills, and join your campus community.",
  },
  {
    step: "02",
    title: "Browse or Post",
    desc: "Swipe through gigs or post one yourself using our 6-step guided flow.",
  },
  {
    step: "03",
    title: "Do the Work",
    desc: "Use high-context chat to coordinate and deliver via the built-in tracking.",
  },
  {
    step: "04",
    title: "Earn & Grow",
    desc: "Get paid instantly and watch your portfolio stats climb.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 py-24 px-6 bg-kaarya-cream">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
        <div className="relative h-[600px] border-4 border-black brutal-shadow-lg rounded-3xl overflow-hidden bg-white">
          {/* plain img: matches original (referrerPolicy, picsum seed placeholder) */}
          <img
            src="https://picsum.photos/seed/karya_app/800/1200"
            alt="Student gig highlights"
            className="w-full h-full object-cover opacity-80"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent p-12 flex flex-col justify-end text-white">
            <p className="font-archivo text-4xl leading-tight mb-4 uppercase">
              {'"KaarYa changed how I earn during college. I bought my first camera with my gig earnings!"'}
            </p>
            <p className="font-bold">— Rahul S., Design Student</p>
          </div>
        </div>

        <div>
          <h2 className="font-archivo text-5xl uppercase mb-12">
            Seamless
            <br />
            Experience
          </h2>
          <div className="space-y-12">
            {steps.map((s, i) => (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="flex gap-6 items-start"
              >
                <div className="font-archivo text-4xl text-kaarya-yellow stroke-black border-2 border-black px-2 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] bg-black">
                  {s.step}
                </div>
                <div>
                  <h4 className="font-archivo text-2xl uppercase mb-2">
                    {s.title}
                  </h4>
                  <p className="text-gray-600 font-medium">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
