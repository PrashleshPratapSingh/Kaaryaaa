import type { ButtonHTMLAttributes } from "react";
import { clsx } from "clsx";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "black" | "white" | "yellow";
};

export function Button({ variant = "black", className, ...rest }: Props) {
  return (
    <button
      {...rest}
      className={clsx(
        "brutal-btn rounded-xl px-6 py-3 font-bold",
        variant === "black" && "bg-black text-white",
        variant === "white" && "bg-white text-black",
        variant === "yellow" && "bg-[#FFE500] text-black",
        className
      )}
    />
  );
}
