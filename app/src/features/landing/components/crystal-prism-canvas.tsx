import { useReducedMotion, type MotionValue } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { ThemeMode } from '../hooks/use-landing-prefs.ts'

export interface CrystalPrismCanvasProps {
  pointerX: MotionValue<number>
  pointerY: MotionValue<number>
  theme: ThemeMode
}

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_pointer;
uniform float u_dark;

mat2 rot(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdOctahedron(vec3 p, float s) {
  p = abs(p);
  return (p.x + p.y + p.z - s) * 0.57735027;
}

float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float mapScene(vec3 p) {
  float t = u_time * 0.42;
  vec3 q = p;
  q.y -= sin(u_time * 0.9) * 0.035;
  q.xz *= rot(0.38 + sin(t * 0.6) * 0.16 + u_pointer.x * 0.3);
  q.yz *= rot(-0.14 + u_pointer.y * 0.2);

  vec3 p1 = q;
  p1.y *= 0.72;
  float core = sdOctahedron(p1, 1.08);
  float slice = sdBox(q - vec3(0.0, -0.08, 0.0), vec3(0.68, 1.18, 0.68)) - 0.06;
  float mainCrystal = max(core, slice * 0.85);

  vec3 p2 = q - vec3(-0.46, -0.26, -0.18);
  p2.xz *= rot(-0.55);
  p2.xy *= rot(0.24);
  float leftWing = sdOctahedron(p2 * vec3(1.15, 0.85, 1.15), 0.72) - 0.025;

  vec3 p3 = q - vec3(0.42, 0.18, 0.14);
  p3.xz *= rot(0.62);
  p3.xy *= rot(-0.28);
  float rightShard = sdOctahedron(p3 * vec3(1.2, 0.9, 1.2), 0.64) - 0.02;

  float facetWave = sin(q.x * 9.0 + q.y * 6.0) * sin(q.z * 8.0) * 0.012;

  float d = smin(mainCrystal, leftWing, 0.16);
  d = smin(d, rightShard, 0.14);
  return d + facetWave;
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0022, -0.0022);
  return normalize(
    e.xyy * mapScene(p + e.xyy) +
    e.yyx * mapScene(p + e.yyx) +
    e.yxy * mapScene(p + e.yxy) +
    e.xxx * mapScene(p + e.xxx)
  );
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
  uv.y -= 0.04;

  vec3 ro = vec3(0.0, 0.06, 3.05);
  vec3 rd = normalize(vec3(uv, -1.52));

  float t = 0.0;
  float hit = 0.0;
  vec3 pos = ro;

  for (int i = 0; i < 64; i++) {
    pos = ro + rd * t;
    float d = mapScene(pos);
    if (d < 0.0018) {
      hit = 1.0;
      break;
    }
    if (t > 6.5) break;
    t += d * 0.85;
  }

  float centerGlow = exp(-dot(uv - vec2(0.02, 0.04), uv - vec2(0.02, 0.04)) * 3.8);
  vec3 lightHalo = mix(vec3(0.22, 0.64, 0.96), vec3(0.96, 0.84, 0.76), smoothstep(-0.1, 0.45, uv.x));
  vec3 darkHalo = mix(vec3(0.08, 0.38, 0.92), vec3(0.75, 0.48, 0.28), smoothstep(-0.1, 0.48, uv.x));
  vec3 haloColor = mix(lightHalo, darkHalo, u_dark);

  if (hit < 0.5) {
    float alpha = centerGlow * mix(0.24, 0.34, u_dark) * smoothstep(-0.56, 0.05, uv.y);
    gl_FragColor = vec4(haloColor, alpha);
    return;
  }

  vec3 n = calcNormal(pos);
  vec3 v = -rd;

  vec3 keyDir = normalize(vec3(-0.45, 0.72, 0.65));
  vec3 warmRimDir = normalize(vec3(0.92, 0.28, 0.32));
  vec3 fillDir = normalize(vec3(0.0, -0.8, 0.5));

  float diffKey = max(dot(n, keyDir), 0.0);
  float diffWarm = max(dot(n, warmRimDir), 0.0);
  float diffFill = max(dot(n, fillDir), 0.0);
  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.0);

  vec3 halfKey = normalize(keyDir + v);
  float specKey = pow(max(dot(n, halfKey), 0.0), 52.0);
  vec3 halfWarm = normalize(warmRimDir + v);
  float specWarm = pow(max(dot(n, halfWarm), 0.0), 28.0);

  float innerBand = 0.5 + 0.5 * sin(pos.y * 5.2 - pos.x * 3.4 + u_time * 0.75);
  vec3 deepCobalt = mix(vec3(0.03, 0.22, 0.68), vec3(0.02, 0.11, 0.36), u_dark);
  vec3 vividAzure = mix(vec3(0.05, 0.54, 0.94), vec3(0.11, 0.48, 0.98), u_dark);
  vec3 glacialCyan = mix(vec3(0.42, 0.84, 0.99), vec3(0.28, 0.74, 1.0), u_dark);
  vec3 warmSun = mix(vec3(0.99, 0.78, 0.64), vec3(1.0, 0.68, 0.42), u_dark);
  vec3 mistTone = mix(vec3(0.79, 0.88, 0.94), vec3(0.03, 0.07, 0.14), u_dark);

  vec3 baseCol = mix(deepCobalt, vividAzure, 0.35 + 0.65 * diffKey);
  baseCol = mix(baseCol, glacialCyan, innerBand * 0.45 + fresnel * 0.45);
  baseCol += warmSun * (pow(diffWarm, 2.2) * 0.42 + specWarm * 0.55);
  baseCol += vec3(0.92, 0.97, 1.0) * (specKey * 0.82 + fresnel * 0.46);
  baseCol += vec3(0.32, 0.58, 0.88) * diffFill * 0.25;

  float bottomMist = smoothstep(-0.52, -0.02, uv.y);
  vec3 finalCol = mix(mistTone, baseCol, 0.25 + 0.75 * bottomMist);
  float finalAlpha = clamp(0.18 + 0.82 * bottomMist, 0.0, 1.0);

  gl_FragColor = vec4(finalCol, finalAlpha);
}
`

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function detectWebGlSupport(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const probe = document.createElement('canvas')
    return Boolean(probe.getContext('webgl'))
  } catch {
    return false
  }
}

export function CrystalPrismCanvas({ pointerX, pointerY, theme }: CrystalPrismCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const themeRef = useRef<ThemeMode>(theme)
  const prefersReducedMotion = useReducedMotion()
  const [hasWebGl] = useState<boolean>(detectWebGlSupport)

  useEffect(() => {
    themeRef.current = theme
  }, [theme])

  useEffect(() => {
    if (!hasWebGl) return
    const canvas = canvasRef.current
    if (!canvas) return

    let gl: WebGLRenderingContext | null = null
    try {
      gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false })
    } catch {
      gl = null
    }
    if (!gl) return

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
    if (!vs || !fs) return

    const program = gl.createProgram()
    if (!program) return
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )

    const posLoc = gl.getAttribLocation(program, 'a_pos')
    const resLoc = gl.getUniformLocation(program, 'u_resolution')
    const timeLoc = gl.getUniformLocation(program, 'u_time')
    const ptrLoc = gl.getUniformLocation(program, 'u_pointer')
    const darkLoc = gl.getUniformLocation(program, 'u_dark')

    const resize = () => {
      if (!canvas || !gl) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      const width = Math.max(1, Math.round(rect.width * dpr))
      const height = Math.max(1, Math.round(rect.height * dpr))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      gl.viewport(0, 0, width, height)
    }

    resize()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    observer?.observe(canvas)

    let rafId = 0
    let currentDark = themeRef.current === 'dark' ? 1 : 0
    const startTime = performance.now()

    const renderFrame = (now: number) => {
      if (!gl || !canvas) return
      const elapsed = prefersReducedMotion ? 0 : (now - startTime) / 1000
      const targetDark = themeRef.current === 'dark' ? 1 : 0
      currentDark += (targetDark - currentDark) * 0.08

      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(program)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.enableVertexAttribArray(posLoc)
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)

      gl.uniform2f(resLoc, canvas.width, canvas.height)
      gl.uniform1f(timeLoc, elapsed)
      gl.uniform2f(ptrLoc, pointerX.get(), pointerY.get())
      gl.uniform1f(darkLoc, currentDark)
      gl.drawArrays(gl.TRIANGLES, 0, 6)

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame)
      }
    }

    rafId = requestAnimationFrame(renderFrame)

    return () => {
      cancelAnimationFrame(rafId)
      observer?.disconnect()
      gl?.deleteBuffer(buffer)
      gl?.deleteProgram(program)
      gl?.deleteShader(vs)
      gl?.deleteShader(fs)
    }
  }, [hasWebGl, pointerX, pointerY, prefersReducedMotion, theme])

  if (!hasWebGl) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none relative flex h-full w-full items-center justify-center"
      >
        <div className="relative h-72 w-56 sm:h-96 sm:w-72">
          <div className="absolute inset-x-4 top-2 bottom-8 rotate-[8deg] rounded-[46%] bg-gradient-to-br from-[#38bdf8] via-[#0c7ff2] to-[#0b3e96] opacity-90 shadow-[0_32px_70px_rgba(10,106,212,0.38)]" />
          <div className="absolute inset-x-10 top-6 bottom-12 -rotate-[12deg] rounded-[40%] bg-gradient-to-tr from-[#0a6ad4] via-[#4cc3ff] to-[#ffe1c7] opacity-80 mix-blend-screen" />
        </div>
      </div>
    )
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none h-full w-full select-none"
    />
  )
}
