"use client";
import { links } from "@/copy";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  Menu,
  X,
  UserRound,
  Globe2,
} from "lucide-react";
export default function Header({
  path,
  ur,
  services,
}: {
  path: string;
  ur: boolean;
  services: string[][];
}) {
  const [menu, toggle] = useState(false),
    [drop, open] = useState(false),
    [solid, set] = useState(false);
  const base = ur ? "/ur" : "/en",
    i = ur ? 2 : 1;
  useEffect(() => {
    function scroll() {
      set(window.scrollY > 30);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        open(false);
        toggle(false);
      }
    }
    scroll();
    window.addEventListener("scroll", scroll);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("keydown", key);
    };
  }, []);
  return (
    <header className={path || solid || menu ? "solid" : ""}>
      <a className="logo" href={base} aria-label="MR Constructions">
        <span />
      </a>
      <nav className={menu ? "opened" : ""}>
        {links.slice(0, 7).map(([key, ...label]) => (
          <div
            key={key}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) open(false);
            }}
          >
            <a
              className={path.split("/")[0] === key ? "active" : ""}
              href={base + "/" + key}
            >
              {label[i - 1]}
            </a>
            {key === "services" && (
              <>
                <button
                  aria-label="Services menu"
                  aria-expanded={drop}
                  onClick={() => open(!drop)}
                >
                  <ChevronDown size={14} />
                </button>
                {drop && (
                  <aside>
                    {services.map(([slug, title]) => (
                      <a key={slug} href={base + "/services/" + slug}>
                        {title}
                      </a>
                    ))}
                  </aside>
                )}
              </>
            )}
          </div>
        ))}
        <a className="mobile" href={base + "/login"}>
          {links[8][i]}
        </a>
      </nav>
      <div className="tools">
        <a lang={ur ? "en" : "ur"} href={(ur ? "/en/" : "/ur/") + path}>
          <Globe2 size={17} />
          {ur ? "EN" : "اردو"}
        </a>
        <a className="portal" href={base + "/login"}>
          <UserRound size={17} />
          {links[8][i]}
        </a>
        <a className="btn" href={base + "/request-quote"}>
          {links[7][i]}
          <ArrowUpRight />
        </a>
        <button
          className="mobile"
          aria-label="Menu"
          aria-expanded={menu}
          onClick={() => toggle(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
