"use client";

import { motion } from "framer-motion";
import Link from "next/link";

export function CtaSection() {
  return (
    <section className="bg-kaarya-purple py-16 md:py-24 px-4 md:px-6 text-white overflow-hidden relative">
      <div className="max-w-7xl mx-auto text-center relative z-10">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          className="inline-block p-6 md:p-12 border-4 border-white brutal-shadow-lg bg-black/20 backdrop-blur-sm w-full sm:w-auto"
        >
          <h2 className="font-archivo text-4xl md:text-7xl uppercase mb-8 leading-tight">
            Ready to
            <br />
            <span className="text-kaarya-yellow">start earning?</span>
          </h2>
          <div className="flex flex-col sm:flex-row justify-center gap-4 md:gap-6">
            <Link
              href="/post-gig"
              className="brutal-btn text-black text-lg md:text-xl px-8 md:px-12 py-4 md:py-6 w-full sm:w-auto"
            >
              Post a gig
            </Link>
            <Link
              href="/gigs"
              className="brutal-btn text-black text-lg md:text-xl px-8 md:px-12 py-4 md:py-6 w-full sm:w-auto"
            >
              Browse gigs
            </Link>
          </div>
        </motion.div>
      </div>
      <div className="pointer-events-none absolute top-10 left-10 w-20 h-20 md:w-32 md:h-32 border-4 border-white rotate-12 opacity-10 md:opacity-20" />
      <div className="pointer-events-none absolute bottom-10 right-10 w-40 h-40 md:w-64 md:h-64 rounded-full border-4 border-white opacity-10 md:opacity-20" />
    </section>
  );
}
