import type { Metadata } from "next";
import Image from "next/image";
import { DockNav } from "../../../components/DockNav";
import { ProjectBackLink } from "../../../components/ProjectBackLink";
import { OperaStory } from "./OperaStory";
import { OperaViewer } from "./OperaViewer";
import "../project-1/project-detail.css";
import "./opera.css";

export const metadata: Metadata = {
  title: "OPERA | Yihung Chen",
  description: "Explore the SolidWorks assembly of a tendon-driven robotic hand built to reproduce sign language gestures.",
};

export default function OperaProjectPage() {
  return (
    <main className="project-detail-shell opera-page">
      <ProjectBackLink />
      <OperaStory>
        <section id="opera-overview" className="opera-chapter opera-text opera-opening" aria-labelledby="opera-title">
          <div>
            <p className="robot-chapter-index"><span>01</span> / THE PROJECT</p>
            <h1 id="opera-title">OPERA</h1>
            <p className="opera-subtitle">A tendon-driven robotic hand</p>
            <p className="robot-chapter-body">We built a 3D-printed hand designed to reproduce sign language gestures. Instead of putting a motor at each joint, we routed tendons through the fingers so the servos could sit in the palm and forearm.</p>
            <a className="robot-scroll-cue opera-section-link" href="#opera-contribution"><span aria-hidden="true">↓</span> Scroll to explore</a>
          </div>
          <figure className="opera-opening-sketch">
            <Image
              src="/projects/opera/hand-sketch.webp"
              alt="Technical cutaway sketch of OPERA’s articulated fingers, palm, and forearm servos"
              width={1000}
              height={575}
              sizes="(max-width: 760px) 90vw, 52vw"
              unoptimized
            />
          </figure>
        </section>
        <section id="opera-contribution" className="opera-chapter opera-text" aria-labelledby="opera-role">
          <div>
            <p className="robot-chapter-index"><span>02</span> / MY CONTRIBUTION</p>
            <h2 id="opera-role">From CAD to prototype</h2>
            <p className="robot-chapter-body">I led a five-person team and designed the cable-driven fingers and palm in SolidWorks. I worked on tendon routing, servo placement, and the linkage, then helped assemble and test the prototype.</p>
            <a className="robot-scroll-cue opera-section-link" href="#opera-assembly"><span aria-hidden="true">↓</span> Explore the assembly</a>
          </div>
        </section>
        <section id="opera-assembly" className="opera-chapter opera-assembly" aria-labelledby="opera-viewer-title">
          <div className="opera-stage-heading">
            <p className="robot-chapter-index"><span>03</span> / THE ASSEMBLY</p>
            <h2 id="opera-viewer-title" className="sr-only">Explore the hand</h2>
          </div>
          <OperaViewer />
        </section>
      </OperaStory>
      <DockNav current="Home" />
    </main>
  );
}
