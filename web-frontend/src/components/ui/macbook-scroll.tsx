"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { MotionValue, motion, useScroll, useTransform } from "framer-motion";
import { cn } from "../../lib/utils";
import {
  Monitor,
  ChevronUp,
  Search,
  Globe,
  Command,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Volume2,
  Mic,
  Sun,
  Moon,
  SkipForward,
} from "lucide-react";

export const MacbookScroll = ({
  src,
  showGradient,
  title,
  badge,
}: {
  src?: string;
  showGradient?: boolean;
  title?: string | React.ReactNode;
  badge?: React.ReactNode;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (window && window.innerWidth < 768) {
      setIsMobile(true);
    }
  }, []);

  const scaleX = useTransform(
    scrollYProgress,
    [0, 0.3],
    [1.2, isMobile ? 1 : 1.5]
  );
  const scaleY = useTransform(
    scrollYProgress,
    [0, 0.3],
    [0.6, isMobile ? 1 : 1.5]
  );
  const translate = useTransform(scrollYProgress, [0, 1], [0, 1500]);
  const rotate = useTransform(scrollYProgress, [0.1, 0.12, 0.3], [-28, -28, 0]);
  const textTransform = useTransform(scrollYProgress, [0, 0.3], [0, 100]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);

  return (
    <div
      ref={ref}
      className="min-h-[200vh] flex flex-col items-center py-0 md:py-80 justify-start flex-shrink-0 [perspective:800px] transform md:scale-100 scale-[0.35] sm:scale-50"
    >
      <motion.h2
        style={{
          translateY: textTransform,
          opacity: textOpacity,
        }}
        className="dark:text-white text-neutral-800 text-3xl font-bold mb-20 text-center"
      >
        {title || (
          <span className="text-5xl font-bold text-white">
            Experience the Future of Farming
          </span>
        )}
      </motion.h2>
      {/* Lid */}
      <Lid
        src={src}
        scaleX={scaleX}
        scaleY={scaleY}
        rotate={rotate}
        translate={translate}
      />
      {/* Base area */}
      <div className="h-[22rem] w-[32rem] bg-[#272729] rounded-2xl overflow-hidden relative -z-10">
        {/* above keyboard bar */}
        <div className="h-10 w-full relative">
          <div className="absolute inset-x-0 mx-auto w-[80%] h-4 bg-[#050505]" />
        </div>
        <div className="flex relative">
          <div className="mx-auto w-[10%] overflow-hidden  h-full">
            <SpeakerGrid />
          </div>
          <div className="mx-auto w-[80%] h-full">
            <Keypad />
          </div>
          <div className="mx-auto w-[10%] overflow-hidden  h-full">
            <SpeakerGrid />
          </div>
        </div>
        <Trackpad />
        <div className="h-2 w-20 mx-auto bg-gradient-to-t from-[#272729] to-[#050505] inset-x-0 bottom-0 absolute rounded-t-xl" />
      </div>
    </div>
  );
};

export const Lid = ({
  scaleX,
  scaleY,
  rotate,
  translate,
  src,
}: {
  scaleX: MotionValue<number>;
  scaleY: MotionValue<number>;
  rotate: MotionValue<number>;
  translate: MotionValue<number>;
  src?: string;
}) => {
  return (
    <div className="relative [perspective:800px]">
      <div
        style={{
          transform: "perspective(800px) rotateX(-25deg) translateZ(0px)",
          transformOrigin: "bottom",
          transformStyle: "preserve-3d",
        }}
        className="h-[12rem] w-[32rem] bg-[#010101] rounded-2xl p-2 relative"
      >
        <div
          style={{
            boxShadow: "0px 2px 0px 2px var(--neutral-900) inset",
          }}
          className="absolute inset-0 bg-[#010101] rounded-2xl flex items-center justify-center"
        >
          <span className="text-white">
            <Monitor className="w-10 h-10 text-emerald-500 opacity-50" />
          </span>
        </div>
      </div>
      <motion.div
        style={{
          scaleX: scaleX,
          scaleY: scaleY,
          rotateX: rotate,
          translateY: translate,
          transformStyle: "preserve-3d",
          transformOrigin: "top",
        }}
        className="h-[22rem] w-[32rem] absolute inset-0 bg-[#010101] rounded-2xl p-2"
      >
        <div className="absolute inset-0 bg-[#272729] rounded-2xl" />

        <div className="absolute inset-0 bg-emerald-900/20 rounded-2xl overflow-hidden">
          {src ? (
            <img
              src={src}
              alt="pashumitra dashboard"
              className="object-cover object-left-top absolute inset-0 h-full w-full"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-white font-bold text-2xl bg-gradient-to-br from-slate-900 to-slate-800">
              PashuMitra Dashboard
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export const Trackpad = () => {
  return (
    <div
      className="w-[40%] mx-auto h-32  rounded-xl my-1"
      style={{
        boxShadow: "0px 0px 1px 1px #00000020 inset",
      }}
    ></div>
  );
};

export const Keypad = () => {
  return (
    <div className="h-full rounded-md bg-[#050505] mx-1 p-1">
      {/* First Row */}
      <div className="flex justify-between">
        {Array.from({ length: 14 }).map((_, i) => (
          <Key key={i} />
        ))}
      </div>
      {/* Second Row */}
      <div className="flex justify-between my-0.5">
        <Key className="w-8" />
        {Array.from({ length: 12 }).map((_, i) => (
          <Key key={i} />
        ))}
        <Key className="w-8" />
      </div>
      {/* Third Row */}
      <div className="flex justify-between my-0.5">
        <Key className="w-10" />
        {Array.from({ length: 11 }).map((_, i) => (
          <Key key={i} />
        ))}
        <Key className="w-12" />
      </div>
      {/* Fourth Row */}
      <div className="flex justify-between my-0.5">
        <Key className="w-12" />
        {Array.from({ length: 10 }).map((_, i) => (
          <Key key={i} />
        ))}
        <Key className="w-14" />
      </div>
      {/* Fifth Row */}
      <div className="flex justify-between my-0.5">
        {Array.from({ length: 12 }).map((_, i) => (
          <Key key={i} />
        ))}
      </div>
    </div>
  );
};

export const Key = ({ className }: { className?: string }) => {
  return (
    <div
      className={cn(
        "h-6 w-6 bg-neutral-800 rounded-[3px] border-[0.5px] border-neutral-900 mx-[1px]",
        className
      )}
    ></div>
  );
};

export const SpeakerGrid = () => {
  return (
    <div
      className="flex px-0.5 gap-0.5 mt-2 h-40"
      style={{
        backgroundImage:
          "radial-gradient(circle, #080808 0.5px, transparent 0.5px)",
        backgroundSize: "3px 3px",
      }}
    ></div>
  );
};
