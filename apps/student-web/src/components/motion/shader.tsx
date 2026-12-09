"use client";

/**
 * A real fragment shader, written here, in ~120 lines of raw WebGL — no three.js, no
 * shader package, nothing copied from a catalogue.
 *
 * Why raw WebGL rather than a library: three.js is ~150 kB gzipped for one full-screen
 * quad, which is indefensible on a ₹12,000 Android phone. This costs about 2 kB and does
 * the same job: one triangle pair, one fragment program, one uniform per frame.
 *
 * Guard rails, because a shader is the most expensive thing on the page:
 *  - never runs under `prefers-reduced-motion` or `prefers-reduced-data`;
 *  - never runs on a device reporting fewer than four cores;
 *  - draws at 0.65× resolution, capped at 1.5 DPR, so fill rate stays cheap;
 *  - stops entirely while off-screen, and on tab hide;
 *  - silently renders nothing if the context or the program fails, leaving the CSS aurora
 *    behind it as the visible background.
 */

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const VERTEX = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAGMENT = `
precision mediump float;

uniform vec2  u_res;
uniform float u_time;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.55;
  for (int i = 0; i < 3; i++) {
    value += amp * noise(p);
    p *= 2.02;
    amp *= 0.5;
  }
  return value;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res.xy;
  vec2 p = uv * vec2(u_res.x / u_res.y, 1.0) * 2.4;

  float t = u_time * 0.035;
  float drift = fbm(p + vec2(t, -t * 0.6));
  float second = fbm(p * 1.7 + vec2(-t * 0.8, t * 0.5) + drift);

  vec3 paper  = vec3(0.980, 0.969, 0.941);
  vec3 brand  = vec3(0.043, 0.365, 0.275);
  vec3 ochre  = vec3(0.561, 0.353, 0.102);
  vec3 sky    = vec3(0.169, 0.365, 0.541);

  float a = smoothstep(0.15, 0.85, drift);
  float b = smoothstep(0.20, 0.90, second);

  vec3 colour = mix(paper, brand, a * 0.16);
  colour = mix(colour, sky, b * 0.10);
  colour = mix(colour, ochre, pow(b, 2.0) * 0.06);

  // A soft vignette keeps the text legible wherever the noise lands.
  vec2 centred = uv - 0.5;
  float vig = smoothstep(0.85, 0.25, length(centred));
  colour = mix(paper, colour, 0.55 + vig * 0.45);

  gl_FragColor = vec4(colour, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function ShaderBackdrop({ className, speed = 1 }: { className?: string; speed?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const motionOk = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dataOk = !window.matchMedia("(prefers-reduced-data: reduce)").matches;
    const cores = navigator.hardwareConcurrency ?? 8;
    setAllowed(motionOk && dataOk && cores >= 4);
  }, []);

  useEffect(() => {
    if (!allowed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) return;

    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "u_res");
    const uTime = gl.getUniformLocation(program, "u_time");

    const scale = 0.65;
    const maxDpr = 1.5;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr) * scale;
      const width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    };

    let visible = true;
    let running = true;
    let frame = 0;
    const started = performance.now();

    const draw = (now: number) => {
      if (!running) return;
      frame = window.requestAnimationFrame(draw);
      if (!visible || document.hidden) return;
      resize();
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, ((now - started) / 1000) * speed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { rootMargin: "120px" }
    );
    observer.observe(canvas);

    frame = window.requestAnimationFrame(draw);

    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [allowed, speed]);

  if (!allowed) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-shader="true"
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
    />
  );
}
