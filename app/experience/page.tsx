import Image from "next/image";
import { DockNav } from "../components/DockNav";

type ExperienceItem = {
  mark: string;
  organization: string;
  role: string;
  location: string;
  dates: string;
  logo?: string;
  logoSize?: string;
  roundLogo?: boolean;
  website?: string;
  description?: string;
};

const professionalExperience: ExperienceItem[] = [
  {
    mark: "N1",
    organization: "N1AC",
    role: "Angel Investor · Partner",
    location: "Hybrid, U.S.",
    dates: "Feb 2026 — Present",
    logo: "/experience-logos/n1ac.png",
    logoSize: "102%",
    website: "https://n1-ac.com/",
  },
  {
    mark: "IVY",
    organization: "IVY Capital",
    role: "VC Analyst Intern",
    location: "Shanghai, China",
    dates: "Jun 2026 — Jul 2026",
    logo: "/experience-logos/ivy.png",
    logoSize: "64%",
    website: "https://www.ivycapital.com/",
  },
  {
    mark: "PwC",
    organization: "PwC",
    role: "Business Consulting Intern",
    location: "Hybrid, China",
    dates: "Jun 2026 — Jul 2026",
    logo: "/experience-logos/pwc.png",
    logoSize: "76%",
    website: "https://www.pwccn.com/en",
  },
  {
    mark: "AZ",
    organization: "Azura de Maison",
    role: "Co-founder",
    location: "Illinois, U.S.",
    dates: "Sep 2025 — Present",
    logo: "/experience-logos/azura.png",
    logoSize: "62%",
    roundLogo: true,
  },
  {
    mark: "H",
    organization: "Hennecke GmbH",
    role: "Rotational Intern",
    location: "Sankt Augustin, Germany",
    dates: "Jul 2025 — Aug 2025",
    logo: "/experience-logos/hennecke.png",
    logoSize: "76%",
    website: "https://www.hennecke.com/en",
  },
  {
    mark: "UBS",
    organization: "UBS LEADS",
    role: "Event Host and Participant",
    location: "Hong Kong, China",
    dates: "Jun 2024",
    logo: "/experience-logos/ubs.png",
    logoSize: "78%",
    website: "https://www.ubs.com/hk/tc.html",
  },
];

const researchExperience: ExperienceItem[] = [
  {
    mark: "AMS",
    organization: "AMS Lab · UIUC",
    role: "Researcher · Frontal Polymerization DIW 3D Printing Systems",
    location: "Illinois, U.S.",
    dates: "Aug 2026 — Present",
    logo: "/experience-logos/uiuc.png",
    logoSize: "104%",
    website: "https://sottosgroup.matse.illinois.edu/",
    description: "Developing a direct ink writing system for freeform fabrication of thermoset structures through on-demand mixing of resin and catalyst and in situ curing.",
  },
  {
    mark: "GL",
    organization: "Gazzola Lab · UIUC",
    role: "Researcher · Advanced Molds for Soft Robotic Structures",
    location: "Illinois, U.S.",
    dates: "Sep 2024 — May 2025",
    logo: "/experience-logos/uiuc.png",
    logoSize: "104%",
    website: "https://mattia-lab.com/",
    description:
      "Designed and fabricated molds for air-pressure-driven soft robotic actuators, improving the functionality and control of robotic fingers while exploring more flexible, dexterous actuator geometries.",
  },
  {
    mark: "CAS",
    organization: "Chinese Academy of Sciences",
    role: "Research Intern · Computer Network Information Center",
    location: "Beijing, China",
    dates: "Jun 2025 — Jul 2025",
    logo: "/experience-logos/cas.ico",
    logoSize: "64%",
    website: "https://english.cas.cn/",
    description:
      "Built a relational SQL database linking professors, papers, and institutions. Automated annual reporting for 107 institutes and developed a Python PDF comparison tool for contract auditing.",
  },
  {
    mark: "AI",
    organization: "AI Data for Autism Spectrum Disorder Research · UIUC",
    role: "Paid Data Analyst",
    location: "Illinois, U.S.",
    dates: "Oct 2024 — May 2025",
    logo: "/experience-logos/uiuc.png",
    logoSize: "104%",
    description:
      "Analyzed 10,000+ video frames of children’s gaze patterns, processed datasets in CVAT, and supported AI model training for autism-severity classification and early-detection research.",
  },
  {
    mark: "BU",
    organization: "Nanotechnology · Brown University (Pre-College)",
    role: "Researcher · Collaborated with Professor Thomas Webster",
    location: "Rhode Island, U.S.",
    dates: "Jul 2023 — Oct 2023",
    logo: "/experience-logos/brown.png",
    logoSize: "78%",
    website: "https://www.brown.edu/",
    description:
      "Investigated and characterized carbon nanoparticles for polyurethane foam recycling, increasing recyclability by 273%, reducing curing time by 15%, and doubling foam expansion.",
  },
];

const education = [
  {
    mark: "UI",
    school: "University of Illinois Urbana-Champaign",
    program: "B.S. Systems Engineering · Minor in Business · GPA 3.83",
    location: "Illinois, U.S.",
    dates: "Sep 2024 — Expected May 2028",
    logo: "/experience-logos/uiuc.png",
    logoSize: "104%",
    website: "https://illinois.edu/",
  },
  {
    mark: "SAS",
    school: "Singapore American School",
    program: "High School Diploma",
    location: "Singapore",
    dates: "Sep 2020 — Jun 2024",
    logo: "/experience-logos/sas.png",
    logoSize: "62%",
    website: "https://www.sas.edu.sg/",
  },
];

const skillGroups = [
  {
    label: "Programming & Data",
    skills: ["Python", "Java", "C", "C++", "SQL", "PID Tuning", "Data Automation"],
  },
  {
    label: "Engineering",
    skills: ["SolidWorks", "Fusion 360", "Arduino", "CNC machining", "3D printing", "Electronics prototyping"],
  },
  {
    label: "Languages",
    skills: ["English", "Chinese", "Taiwanese"],
  },
];

function ExperienceRow({ item }: { item: ExperienceItem }) {
  return (
    <article className="experience-row">
      <div className="experience-mark" aria-hidden="true">
        {item.logo ? (
          <Image
            className={item.roundLogo ? "experience-logo--round" : undefined}
            src={item.logo}
            alt=""
            width={128}
            height={128}
            style={{ width: item.logoSize, height: item.logoSize }}
          />
        ) : item.mark}
      </div>
      <div className="experience-entry">
        <div className="experience-heading">
          <div>
            {item.website ? (
              <a
                className="experience-organization-link"
                href={item.website}
                target="_blank"
                rel="noreferrer"
              >
                <h2>{item.organization}</h2>
              </a>
            ) : (
              <h2>{item.organization}</h2>
            )}
            <p className="experience-role">{item.role}</p>
          </div>
          <div className="experience-meta">
            <time>{item.dates}</time>
            <span>{item.location}</span>
          </div>
        </div>
        {item.description ? (
          <p className="experience-description">{item.description}</p>
        ) : null}
      </div>
    </article>
  );
}

export default function ExperiencePage() {
  return (
    <main className="experience-shell">
      <div className="experience-scroll">
        <div className="experience-page">
          <header className="experience-intro">
            <p className="experience-eyebrow">Experience</p>
            <h1>From early-stage investing to hands-on engineering.</h1>
            <p className="experience-intro-copy">
              I’ve evaluated founders, built businesses, shaped market strategies,
              and worked on technical systems in research labs and industry.
            </p>
            <a
              className="experience-download"
              href="/Adam_CV.pdf"
              download="Adam_CV.pdf"
            >
              Download full CV
              <span aria-hidden="true">↓</span>
            </a>
          </header>

          <section className="experience-section">
            <h2 className="experience-section-title">Professional Experience</h2>
            <div className="experience-timeline">
              {professionalExperience.map((item) => (
                <ExperienceRow item={item} key={`${item.organization}-${item.role}`} />
              ))}
            </div>
          </section>

          <section className="experience-section">
            <h2 className="experience-section-title">Research & Engineering</h2>
            <div className="experience-timeline">
              {researchExperience.map((item) => (
                <ExperienceRow item={item} key={`${item.organization}-${item.role}`} />
              ))}
            </div>
          </section>

          <section className="experience-section">
            <h2 className="experience-section-title">Education</h2>
            <div className="experience-timeline">
              {education.map((item) => (
                <article className="experience-row education-row" key={item.school}>
                  <div className="experience-mark" aria-hidden="true">
                    <Image
                      src={item.logo}
                      alt=""
                      width={128}
                      height={128}
                      style={{ width: item.logoSize, height: item.logoSize }}
                    />
                  </div>
                  <div className="experience-entry">
                    <div className="experience-heading">
                      <div>
                        <a
                          className="experience-organization-link"
                          href={item.website}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <h2>{item.school}</h2>
                        </a>
                        <p className="experience-role">{item.program}</p>
                      </div>
                      <div className="experience-meta">
                        <time>{item.dates}</time>
                        <span>{item.location}</span>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="experience-section skills-section">
            <h2 className="experience-section-title">Technical Skills</h2>
            <div className="experience-skill-groups">
              {skillGroups.map((group) => (
                <div className="experience-skill-group" key={group.label}>
                  <h3>{group.label}</h3>
                  <div className="experience-skills">
                    {group.skills.map((skill) => <span key={skill}>{skill}</span>)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <DockNav current="Experience" />
    </main>
  );
}
