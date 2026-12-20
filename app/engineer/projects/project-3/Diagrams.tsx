export function Diagrams() {
  return <>
    <svg className="ams-notes" viewBox="0 0 800 450" aria-hidden="true">
      <text x="765" y="354" className="ams-mark">01 / MEASURE</text>
      <path pathLength="1" d="M554 346H515V386H420" className="ams-sense" />
      <circle cx="420" cy="386" r="6" className="ams-measured" />
      <text x="765" y="115" className="ams-adjust">02 / ADJUST</text>
      <path pathLength="1" d="M573 107H516V161H485" className="ams-trunk" />
      <g className="ams-branches">
        <path pathLength="1" d="M485 161H384V234" />
        <path pathLength="1" d="M485 161V210H435V234" />
      </g>
      <g className="ams-tips">
        <circle cx="384" cy="234" r="6" />
        <circle cx="435" cy="234" r="6" />
      </g>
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
