export function Diagrams() {
  return <>
    <svg className="ams-notes" viewBox="0 0 800 450" aria-hidden="true">
      {/* Hairline leaders drawn from each label toward the part they name.
          Labels share one left edge and sit centred on their line. Only the
          upper ADJUST arm lands on a part (the yellow syringe); the other
          dots stop just clear of what they point at. */}
      <path pathLength="1" d="M588 384H447" className="ams-sense" />
      <circle cx="447" cy="384" r="3" className="ams-measured" />
      <text x="600" y="384" className="ams-mark"><tspan className="ams-step">01 /</tspan> MEASURE</text>
      <path pathLength="1" d="M588 224H520" className="ams-trunk" />
      <g className="ams-branches">
        <path pathLength="1" d="M520 224V216H386" />
        <path pathLength="1" d="M520 224V232H461" />
      </g>
      <g className="ams-tips">
        <circle cx="386" cy="216" r="3" />
        <circle cx="461" cy="232" r="3" />
      </g>
      <text x="600" y="224" className="ams-adjust"><tspan className="ams-step">02 /</tspan> ADJUST</text>
    </svg>
    <svg className="ams-chart" viewBox="0 0 800 450" aria-hidden="true">
      <text x="40" y="51" fontSize="36" fontWeight="600">Outlet concentration vs time</text>
      <g stroke="#92a2b0" strokeWidth="2" fill="none">
        <path d="M213 76V141H752 M213 170V305H752" />
        <path d="M321 81V305" strokeDasharray="6 7" />
      </g>
      <g fontSize="27">
        <text x="40" y="103">Feed ratio</text>
        <text x="40" y="134">input</text>
        <text x="40" y="225">Outlet</text>
        <text x="40" y="256">concentration</text>
        <text x="752" y="338" textAnchor="end">Time →</text>
      </g>
      <g fill="none" strokeWidth="5" strokeLinejoin="round">
        <path stroke="#62758a" d="M213 122H321V86H752" />
        <path className="ams-response" stroke="#087c8a" pathLength="1" d="M213 282H369C398 282 408 245 453 220S555 187 638 187H752" />
      </g>
      <text x="40" y="350" fontSize="26" fill="#536577">Illustrative response, not lab data</text>
      <path stroke="#d6dfe6" d="M40 375H760" />
      <text x="400" y="420" textAnchor="middle" fontSize="26" fontWeight="500">Apply a test step → Estimate the response → Set the PI gains.</text>
    </svg>
  </>;
}
