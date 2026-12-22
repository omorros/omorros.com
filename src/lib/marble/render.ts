import { COMB, DROP, PALETTE, VORTEX, WAVE, type Op, type Palette } from './ops'

// Paints a marbled sheet (ops.ts) into a canvas with WebGL2. Every pixel
// undoes the operations, last first: inside a drop it takes the drop's
// colour, and past the first operation it is bare paper. Nothing is stored
// but the list of operations, so the paper is sharp at any size.

// A rectangle of the sheet: x, y, width, height, in sheet units.
export type View = readonly [number, number, number, number]

export type Marble = {
  // Takes a new sheet's operations.
  load(ops: Op[]): boolean
  // The finished sheet, with samples x samples points averaged per pixel.
  draw(view: View, samples?: number): void
  // Takes other colours for the next draw.
  colours(palette: Palette): void
  dispose(): void
}

// Painting cost is pixels times operations; past this budget a sheet paints
// at a lower pixel density rather than stall a slow graphics chip.
const BUDGET = 1.2e9

// The pixel density to paint a sheet of `count` operations at, in a canvas of
// this many CSS pixels.
export function density(cssWidth: number, cssHeight: number, count: number) {
  return Math.min(2, devicePixelRatio || 1, Math.sqrt(BUDGET / (cssWidth * cssHeight * count)))
}

const VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0., 1.); }`

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D ops;
uniform int count, samples;
uniform vec4 view;
uniform vec2 size;
uniform vec3 palette[4];
out vec4 colour;

vec3 inkAt(vec2 q) {
  for (int i = count - 1; i >= 0; i--) {
    vec4 a = texelFetch(ops, ivec2(i, 0), 0), b = texelFetch(ops, ivec2(i, 1), 0);
    int kind = int(a.x + .5);
    if (kind == ${DROP}) {
      // A drop of radius r pushed the ink around it outwards.
      float r = a.w;
      vec2 d = q - a.yz;
      float l2 = dot(d, d);
      if (l2 < r * r) return palette[int(b.w + .5)];
      q = a.yz + d * sqrt(1. - r * r / l2);
    } else if (kind == ${COMB}) {
      // The ink moved along the comb, most next to a tine. Back and forth
      // combs taper to nothing halfway between tines, so the ink never tears.
      vec2 m = vec2(cos(a.w), sin(a.w)), n = vec2(-m.y, m.x);
      float s = b.z, across = dot(q - a.yz, n), d, way = 1., f;
      if (s > 0.) {
        d = s * .5 - abs(mod(across, s) - s * .5);
        if (b.w > .5) {
          if (mod(floor(across / s + .5), 2.) > .5) way = -1.;
          float e = exp2(-s * .5 / b.y);
          f = (exp2(-d / b.y) - e) / (1. - e);
        } else f = exp2(-d / b.y);
      } else f = exp2(-abs(across) / b.y);
      q -= m * way * b.x * f;
    } else if (kind == ${WAVE}) {
      vec2 m = vec2(cos(a.w), sin(a.w)), n = vec2(-m.y, m.x);
      q -= m * b.x * sin(6.2831853 * dot(q, n) / b.y + b.z);
    } else if (kind == ${VORTEX}) {
      vec2 d = q - a.yz;
      float t = -a.w * exp(-length(d) / b.x);
      q = a.yz + mat2(cos(t), sin(t), -sin(t), cos(t)) * d;
    }
  }
  return palette[0];
}

void main() {
  vec3 sum = vec3(0.);
  for (int y = 0; y < samples; y++) {
    for (int x = 0; x < samples; x++) {
      vec2 f = (gl_FragCoord.xy - .5 + (vec2(x, y) + .5) / float(samples)) / size;
      f.y = 1. - f.y;
      sum += inkAt(view.xy + f * view.zw);
    }
  }
  colour = vec4(sum / float(samples * samples) / 255., 1.);
}`

export function createMarble(canvas: HTMLCanvasElement, initial: Op[], palette: Palette = PALETTE): Marble | null {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false })
  if (!gl) return null

  const shader = (type: number, source: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, source)
    gl.compileShader(s)
    return s
  }
  const program = gl.createProgram()!
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'corner')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)

  const u = (name: string) => gl.getUniformLocation(program, name)
  gl.uniform1i(u('ops'), 0)
  const colours = (p: Palette) => gl.uniform3fv(u('palette'), new Float32Array(p.flat()))
  colours(palette)

  // The operations as a float texture two rows high: [kind, x, y, a] on the
  // first, [b, c, d, e] on the second.
  let ops: Op[] = []
  const opsTexture = gl.createTexture()
  function load(next: Op[]) {
    if (next.length > gl!.getParameter(gl!.MAX_TEXTURE_SIZE)) return false
    ops = next
    const data = new Float32Array(ops.length * 8)
    ops.forEach((op, i) => {
      data.set(op.slice(0, 4), i * 4)
      data.set(op.slice(4), ops.length * 4 + i * 4)
    })
    gl!.activeTexture(gl!.TEXTURE0)
    gl!.bindTexture(gl!.TEXTURE_2D, opsTexture)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.NEAREST)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.NEAREST)
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA32F, ops.length, 2, 0, gl!.RGBA, gl!.FLOAT, data)
    return true
  }
  if (!load(initial)) return null

  const draw = (view: View, samples = 1) => {
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform1i(u('count'), ops.length)
    gl.uniform1i(u('samples'), samples)
    gl.uniform4fv(u('view'), new Float32Array(view))
    gl.uniform2f(u('size'), canvas.width, canvas.height)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  return {
    load,
    draw,
    colours,
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
