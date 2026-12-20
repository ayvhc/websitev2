import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "AMS Printhead Research | Yihung Chen",
  description: "Freeform 3D printing with frontal polymerization: an active-mixing printhead with in-situ optical sensing and closed-loop concentration control.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
