import type { Metadata } from "next";
import Image from "next/image";
import { DockNav } from "../../../components/DockNav";
import { ProjectBackLink } from "../../../components/ProjectBackLink";
import { OperaStory } from "./OperaStory";
import { OperaViewer } from "./OperaViewer";
import "../project-1/project-detail.css";
import "./opera.css";

export const metadata: Metadata = {
  title: "Tendon-Driven Robotic Hand | Yihung Chen",
  description: "Explore the SolidWorks assembly of a tendon-driven robotic hand built to reproduce sign language gestures.",
};

export default function OperaProjectPage() {
  return (
    <main className="project-detail-shell opera-page">
      <ProjectBackLink />
      <OperaStory>
        <section id="opera-overview" className="opera-chapter opera-text opera-opening" aria-labelledby="opera-title">
          <div>
            <p className="robot-chapter-index"><span>01</span> / THE MECHANISM</p>
            <h1 id="opera-title">Tendon-Driven Robotic Hand</h1>
            <p className="robot-chapter-body">A 3D-printed robotic hand built to prototype sign-language handshapes. Servos pull fishing line to curl the fingers, and rubber bands straighten them when the line goes slack.</p>
            <a className="robot-scroll-cue opera-section-link" href="#opera-contribution"><span aria-hidden="true">↓</span> Scroll to explore</a>
          </div>
          <figure className="opera-opening-sketch">
            <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
              <filter id="opera-blueprint" colorInterpolationFilters="sRGB">
                {/* Blue faces have low red values. Ramp the mask from half to full opacity at the bright strokes. */}
                <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6 0 0 0 -3.4" />
                <feComponentTransfer>
                  <feFuncA type="linear" slope="0.5" intercept="0.5" />
                </feComponentTransfer>
                <feComposite in="SourceGraphic" operator="in" />
              </filter>
            </svg>
            <Image
              style={{ filter: "url(#opera-blueprint)" }}
              src="/projects/opera/hand-blueprint.webp"
              alt="Blueprint cutaway of OPERA’s articulated fingers, palm, and forearm servos"
              width={1486}
              height={796}
              priority
              unoptimized
            />
          </figure>
        </section>
        <section id="opera-contribution" className="opera-chapter opera-text opera-contribution" aria-labelledby="opera-role">
          <div>
            <p className="robot-chapter-index"><span>02</span> / MY CONTRIBUTION</p>
            <h2 id="opera-role">Designing the Hand</h2>
            <p className="robot-chapter-body">I led four teammates in OPERA, a UIUC engineering club, and designed the full assembly in SolidWorks, including the finger joints, servo mounts, and line routing.</p>
            <a className="opera-section-link opera-github" href="https://github.com/ayvhc/OPERA-ASLMechHand" target="_blank" rel="noopener noreferrer">View on GitHub <span aria-hidden="true">↗</span></a>
            <a className="robot-scroll-cue opera-section-link" href="#opera-assembly"><span aria-hidden="true">↓</span> Interactive Demo</a>
          </div>
          <div className="opera-materials">
            <h3>What We Used</h3>
            <ul>
              <li>1× Hitec HS-311 servo</li>
              <li>Feetech STS3215 servos</li>
              <li>ESP32</li>
              <li>Waveshare servo bus adapter</li>
              <li>5× rubber bands</li>
              <li>Fishing line</li>
              <li>PETG/PLA printed parts</li>
            </ul>
          </div>
        </section>
        <section id="opera-assembly" className="opera-chapter opera-assembly" aria-labelledby="opera-viewer-title">
          <div className="opera-stage-heading">
            <h2 id="opera-viewer-title" className="robot-chapter-index"><span>03</span> / Interactive Demo</h2>
          </div>
          <OperaViewer />
        </section>
      </OperaStory>
      <DockNav current="Home" />
    </main>
  );
}
