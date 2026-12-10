"use client";

import { useEffect } from "react";

// Safari (every iPhone) and Firefox can't draw corner-shape: squircle yet.
// There, clip each .sq element to a superellipse path so corners stay smooth
// (G2). It runs only in those browsers, and stops itself once they support it.

const EXPONENT = 4; // a classic squircle, the same curve as corner-shape: squircle

function squirclePolygon(w: number, h: number, extent: number) {
  const e = Math.min(extent, w / 2, h / 2);
  const corners: [number, number, number, number][] = [
    [w - e, e, 90, 0],
    [w - e, h - e, 0, -90],
    [e, h - e, -90, -180],
    [e, e, 180, 90],
  ];
  const points: string[] = [];
  for (const [cx, cy, from, to] of corners) {
    for (let i = 0; i <= 8; i++) {
      const a = ((from + ((to - from) * i) / 8) * Math.PI) / 180;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const x = cx + e * Math.sign(c) * Math.abs(c) ** (2 / EXPONENT);
      const y = cy - e * Math.sign(s) * Math.abs(s) ** (2 / EXPONENT);
      points.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`);
    }
  }
  return `polygon(${points.join(",")})`;
}

function shape(el: HTMLElement) {
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  if (!w || !h) return;
  const radius = parseFloat(getComputedStyle(el).getPropertyValue("--sq-r")) || 16;
  // Match the native look, which scales the radius by 1.6 (see globals.css).
  el.style.clipPath = squirclePolygon(w, h, radius * 1.6);
}

export function SquircleFallback() {
  useEffect(() => {
    if (typeof CSS !== "undefined" && CSS.supports("corner-shape", "squircle")) return;

    const resize = new ResizeObserver((entries) => {
      for (const entry of entries) shape(entry.target as HTMLElement);
    });
    const watch = (root: ParentNode) => {
      root.querySelectorAll<HTMLElement>(".sq:not(.sq-native)").forEach((el) => {
        if (el.dataset.sqWatched) return;
        el.dataset.sqWatched = "1";
        resize.observe(el);
      });
    };
    watch(document);
    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;
          if (node.matches(".sq:not(.sq-native)") && !node.dataset.sqWatched) {
            node.dataset.sqWatched = "1";
            resize.observe(node);
          }
          watch(node);
        });
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      resize.disconnect();
      mutations.disconnect();
    };
  }, []);
  return null;
}
