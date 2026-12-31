"use client";

import { memo, useEffect, useRef } from "react";
import * as THREE from "three";

// 3D rain rendered with Three.js line segments
// Sits as a transparent overlay on top of the 2D canvas mountain scene

export const Rain3D = memo(function Rain3D() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // ── Renderer — transparent background so canvas shows through ──
    const isMobile = window.innerWidth < 768;
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.setClearColor(0x000000, 0); // fully transparent
    el.appendChild(renderer.domElement);

    // ── Scene + camera ─────────────────────────────────────────────
    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, el.clientWidth / el.clientHeight, 0.1, 300);
    camera.position.set(0, 8, 28);
    camera.lookAt(0, 0, 0);

    // ── Rain layers: far / mid / near ──────────────────────────────
    // Each layer is a separate LineSegments object so we can:
    //   - size streaks differently per depth
    //   - offset position differently per frame (parallax)
    //   - alpha differently

    interface RainLayer {
      lines:  THREE.LineSegments;
      drops:  Float32Array; // [x, y, z, vx, vy] per drop × 5 floats
      count:  number;
      len:    number;  // streak length world units
      vy:     number;  // fall speed world units / frame
      alpha:  number;
    }

    const LAYERS: { count: number; box: [number,number,number]; len: number; vy: number; alpha: number; zRange: [number,number] }[] = [
      { count: 1800, box: [80, 55, 60], len: 0.55, vy: 0.28, alpha: 0.12, zRange: [-50, -10] },
      { count: 1400, box: [60, 45, 40], len: 0.75, vy: 0.36, alpha: 0.18, zRange: [-20,   5] },
      { count:  900, box: [45, 38, 20], len: 1.00, vy: 0.46, alpha: 0.26, zRange: [ -5,  22] },
    ];

    const rainLayers: RainLayer[] = [];
    const WIND_X = 0.012; // subtle horizontal wind

    LAYERS.forEach((def) => {
      const N    = isMobile ? Math.round(def.count * 0.45) : def.count;
      const drops = new Float32Array(N * 5); // x y z vx vy
      const r    = () => Math.random();

      for (let i = 0; i < N; i++) {
        drops[i*5]   = (r() - 0.5) * def.box[0];
        drops[i*5+1] = r() * def.box[1] - 4;
        drops[i*5+2] = def.zRange[0] + r() * (def.zRange[1] - def.zRange[0]);
        drops[i*5+3] = WIND_X * (0.8 + r() * 0.4);
        drops[i*5+4] = def.vy * (0.8 + r() * 0.4);
      }

      // 2 vertices per streak = N*2 positions
      const positions = new Float32Array(N * 6);
      const colors    = new Float32Array(N * 6);
      const geo       = new THREE.BufferGeometry();
      const posBuf    = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
      const colBuf    = new THREE.BufferAttribute(colors,    3).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute("position", posBuf);
      geo.setAttribute("color",    colBuf);

      const mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent:  true,
        opacity:      1,
        depthWrite:   false,
        blending:     THREE.NormalBlending,
      });

      const lines = new THREE.LineSegments(geo, mat);
      scene.add(lines);
      rainLayers.push({ lines, drops, count: N, len: def.len, vy: def.vy, alpha: def.alpha });
    });

    // ── Splash sprites on ground ───────────────────────────────────
    const SPLASH_N = isMobile ? 90 : 200;
    const splashData = Array.from({ length: SPLASH_N }, () => ({
      x:    (Math.random() - 0.5) * 70,
      z:    (Math.random() - 0.5) * 40 - 5,
      life: Math.random(),
      dur:  0.3 + Math.random() * 0.9,
    }));

    const splashPos  = new Float32Array(SPLASH_N * 3);
    const splashLife = new Float32Array(SPLASH_N);
    const splashGeo  = new THREE.BufferGeometry();
    const splashPB   = new THREE.BufferAttribute(splashPos, 3).setUsage(THREE.DynamicDrawUsage);
    const splashLB   = new THREE.BufferAttribute(splashLife, 1).setUsage(THREE.DynamicDrawUsage);
    splashGeo.setAttribute("position", splashPB);
    splashGeo.setAttribute("aLife", splashLB);

    const splashMat = new THREE.ShaderMaterial({
      vertexShader: `
        attribute float aLife;
        varying float vLife;
        void main(){
          vLife = aLife;
          gl_PointSize = 5.0 + aLife * 22.0;
          gl_Position  = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying float vLife;
        void main(){
          float d      = length(gl_PointCoord - 0.5) * 2.0;
          float radius = 0.18 + vLife * 0.6;
          float ring   = abs(d - radius);
          float a      = smoothstep(0.30, 0.0, ring) * (1.0 - vLife) * 0.55;
          gl_FragColor = vec4(0.42, 0.50, 0.72, a);
        }
      `,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(splashGeo, splashMat));

    // ── Resize ─────────────────────────────────────────────────────
    const onResize = () => {
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener("resize", onResize);

    // ── Animation loop ─────────────────────────────────────────────
    let prev = -1, rafId = 0;

    function tick(ts: number) {
      if (prev < 0) prev = ts;
      const dtSec = Math.min(0.05, Math.max(0.001, (ts - prev) * 0.001));
      const step  = dtSec * 60; // normalise motion to 60fps
      prev = ts;

      // Update each rain layer
      rainLayers.forEach((layer) => {
        const { drops, count, len, alpha } = layer;
        const geo  = layer.lines.geometry;
        const pos  = geo.attributes.position.array as Float32Array;
        const col  = geo.attributes.color.array    as Float32Array;

        for (let i = 0; i < count; i++) {
          // Update position
          drops[i*5]   += drops[i*5+3] * step; // x += wind
          drops[i*5+1] -= drops[i*5+4] * step; // y -= fall speed

          // Reset when below ground
          if (drops[i*5+1] < -4.5) {
            drops[i*5]   = (Math.random() - 0.5) * 80;
            drops[i*5+1] = 50 + Math.random() * 10;
          }

          const x = drops[i*5], y = drops[i*5+1], z = drops[i*5+2];

          // Head vertex (bright)
          pos[i*6]   = x;
          pos[i*6+1] = y;
          pos[i*6+2] = z;

          // Tail vertex (transparent, offset by wind + fall direction)
          pos[i*6+3] = x - drops[i*5+3] * 8;
          pos[i*6+4] = y + len;
          pos[i*6+5] = z;

          // Head: bright blue-grey
          col[i*6]   = 0.38 * alpha * 1.8;
          col[i*6+1] = 0.44 * alpha * 1.8;
          col[i*6+2] = 0.60 * alpha * 1.8;

          // Tail: fade out
          col[i*6+3] = 0.004;
          col[i*6+4] = 0.005;
          col[i*6+5] = 0.010;
        }

        geo.attributes.position.needsUpdate = true;
        geo.attributes.color.needsUpdate    = true;
      });

      // Update splashes
      splashData.forEach((s, i) => {
        s.life += dtSec;
        if (s.life > s.dur) {
          s.life = 0;
          s.dur  = 0.3 + Math.random() * 0.9;
          s.x    = (Math.random() - 0.5) * 70;
          s.z    = (Math.random() - 0.5) * 40 - 5;
        }
        splashPos[i*3]   = s.x;
        splashPos[i*3+1] = -4.4;
        splashPos[i*3+2] = s.z;
        splashLife[i]    = Math.min(1, s.life / s.dur);
      });
      splashPB.needsUpdate = true;
      splashLB.needsUpdate = true;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      rainLayers.forEach((l) => {
        l.lines.geometry.dispose();
        (l.lines.material as THREE.Material).dispose();
      });
      splashGeo.dispose();
      splashMat.dispose();
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={ref}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 2 }}
    />
  );
});
