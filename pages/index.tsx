import React from "react";
import dynamic from "next/dynamic";

// Dynamically import the main game component client-side only
const SolarRoiDnD = dynamic(() => import("../components/SolarRoiDnD"), {
  ssr: false
});

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#001f23] flex items-center justify-center">
      <div className="w-full max-w-6xl px-4 py-8">
        <SolarRoiDnD />
      </div>
    </div>
  );
}
