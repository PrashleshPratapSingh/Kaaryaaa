"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useState } from "react";

export function LandingNav() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-kaarya-cream border-b-4 border-black px-4 md:px-6 py-4">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 md:w-10 md:h-10 bg-kaarya-yellow border-2 border-black flex items-center justify-center font-archivo text-lg md:text-xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            K
          </div>
          <span className="font-archivo text-xl md:text-2xl tracking-tighter uppercase">
            KaarYA
          </span>
        </div>

        <div className="hidden md:flex items-center gap-8">
          <a
            href="#features"
            className="font-bold uppercase text-sm hover:text-kaarya-purple transition-colors"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            className="font-bold uppercase text-sm hover:text-kaarya-purple transition-colors"
          >
            How it works
          </a>
          <a
            href="/sign-in"
            className="font-bold uppercase text-sm hover:text-kaarya-purple transition-colors"
          >
            Sign in
          </a>
          <a href="/post-gig" className="brutal-btn py-2 text-xs">
            Post a gig
          </a>
        </div>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="md:hidden p-2 border-2 border-black bg-white brutal-shadow active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
          aria-label="Toggle menu"
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-full left-0 right-0 bg-kaarya-cream border-b-4 border-black p-6 flex flex-col gap-6 md:hidden font-archivo"
          >
            <a
              href="#features"
              onClick={() => setOpen(false)}
              className="text-xl uppercase border-b-2 border-black pb-2"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setOpen(false)}
              className="text-xl uppercase border-b-2 border-black pb-2"
            >
              How it works
            </a>
            <a
              href="/sign-in"
              onClick={() => setOpen(false)}
              className="text-xl uppercase border-b-2 border-black pb-2"
            >
              Sign in
            </a>
            <a
              href="/post-gig"
              onClick={() => setOpen(false)}
              className="brutal-btn w-full py-4 text-lg text-center"
            >
              Post a gig
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
