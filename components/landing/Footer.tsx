import { Instagram, Mail } from "lucide-react";

const socialClass =
  "w-12 h-12 border-2 border-black bg-white flex items-center justify-center hover:translate-y-[-2px] brutal-shadow transition-all active:translate-y-[2px] active:shadow-none";
const headingClass =
  "font-archivo text-lg uppercase mb-4 md:mb-6 border-b-2 border-black pb-2";
const listClass =
  "space-y-3 md:space-y-4 font-bold uppercase text-xs md:text-sm";

export function Footer() {
  return (
    <footer className="bg-kaarya-yellow border-t-4 border-black py-12 md:py-16 px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12 mb-12 md:mb-16">
          <div className="col-span-1 sm:col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-10 h-10 bg-black border-2 border-black flex items-center justify-center font-archivo text-xl text-kaarya-yellow shadow-[2px_2px_0px_0px_rgba(255,255,255,0.3)]">
                K
              </div>
              <span className="font-archivo text-2xl tracking-tighter uppercase">
                KaarYA
              </span>
            </div>
            <p className="text-lg md:text-xl font-bold max-w-md mb-8 leading-snug">
              Empowering the next generation of Indian creators, builders, and
              doers. Because every student's work matters.
            </p>
            <div className="flex gap-4">
              <a
                href="https://instagram.com/prashlesh_8055"
                target="_blank"
                rel="noopener noreferrer"
                className={socialClass}
                aria-label="Instagram"
              >
                <Instagram size={24} />
              </a>
              <a
                href="mailto:iamprashlesh@gmail.com"
                className={socialClass}
                aria-label="Email"
              >
                <Mail size={24} />
              </a>
            </div>
          </div>

          <div>
            <h4 className={headingClass}>Navigation</h4>
            <ul className={listClass}>
              <li>
                <a href="#" className="hover:underline">
                  Home
                </a>
              </li>
              <li>
                <a href="#features" className="hover:underline">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:underline">
                  Workflow
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className={headingClass}>Support</h4>
            <ul className={listClass}>
              <li>
                <a href="#" className="hover:underline">
                  Join Beta
                </a>
              </li>
              <li>
                <a href="mailto:iamprashlesh@gmail.com" className="hover:underline">
                  Contact Support
                </a>
              </li>
              <li>
                <a href="#" className="hover:underline">
                  Terms
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t-2 border-black flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] font-black uppercase tracking-widest text-center md:text-left">
          <p>© 2026 KaarYA Student Marketplace. MIT License.</p>
          <div className="flex gap-6 md:gap-8">
            <a href="#" className="hover:underline">
              Privacy
            </a>
            <a href="#" className="hover:underline">
              Terms
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
