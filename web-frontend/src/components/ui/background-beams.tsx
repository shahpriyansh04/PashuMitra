import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";

export const BackgroundBeams = ({ className }: { className?: string }) => {
  const [mousePosition, setMousePosition] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      if (ref.current) {
        const rect = ref.current.getBoundingClientRect();
        setMousePosition({
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        });
      }
    };

    const element = ref.current;
    if (element) {
      element.addEventListener("mousemove", handleMouseMove);
    }

    return () => {
      if (element) {
        element.removeEventListener("mousemove", handleMouseMove);
      }
    };
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        "h-full w-full absolute inset-0 overflow-hidden",
        className
      )}
    >
      <svg className="absolute w-full h-full pointer-events-none">
        <defs>
          <radialGradient
            id="paint0_radial"
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform={`translate(${mousePosition.x} ${mousePosition.y}) rotate(90) scale(400)`}
          >
            <stop stopColor="#10b981" stopOpacity="0.2" />
            <stop offset="0.5" stopColor="#14b8a6" stopOpacity="0.1" />
            <stop offset="1" stopColor="#06b6d4" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="url(#paint0_radial)"
          className="transition-all duration-300 ease-out"
        />
      </svg>

      {/* Animated beams */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute h-px w-[40%] bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent"
          style={{
            top: `${20 + i * 15}%`,
            left: "-40%",
          }}
          animate={{
            left: ["0%", "100%"],
            opacity: [0, 1, 0],
          }}
          transition={{
            duration: 3 + i * 0.5,
            repeat: Infinity,
            delay: i * 0.8,
            ease: "linear",
          }}
        />
      ))}
    </div>
  );
};
