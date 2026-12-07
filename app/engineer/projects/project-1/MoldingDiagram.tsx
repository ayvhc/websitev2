import { useId } from "react";

const steps = [
  { number: "01", tag: "FIRST MOLD", title: "Mold the grooves", text: "Pour Ecoflex into the patterned mold to cast the fiber grooves.", label: "An Ecoflex bottle pours liquid silicone into an open mold. Raised ribs inside the cavity form the fiber grooves." },
  { number: "02", tag: "FIBER PLACEMENT", title: "Seat the string", text: "Lay the string into the grooves, following the intended pattern.", label: "String is placed into the same grooves on the first silicone casting." },
  { number: "03", tag: "SECOND MOLD", title: "Embed the fibers", text: "A second silicone pour surrounds the string and bonds to the inner part.", label: "A second mold adds an outer silicone layer around the first casting and its string." },
] as const;

function FirstPour({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 280 140" role="img" aria-label={label}>
      <g strokeLinejoin="round" strokeWidth="1.2">
        <path d="M27 96H221L254 71V103L221 127H27Z" fill="#294459" stroke="#8eafc4" />
        <path d="M27 96L60 71H254L221 96Z" fill="#6b8ba1" stroke="#aecbdc" />
        <path d="M46 91L69 76H235L212 91L205 110H51Z" fill="#233e54" stroke="#a8c5d6" />
        <path d="M51 110H205L212 91H46Z" fill="#37586f" />
        <path d="M48 99Q68 95 90 99T135 99Q152 99 166 104L161 110H51Z" fill="#c1d9e5" />
        <g fill="none" strokeLinecap="round">
          {[69, 96, 123, 150, 177, 204].map(x => (
            <path key={x} d={`M${x + 19} 77 Q${x + 7} 85 ${x + 2} 93 Q${x - 2} 102 ${x + 4} 109`} stroke="#9cbad0" strokeWidth="2.2" />
          ))}
        </g>
        <path d="M27 96H46L51 110H205L212 91H228L221 96V127H27Z" fill="#34546c" stroke="#8eafc4" />
        <path d="M27 96H46M51 110H205M221 96V127" fill="none" stroke="#aecbdc" />
      </g>
      <path d="M126 54C131 62 130 72 128 81S126 94 130 100" fill="none" stroke="#d5eaf1" strokeWidth="4.3" strokeLinecap="round" />
      <ellipse cx="132" cy="100" rx="10" ry="2.3" fill="#d5eaf1" opacity="0.8" />
      <g transform="translate(104 37) rotate(115)" strokeLinejoin="round">
        <path d="M-7-18V-25H7V-18L14-13Q17-10 17-5V21Q17 25 13 25H-13Q-17 25-17 21V-5Q-17-10-14-13Z" fill="#d8e4e9" stroke="#f0f6f8" strokeWidth="1.2" />
        <path d="M-6-30H6V-24H-6Z" fill="#607b90" stroke="#a5bece" />
        <rect x="-16" y="-8" width="32" height="24" rx="1" fill="#30556e" />
        <path d="M-16 12H16V16H-16Z" fill="#8edce5" />
        <text x="0" y="5.5" textAnchor="middle" fill="#fff" fontFamily="sans-serif" fontSize="6.2" fontWeight="700">Ecoflex</text>
      </g>
    </svg>
  );
}

function ProcessIllustration({ step, label }: { step: number; label: string }) {
  const gradientId = useId();
  if (step === 1) return <FirstPour label={label} />;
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
        {paths.map(path => <path key={path} d={path} stroke="#ffbd82" strokeWidth="2.5" />)}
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
