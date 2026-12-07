"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import Rings from "@/components/rings";

/**
 * The scene behind the public pages. It lives in the (public) layout, which Next.js keeps mounted between the front
 * page, sign-in and signed-out, so one set of rings carries across: pointing at Log in lines them up, opening sign-in
 * keeps them lined up and moves them beside the card, and going back home lets them tumble again.
 */
interface Scene {
  setHover: (on: boolean) => void;
  setLaunch: (on: boolean) => void;
}
const SceneContext = createContext<Scene>({ setHover: () => {}, setLaunch: () => {} });
export const useScene = () => useContext(SceneContext);

/** Props that line the rings up while a Log in control is pointed at or focused. */
export function useLineUp() {
  const { setHover } = useScene();
  return { onPointerEnter: () => setHover(true), onPointerLeave: () => setHover(false), onFocus: () => setHover(true), onBlur: () => setHover(false) };
}

export default function PublicScene({ children }: { children: ReactNode }) {
  const path = usePathname();
  const signIn = path === "/sign-in";
  const [hover, setHover] = useState(false);
  const [launch, setLaunch] = useState(false);
  useEffect(() => { setHover(false); setLaunch(false); }, [path]);
  const scene = useMemo(() => ({ setHover, setLaunch }), []);

  return (
    <SceneContext.Provider value={scene}>
      <main className={signIn ? "scene auth" : "scene landing"}>
        <Rings place={signIn ? "side" : "hero"} align={signIn || hover} launch={launch} />
        <header className="topbar">
          <Link href="/" className="mark" aria-label="44.01 Calibration, home">44.01<span>Calibration</span></Link>
          {path === "/" && <TopLogin />}
        </header>
        {children}
      </main>
    </SceneContext.Provider>
  );
}

function TopLogin() {
  const lineUp = useLineUp();
  return <Link href="/sign-in" className="btn-glass" {...lineUp}>Log in</Link>;
}
