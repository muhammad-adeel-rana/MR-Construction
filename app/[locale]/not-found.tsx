"use client";
import { usePathname } from "next/navigation";
export default function Missing() {
  const ur = usePathname().startsWith("/ur");
  return (
    <main className="wrap">
      <h1>404</h1>
      <a href={ur ? "/ur" : "/en"}>{ur ? "صفحہ اول" : "Return home"}</a>
    </main>
  );
}
