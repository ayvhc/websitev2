import { useId } from "react";

const steps = [
  { title: "First mold", label: "A smaller open mold shell sits inside the ribbed outer shell. An open silicone canister tilts toward the gap between them." },
  { title: "Place the string", label: "String follows the molded grooves on the upright silicone tube." },
  { title: "Second mold", label: "The wrapped silicone tube sits inside a larger mold. An open silicone canister tilts toward the gap around the tube." },
] as const;

function SiliconeCanister() {
  return (
    <g transform="translate(40 71) rotate(113) scale(0.72 0.87) translate(-29 -4)" stroke="#a5c8db" strokeWidth="1.2" strokeLinejoin="round">
      <path d="M7 8H20L25 11V4H33V11Q37 14 38 21V39Q38 43 34 43H6Q2 43 2 39V21L5 12Q6 9 7 8Z" fill="#36556d" />
      <ellipse cx="29" cy="4" rx="4" ry="1.8" fill="#172f44" />
      <path d="M10 12H17Q21 12 21 16V17Q21 19 18 19H9Q6 19 7 16L8 14Q9 12 10 12Z" fill="#263e57" />
      <rect x="8" y="24" width="24" height="13" rx="1" fill="#2c485f" stroke="#7295ae" />
    </g>
  );
}

function ProcessIllustration({ step, label }: { step: number; label: string }) {
  const gradientId = useId();
  const hasMold = step !== 1;

  return (
    <svg viewBox="0 25 150 191" role="img" aria-label={label}>
      <defs>
        <linearGradient id={gradientId}>
          <stop offset="0" stopColor="#7396ae" />
          <stop offset="0.52" stopColor="#c3d5df" />
          <stop offset="1" stopColor="#87a8bd" />
        </linearGradient>
      </defs>
      {hasMold && (
        <g stroke="#95b8cf" strokeWidth="1.3">
          <path d="M24 88V186A51 14 0 0 0 126 186V88Z" fill="#213e54" fillOpacity="0.76" />
          <ellipse cx="75" cy="88" rx="51" ry="14" fill="#203b51" />
          <ellipse cx="75" cy="88" rx="46" ry="10" fill="none" strokeOpacity="0.65" />
          {step === 0 && [101, 118, 135, 152, 169].map(y => (
            <path key={y} d={`M29 ${y}A46 10 0 0 1 121 ${y}`} fill="none" stroke="#83a6bf" strokeWidth="2" />
          ))}
        </g>
      )}
      {step === 0 ? (
        <g stroke="#a5c8db" strokeWidth="1.3">
          <path d="M52 88V186A23 8 0 0 0 98 186V88Z" fill="#213e54" fillOpacity="0.85" />
          <ellipse cx="75" cy="88" rx="23" ry="8" fill="#203b51" />
          <ellipse cx="75" cy="88" rx="19" ry="5.5" fill="#172f44" strokeOpacity="0.65" />
        </g>
      ) : (
        <>
          <rect x="46" y="80" width="58" height="104" fill={`url(#${gradientId})`} />
          <ellipse cx="75" cy="184" rx="29" ry="9" fill={`url(#${gradientId})`} />
          <ellipse cx="75" cy="80" rx="29" ry="9" fill="#c4d6e0" />
        </>
      )}
      {step !== 0 && (
        <g fill="none" strokeLinecap="round">
          {[91, 108, 125, 142, 159, 176].map(y => {
            const wrap = `M46 ${y}C48 ${y + 12} 98 ${y + 7} 104 ${y - 4}`;
            return (
              <g key={y}>
                <path d={wrap} stroke="#42677f" strokeWidth="3.7" />
                <path d={wrap} stroke="#a6f3ff" strokeWidth="2.6" />
              </g>
            );
          })}
          {step === 1 && (
            <path d="M19 59C42 58 44 74 46 91" stroke="#a6f3ff" strokeWidth="2.6" />
          )}
        </g>
      )}
      {hasMold && (
        <path d="M24 88A51 14 0 0 0 126 88V186A51 14 0 0 1 24 186Z" fill="#7ba6bf" fillOpacity="0.16" stroke="#a5c8db" strokeWidth="1.25" />
      )}
      {hasMold && <SiliconeCanister />}
    </svg>
  );
}

export function MoldingDiagram({ active }: { active: boolean }) {
  return (
    <figure className="robot-molding-diagram" aria-label="Two-stage molding process" aria-hidden={!active}>
      <ol className="robot-molding-steps">
        {steps.map((step, index) => (
          <li key={step.title}>
            <ProcessIllustration step={index} label={step.label} />
            <h3>{step.title}</h3>
          </li>
        ))}
      </ol>
    </figure>
  );
}
