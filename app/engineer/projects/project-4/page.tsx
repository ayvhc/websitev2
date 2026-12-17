import { DockNav } from "../../../components/DockNav";
import { ProjectBackLink } from "../../../components/ProjectBackLink";
import Story from "./Story";
import "../project-1/project-detail.css";
import "./ams.css";

export const metadata = { title: "AMS Research | Yihung Chen" };
export default function AMSPage() {
  return (
    <main className="project-detail-shell">
      <ProjectBackLink />
      <Story />
      <DockNav current="Home" />
    </main>
  );
}
