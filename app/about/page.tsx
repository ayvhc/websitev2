import { DockNav } from "../components/DockNav";
import { AboutWalk } from "./AboutWalk";

export default function AboutPage() {
  return (
    <>
      <AboutWalk />
      <DockNav current="About" />
    </>
  );
}
