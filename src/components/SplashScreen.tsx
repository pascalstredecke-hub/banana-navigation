"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LogoMark } from "@/components/ui/Logo";

/** Animierter Start-Splash (einmal pro Sitzung). */
export function SplashScreen() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem("banana.splash") === "1";
      sessionStorage.setItem("banana.splash", "1");
    } catch {
      /* ignore */
    }
    if (seen) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 1700);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="grid-bg fixed inset-0 z-[100] flex flex-col items-center justify-center bg-night"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.5 }}
          aria-hidden="true"
        >
          <motion.div initial={{ scale: 0.6, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 160, damping: 14 }}>
            <LogoMark className="h-24 w-24 drop-shadow-[0_0_30px_rgb(255_62_165/0.6)]" />
          </motion.div>
          <motion.h1
            className="mt-6 font-display text-3xl font-bold tracking-[0.3em]"
            initial={{ opacity: 0, y: 12, letterSpacing: "0.6em" }}
            animate={{ opacity: 1, y: 0, letterSpacing: "0.3em" }}
            transition={{ delay: 0.25, duration: 0.6 }}
          >
            BANANA <span className="neon-text">NAV</span>
          </motion.h1>
          <motion.p className="mt-2 text-xs uppercase tracking-[0.5em] text-neon-cyan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
            Drive different.
          </motion.p>
          <motion.div className="mt-10 h-[3px] w-40 overflow-hidden rounded-full bg-white/10">
            <motion.div className="h-full bg-gradient-to-r from-neon-pink via-neon-violet to-neon-cyan" initial={{ x: "-100%" }} animate={{ x: "0%" }} transition={{ duration: 1.3, ease: "easeInOut" }} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
