import { DockNav } from "../../../components/DockNav";
import { ProjectBackLink } from "../../../components/ProjectBackLink";
import Walkthrough from "./Walkthrough";
import "./walkthrough.css";

export const metadata = { title: "AMS Printhead Walkthrough | Yihung Chen" };

export default function AMSWalkthroughPage() {
  return (
    <main className="amsw">
      <ProjectBackLink />
      <Walkthrough />
      <DockNav current="Home" />
    </main>
  );
}
