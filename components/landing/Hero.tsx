"use client";

import { motion } from "framer-motion";

export function Hero() {
  return (
    <section className="pt-24 md:pt-32 pb-12 md:pb-20 px-4 md:px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-12 gap-8 lg:gap-6 items-start">
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="col-span-12 lg:col-span-7 flex flex-col justify-center py-6 md:py-10"
        >
          <span className="inline-block bg-kaarya-purple text-white px-3 py-1 border-2 border-black font-bold text-[10px] md:text-xs uppercase brutal-shadow mb-6 w-fit">
            India's first student-only gig marketplace
          </span>
          <h1 className="font-archivo text-5xl md:text-8xl leading-[0.9] uppercase mb-8 tracking-tighter">
            Earn while
            <br />
            <span className="bg-kaarya-yellow px-2 inline-block -rotate-1 brutal-border">
              you learn.
            </span>
          </h1>
          <p className="text-lg md:text-xl font-medium text-gray-700 mb-8 md:mb-10 max-w-lg leading-snug">
            Hire peers for micro-gigs, build real portfolios, and get paid
            instantly. Join the exclusive community of 100,000+ students.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <a
              href="/post-gig"
              className="border-2 border-black p-4 flex flex-col items-center justify-center brutal-shadow w-full sm:w-44 hover:translate-x-[-2px] hover:translate-y-[-2px] transition-all cursor-pointer bg-kaarya-yellow"
            >
              <span className="text-[10px] font-black uppercase mb-1">
                Need work done?
              </span>
              <span className="font-black text-lg">POST A GIG</span>
            </a>
            <a
              href="/gigs"
              className="border-2 border-black p-4 flex flex-col items-center justify-center brutal-shadow w-full sm:w-44 hover:translate-x-[-2px] hover:translate-y-[-2px] transition-all cursor-pointer bg-white"
            >
              <span className="text-[10px] font-black uppercase mb-1">
                Want to earn?
              </span>
              <span className="font-black text-lg">BROWSE GIGS</span>
            </a>
          </div>
        </motion.div>

        <div className="col-span-12 lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="col-span-1 sm:col-span-2 bento-card"
          >
            <div className="flex justify-between items-start mb-6">
              <div className="w-10 h-10 rounded-full border-2 border-black bg-kaarya-yellow" />
              <span className="bg-black text-white px-2 py-1 text-[10px] font-bold">
                FEATURED GIG
              </span>
            </div>
            <h3 className="text-2xl font-archivo uppercase leading-tight mb-2">
              Video Editor Needed
            </h3>
            <p className="text-sm font-medium text-gray-600 mb-6">
              Looking for a student to edit a 5-min vlog with subtitles.
            </p>
            <div className="flex justify-between items-end border-t-2 border-black pt-4 mt-auto">
              <span className="text-3xl font-archivo">₹800</span>
              <span className="text-[10px] font-bold bg-gray-100 border border-black px-2 py-1 uppercase">
                VIDEO
              </span>
            </div>
          </motion.div>

          <div className="col-span-1 bento-card bg-black text-kaarya-yellow justify-center h-32 sm:h-auto">
            <div className="text-4xl font-archivo mb-1 leading-none">100K+</div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-white">
              STUDENTS
            </div>
          </div>

          <div className="col-span-1 bento-card bg-kaarya-yellow items-center justify-center text-center h-32 sm:h-auto">
            <div className="text-[10px] font-black uppercase mb-1">Wallet</div>
            <div className="text-2xl font-archivo leading-none">₹4,250</div>
            <div className="text-[9px] mt-2 font-bold bg-white px-2 py-0.5 rounded-full border border-black uppercase">
              PENDING: ₹800
            </div>
          </div>

          <div className="col-span-1 sm:col-span-2 bento-card bg-kaarya-cream">
            <div className="flex gap-1 mb-4 items-center">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-[10px] font-black uppercase">Coordination</span>
            </div>
            <div className="bg-white p-2 text-[11px] font-bold mb-2 border border-black brutal-shadow">
              {'Rahul: "Did you like the latest draft?"'}
            </div>
            <div className="bg-kaarya-yellow p-2 text-[11px] font-bold border border-black ml-4 brutal-shadow self-end">
              {'You: "Yes! Just small tweaks."'}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
