import { useId } from "react";

const steps = [
  { number: "01", tag: "FIRST MOLD", title: "Mold the grooves", text: "Cast the inner silicone part with a recessed fiber path.", label: "An open first mold forms a silicone tube with grooves on its surface." },
  { number: "02", tag: "FIBER PLACEMENT", title: "Seat the string", text: "Lay the string into the grooves, following the intended pattern.", label: "String is placed into the same grooves on the first silicone casting." },
  { number: "03", tag: "SECOND MOLD", title: "Embed the fibers", text: "A second silicone pour surrounds the string and bonds to the inner part.", label: "A second mold adds an outer silicone layer. A cross-section shows the string enclosed between the inner casting and the new layer." },
] as const;

function ProcessIllustration({ step, label }: { step: number; label: string }) {
  const gradientId = useId();
  const paths = [68, 98, 128, 158, 188, 218].map(x => "M " + (x + 6) + " 45 C " + (x - 10) + " 54 " + (x - 10) + " 86 " + (x + 6) + " 95");
  return (
    <svg viewBox="0 0 280 140" role="img" aria-label={label}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#92adbf" />
          <stop offset="0.5" stopColor="#c3d5df" />
          <stop offset="1" stopColor="#7899ae" />
        </linearGradient>
      </defs>
      {step === 1 ? (
        <g stroke="#abc5d6" strokeWidth="1.2" strokeLinejoin="round">
          <path d="M27 16H243V31L231 40H39L27 31Z" fill="#304d64" />
          <path d="M27 16L39 7H231L243 16" fill="none" opacity="0.5" />
          <path d="M27 107L42 100H228L243 107V123H27Z" fill="#304d64" />
          <path d="M27 107H243" fill="none" opacity="0.5" />
          <path d="M135 33V41 M131 37L135 41L139 37" fill="none" strokeDasharray="2 3" />
        </g>
      ) : null}
      {step === 3 ? (
        <g stroke="#8daabe" strokeWidth="1.2" strokeLinejoin="round">
          <path d="M23 25H248V116H23Z" fill="#223d5233" />
          <path d="M23 25L35 15H260V105L248 116 M248 25L260 15" fill="none" opacity="0.55" />
          <path d="M135 17V34 M131 30L135 34L139 30" stroke="#9ae9f1" fill="none" />
        </g>
      ) : null}
      <rect x="45" y="45" width="180" height="50" fill={"url(#" + gradientId + ")"} />
      <ellipse cx="45" cy="70" rx="8" ry="25" fill="#94b0c2" />
      <ellipse cx="225" cy="70" rx="8" ry="25" fill="#c4d6e0" />
      <g fill="none" strokeLinecap="round">
        {paths.map(path => <path key={path} d={path} stroke="#42677f" strokeWidth="3.5" opacity="0.7" />)}
        {paths.map(path => <path key={path} d={path} stroke={step === 1 ? "#a3c6d8" : "#ffbd82"} strokeWidth={step === 1 ? 1.2 : 2.5} />)}
      </g>
      {step === 2 ? (
        <g fill="none" strokeLinecap="round">
          <path d="M27 18C51 14 66 16 74 31L74 45" stroke="#ffbd82" strokeWidth="2.5" />
          <path d="M107 22V36 M102 31L107 36L112 31" stroke="#b9d7e6" strokeWidth="1.5" />
        </g>
      ) : null}
      {step === 3 ? (
        <g>
          <rect x="45" y="37" width="180" height="66" fill="#8de4ed" fillOpacity="0.2" stroke="#a1edf3" strokeWidth="1.2" />
          <ellipse cx="45" cy="70" rx="11" ry="33" fill="#8de4ed" fillOpacity="0.14" stroke="#a1edf3" strokeWidth="1.2" />
          <ellipse cx="225" cy="70" rx="11" ry="33" fill="#8de4ed" fillOpacity="0.2" stroke="#a1edf3" strokeWidth="1.2" />
          <path d="M223 87L238 105" stroke="#d0e4ed" strokeDasharray="2 3" fill="none" />
          <circle cx="253" cy="114" r="21" fill="#304e67" stroke="#a1edf3" strokeWidth="1.5" />
          <circle cx="253" cy="114" r="17" fill="#8de4ed" fillOpacity="0.3" />
          <circle cx="253" cy="114" r="12" fill="#b4cad7" />
          <circle cx="253" cy="114" r="5" fill="#304e67" />
          {[0, 1, 2, 3].map(i => <circle key={i} cx={253 + 13 * Math.cos(i * Math.PI / 2)} cy={114 + 13 * Math.sin(i * Math.PI / 2)} r="2.5" fill="#ffbd82" />)}
        </g>
      ) : null}
    </svg>
  );
}

export function MoldingDiagram({ active }: { active: boolean }) {
  return (
    <figure className="robot-molding-diagram" aria-label="Two-stage molding process" aria-hidden={!active}>
      <ol className="robot-molding-steps">
        {steps.map((step, index) => (
          <li key={step.number}>
            <div className="robot-molding-image"><ProcessIllustration step={index + 1} label={step.label} /></div>
            <div className="robot-molding-copy">
              <p className="robot-molding-tag">{step.number} / {step.tag}</p>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <figcaption className="robot-molding-legend">
        <span className="robot-molding-inner">First casting</span>
        <span className="robot-molding-string">String</span>
        <span className="robot-molding-outer">Second pour</span>
      </figcaption>
    </figure>
  );
}
