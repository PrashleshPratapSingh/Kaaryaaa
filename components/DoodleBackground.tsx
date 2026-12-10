export function DoodleBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 hidden overflow-hidden lg:block"
    >
      <svg
        className="absolute left-[5%] top-[18%] w-16 -rotate-12 text-black"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      >
        <path d="M12 2 L14.2 9.8 L22 12 L14.2 14.2 L12 22 L9.8 14.2 L2 12 L9.8 9.8 Z" />
      </svg>
      <svg
        className="absolute left-[8%] top-[52%] w-24 text-black"
        viewBox="0 0 40 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      >
        <path d="M2 12 Q 8 4, 14 12 T 26 12 T 38 12" />
      </svg>
      <svg
        className="absolute left-[4%] top-[78%] w-14 rotate-6 text-black"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeDasharray="4 3"
      >
        <circle cx="12" cy="12" r="9" />
      </svg>
      <svg
        className="absolute right-[6%] top-[24%] w-16 rotate-12 text-black"
        viewBox="0 0 24 24"
        fill="#5B5FFF"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      >
        <path d="M13 2 L4.5 14 L11 14 L9 22 L19.5 9.5 L13 9.5 Z" />
      </svg>
      <svg
        className="absolute right-[9%] top-[58%] w-24 text-black"
        viewBox="0 0 40 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2 12 Q 8 20, 14 12 T 26 12 T 38 12" />
      </svg>
      <svg
        className="absolute right-[4%] top-[82%] w-16 -rotate-6 text-black"
        viewBox="0 0 24 24"
        fill="white"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      >
        <path d="M12 2 L14.2 9.8 L22 12 L14.2 14.2 L12 22 L9.8 14.2 L2 12 L9.8 9.8 Z" />
      </svg>
    </div>
  );
}
