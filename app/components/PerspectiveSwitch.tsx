"use client";

import { useState } from "react";
import "./perspective-switch.css";

export function PerspectiveSwitch() {
  const [perspective, setPerspective] = useState("Investor");

  return (
    <div
      className="perspective-switch"
      role="group"
      aria-label="Portfolio perspective"
      data-perspective={perspective.toLowerCase()}
    >
      <span className="perspective-switch-highlight" aria-hidden="true" />
      {["Investor", "Engineer"].map((option) => (
        <button
          key={option}
          type="button"
          className="perspective-switch-option"
          aria-pressed={perspective === option}
          onClick={() => setPerspective(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
