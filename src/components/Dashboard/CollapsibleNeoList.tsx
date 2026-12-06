"use client";

import React from "react";
import AccessibleNeoList from "@/components/AccessibleNeoList";
import { useSceneAvailability } from "@/components/Scene/sceneAvailability";
import type { NeoDay } from "@/lib/neo/types";

export default function CollapsibleNeoList({ day }: { day: NeoDay }) {
  const availability = useSceneAvailability();

  if (availability === "no-webgl" || availability === "scene-error") {
    return null;
  }

  return (
    <div className="container my-4">
      <AccessibleNeoList
        day={day}
        collapsible
        idPrefix="accessible-neo-list"
      />
    </div>
  );
}
