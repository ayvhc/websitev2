import { DockNav } from "../components/DockNav";
import { AboutBoard } from "./AboutBoard";

export default function AboutPage() {
  return (
    <main className="about-shell">
      <section className="about-hero" aria-labelledby="about-hero-title">
        <div className="about-hero-copy">
          <h1 id="about-hero-title">About Me.</h1>
          <p className="about-hero-intro">
            <span>Everyone calls me Adam.</span>
            <span>I like robotics. I like helping people.</span>
            <span>My favorite color is blue.</span>
            <span>I’m not fond of cucumbers.</span>
            <span>
              I’m scared of butterflies, but that won’t stop me from someday building
              robots that help people do things they never thought possible.
            </span>
          </p>
        </div>

      </section>

      <AboutBoard />
      <DockNav current="About" />
    </main>
  );
}
