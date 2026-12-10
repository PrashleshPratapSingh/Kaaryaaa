import { Fragment } from "react";
import { CirclePlus, MessageCircle, Users, Zap } from "lucide-react";

const items = [
  { icon: Zap, label: "Design gigs" },
  { icon: Users, label: "Dev micro-tasks" },
  { icon: MessageCircle, label: "Video editing" },
  { icon: CirclePlus, label: "Content writing" },
];

export function Marquee() {
  return (
    <div className="bg-kaarya-black py-4 overflow-hidden border-y-4 border-black">
      <div className="flex items-center gap-12 animate-marquee whitespace-nowrap">
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-4 text-kaarya-yellow font-archivo text-2xl uppercase"
          >
            {items.map(({ icon: Icon, label }) => (
              <Fragment key={label}>
                <Icon size={24} fill="currentColor" />
                <span>{label}</span>
              </Fragment>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
