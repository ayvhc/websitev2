import { ProjectBackLink } from "../../../components/ProjectBackLink";
import { DockNav } from "../../../components/DockNav";
import { SoftRobotStory } from "./SoftRobotStory";
import "./project-detail.css";

export default function ProjectOnePage() {
  return (
    <main className="project-detail-shell">
      <SoftRobotStory backLink={<ProjectBackLink />} />
      <DockNav current="Home" />
    </main>
  );
}
