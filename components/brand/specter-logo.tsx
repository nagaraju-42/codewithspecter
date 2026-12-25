import React from "react";
import { cn } from "@/lib/utils";

interface SpecterLogoProps {
  showText?: boolean;
  className?: string;
  textClassName?: string;
}

export function SpecterLogo({
  showText = true,
  className,
  textClassName,
}: SpecterLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect
          x="13"
          y="2"
          width="6"
          height="10"
          rx="3"
          className="fill-current"
        />
        <rect
          x="13"
          y="20"
          width="6"
          height="10"
          rx="3"
          className="fill-current"
        />
        <rect
          x="2"
          y="13"
          width="10"
          height="6"
          rx="3"
          transform="rotate(-30 7 16)"
          className="fill-current"
        />
        <rect
          x="20"
          y="13"
          width="10"
          height="6"
          rx="3"
          transform="rotate(-30 25 16)"
          className="fill-current"
        />
        <rect
          x="2"
          y="13"
          width="10"
          height="6"
          rx="3"
          transform="rotate(30 7 16)"
          className="fill-[#6C47FF]"
        />
        <rect
          x="20"
          y="13"
          width="10"
          height="6"
          rx="3"
          transform="rotate(30 25 16)"
          className="fill-[#FF6000]"
        />
      </svg>
      {showText && (
        <span
          className={cn(
            "font-josefin font-extrabold text-xl md:text-2xl tracking-tight text-black dark:text-white",
            textClassName
          )}
        >
          CodeWithSpecter
        </span>
      )}
    </span>
  );
}
