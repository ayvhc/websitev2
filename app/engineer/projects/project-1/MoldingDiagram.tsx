import { useId } from "react";

const steps = [
  { title: "First pour", label: "Liquid silicone pours into the gap between a ribbed outer mold and an inner core." },
  { title: "Place the string", label: "String follows the molded grooves on the upright silicone tube." },
  { title: "Second pour", label: "More silicone pours into the gap between the wrapped tube and a larger outer mold." },
] as const;

function PourBottle() {
  return (
    <g strokeLinejoin="round">
      <path d="M113 62C119 70 119 78 113 88S111 102 113 110" fill="none" stroke="#c4f4f5" strokeWidth="3.6" strokeLinecap="round" />
      <ellipse cx="113" cy="110" rx="7" ry="2" fill="#c4f4f5" />
      <g transform="translate(92 41) rotate(133)">
        <path d="M-6-17V-24H6V-17L12-13Q16-10 16-4V19Q16 23 12 23H-12Q-16 23-16 19V-4Q-16-10-12-13Z" fill="#d8e4e9" stroke="#f0f6f8" strokeWidth="1.2" />
        <path d="M-5-29H5V-24H-5Z" fill="#607b90" stroke="#a5bece" />
        <path d="M-10-5V16" stroke="#f3fafb" strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  );
}

function ProcessIllustration({ step, label }: { step: number; label: string }) {
  const gradientId = useId();
  const pouring = step !== 1;
  const coreRadius = step === 0 ? 23 : 29;
  const left = 75 - coreRadius;

  return (
    <svg viewBox="0 0 150 226" role="img" aria-label={label}>
      <defs>
        <linearGradient id={gradientId}>
          <stop offset="0" stopColor="#7396ae" />
          <stop offset="0.52" stopColor="#c3d5df" />
          <stop offset="1" stopColor="#87a8bd" />
        </linearGradient>
      </defs>
      {pouring && (
        <g stroke="#95b8cf" strokeWidth="1.3">
          <path d="M24 88V186A51 14 0 0 0 126 186V88Z" fill="#213e54" fillOpacity="0.76" />
          <ellipse cx="75" cy="88" rx="51" ry="14" fill="#203b51" />
          <ellipse cx="75" cy="88" rx="46" ry="10" fill="none" strokeOpacity="0.65" />
          {step === 0 && [101, 118, 135, 152, 169].map(y => (
            <path key={y} d={`M29 ${y}A46 10 0 0 1 121 ${y}`} fill="none" stroke="#83a6bf" strokeWidth="2" />
          ))}
        </g>
      )}
      <rect x={left} y="80" width={coreRadius * 2} height="104" fill={`url(#${gradientId})`} />
      <ellipse cx="75" cy="184" rx={coreRadius} ry="9" fill={`url(#${gradientId})`} />
      <ellipse cx="75" cy="80" rx={coreRadius} ry="9" fill={step === 0 ? "#8eaec2" : "#c4d6e0"} />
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
            <>
              <path d="M19 59C42 58 44 74 46 91" stroke="#ffbd82" strokeWidth="2.6" />
              <path d="M47 62L59 73M52 73H59V66" stroke="#bbd9e7" strokeWidth="1.5" />
            </>
          )}
        </g>
      )}
      {pouring && (
        <>
          <path d="M24 110A51 14 0 0 0 126 110V186A51 14 0 0 1 24 186Z" fill="#86e1e9" fillOpacity="0.27" />
          <path d="M24 110A51 14 0 0 0 126 110" fill="none" stroke="#a7eef2" strokeOpacity="0.8" strokeWidth="1.3" />
          <path d="M24 88A51 14 0 0 0 126 88V186A51 14 0 0 1 24 186Z" fill="#7ba6bf" fillOpacity="0.16" stroke="#a5c8db" strokeWidth="1.25" />
          <PourBottle />
        </>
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
