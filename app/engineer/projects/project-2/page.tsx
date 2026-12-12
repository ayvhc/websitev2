import type { Metadata } from "next";
import Link from "next/link";
import { DockNav } from "../../../components/DockNav";
import { ProjectBackLink } from "../../../components/ProjectBackLink";
import "../project-1/project-detail.css";
import "./opera.css";

export const metadata: Metadata = {
  title: "OPERA | Yihung Chen",
  description: "Explore the SolidWorks assembly of a tendon-driven robotic hand built to reproduce sign language gestures.",
};

const viewer = "/projects/opera/viewer.html";

export default function OperaProjectPage() {
  return (
    <main className="project-detail-shell opera-page">
      <ProjectBackLink />
      <div className="opera-scroll" tabIndex={0} role="region" aria-label="OPERA project story">
        <div className="opera-body">
          <section className="opera-hero" aria-labelledby="opera-title">
            <div className="opera-intro">
              <p className="robot-chapter-index"><span>01</span> / THE PROJECT</p>
              <h1 id="opera-title">OPERA</h1>
              <p className="opera-subtitle">A tendon-driven robotic hand</p>
              <p className="robot-chapter-body">A 3D-printed hand designed to reproduce sign language gestures. Explore the actual SolidWorks assembly to see how the fingers, wrist, and servos fit together.</p>
            </div>
            <figure className="opera-model" aria-labelledby="opera-model-caption">
              <div className="opera-viewer-top">
                <figcaption id="opera-model-caption">INTERACTIVE ASSEMBLY · V5</figcaption>
                <Link href={viewer} prefetch={false} target="_blank" rel="noopener">Open full viewer</Link>
              </div>
              <iframe className="opera-viewer" src={viewer} title="OPERA 3D assembly with exploded view and grip animation" />
              <p className="opera-model-caption">Use <strong>Explode</strong> to see how it’s built, then collapse the assembly and try <strong>Grip demo</strong>.</p>
            </figure>
          </section>
          <section className="opera-chapter" aria-labelledby="opera-mechanism">
            <div>
              <p className="robot-chapter-index"><span>02</span> / THE MECHANISM</p>
              <h2 id="opera-mechanism">How the hand moves</h2>
            </div>
            <p className="robot-chapter-body">Servos pull tendons through the palm to curl the articulated fingers. The thumb sits on an angled mount that rotates inward, letting it oppose the fingers during a grip.</p>
          </section>
          <section className="opera-chapter" aria-labelledby="opera-contribution">
            <div>
              <p className="robot-chapter-index"><span>03</span> / MY CONTRIBUTION</p>
              <h2 id="opera-contribution">From CAD to prototype</h2>
            </div>
            <div>
              <p className="robot-chapter-body">I led a five-person team and designed the cable-driven fingers and palm in SolidWorks. I worked on tendon routing, servo placement, and the linkage, then helped assemble and test the prototype.</p>
              <a className="opera-source" href="https://github.com/ayvhc/OPERA-ASLMechHand">CAD and firmware on GitHub</a>
            </div>
          </section>
        </div>
      </div>
      <DockNav current="Home" />
    </main>
  );
}
