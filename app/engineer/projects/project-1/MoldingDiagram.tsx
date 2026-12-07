import { useId } from "react";

const steps = [
  { title: "First mold", label: "A smaller open mold shell sits inside the ribbed outer shell, leaving a gap between them." },
  { title: "Place the string", label: "String follows the molded grooves on the upright silicone tube." },
  { title: "Second mold", label: "The wrapped silicone tube sits inside a larger mold, leaving space for the second pour." },
] as const;

function ProcessIllustration({ step, label }: { step: number; label: string }) {
  const gradientId = useId();
  const hasMold = step !== 1;

  return (
    <svg viewBox="0 43 150 173" role="img" aria-label={label}>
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
                <path d={wrap} stroke="#ffbd82" strokeWidth="2.6" />
              </g>
            );
          })}
          {step === 1 && (
            <path d="M19 59C42 58 44 74 46 91" stroke="#ffbd82" strokeWidth="2.6" />
          )}
        </g>
      )}
      {hasMold && (
        <path d="M24 88A51 14 0 0 0 126 88V186A51 14 0 0 1 24 186Z" fill="#7ba6bf" fillOpacity="0.16" stroke="#a5c8db" strokeWidth="1.25" />
      )}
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
