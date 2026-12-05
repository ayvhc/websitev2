import Link from "next/link";
import { DockNav } from "../../../components/DockNav";
import "./project-detail.css";

const facets = Array.from({ length: 64 }, (_, index) => {
  const angle = index * 360 / 64;
  const light = 43 + 24 * Math.cos((angle - 35) * Math.PI / 180);
  return { angle, color: `hsl(209 29% ${light}%)` };
});

export default function ProjectOnePage() {
  return (
    <main className="project-detail-shell">
      <div className="project-detail-scroll">
        <Link className="project-detail-back" href="/engineer#projects">Back to projects</Link>
        <div className="project-detail-layout">
          <section className="project-detail-copy" aria-labelledby="project-one-title">
            <p className="project-detail-eyebrow">Project 01</p>
            <h1 id="project-one-title">Lorem ipsum<br />dolor sit amet.</h1>
            <p className="project-detail-lead">Consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
            <p>Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
            <p>Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.</p>
          </section>
          <div className="project-detail-visual" role="img" aria-label="A softly lit blue-gray cylinder model, slowly turning in a blueprint workspace">
            <div className="project-detail-grid" aria-hidden="true" />
            <div className="cylinder-floor" aria-hidden="true" />
            <div className="cylinder-camera" aria-hidden="true">
              <div className="cylinder-tilt">
                <div className="cylinder-model">
                  {facets.map((facet, index) => (
                    <span
                      className="cylinder-side"
                      key={index}
                      style={{ transform: `rotateY(${facet.angle}deg) translateZ(80px)`, background: facet.color }}
                    />
                  ))}
                  <span className="cylinder-cap cylinder-cap-top" />
                  <span className="cylinder-cap cylinder-cap-bottom" />
                </div>
              </div>
            </div>
            <svg className="project-detail-reticle" viewBox="0 0 500 500" aria-hidden="true">
              <path d="M55 110V80H85 M415 80H445V110 M55 390V420H85 M415 420H445V390" />
              <path className="project-detail-axis" d="M250 50V70 M250 430V450 M25 250H45 M455 250H475" />
            </svg>
          </div>
        </div>
      </div>
      <DockNav current="Home" />
    </main>
  );
}
