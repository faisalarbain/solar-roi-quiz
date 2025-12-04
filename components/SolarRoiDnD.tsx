import React from "react";

/**
 * Placeholder component.
 *
 * TODO:
 * - Open your existing "Copy of Nabihah Review" canvas file.
 * - Copy the full SolarRoiDnD React component code.
 * - Replace this placeholder with that code, keeping:
 *   `export default function SolarRoiDnD() { ... }`
 */
export default function SolarRoiDnD() {
  return (
    <div
      style={{
        minHeight: "80vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "white",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        textAlign: "center",
        padding: "2rem"
      }}
    >
      <div>
        <h1 style={{ fontSize: "2rem", marginBottom: "1rem" }}>
          Solar ROI Quiz Shell
        </h1>
        <p style={{ opacity: 0.8 }}>
          Project is wired for Vercel deployment.
          <br />
          Next step: paste your real <code>SolarRoiDnD</code> component from the
          canvas into <code>components/SolarRoiDnD.tsx</code>.
        </p>
      </div>
    </div>
  );
}
