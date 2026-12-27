import { GONE, PARTS } from "../engine/layout";

/**
 * Draws every payment as a grain, and lets the grains run from one picture to
 * the next. The graphics card moves them, so a million are no problem.
 */

const KINDS = 5;

const VERTEX = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec2 aFrom;
layout(location = 1) in vec2 aTo;
layout(location = 2) in uvec4 aKinds;
uniform float uTime, uSizeFrom, uSizeTo, uKindMix, uPour;
uniform vec2 uScreen;
uniform int uKindFrom, uKindTo, uPicked;
uniform vec3 uColours[${KINDS}];
/** The loupe: its middle, radius and how many times it enlarges. */
uniform vec4 uLens;
out vec2 vPlace;
flat out vec3 vColour;
flat out float vSize, vTurn, vPicked;
flat out int vKind;

float random(uint n) {
  n = (n << 13u) ^ n;
  n = n * (n * n * 15731u + 789221u) + 1376312589u;
  return float(n & 0x7fffffffu) / 2147483647.;
}
int kindOf(int side) {
  return int(side == 0 ? aKinds.x : side == 1 ? aKinds.y : side == 2 ? aKinds.z : aKinds.w);
}

void main() {
  float r = random(uint(gl_VertexID)), r2 = random(uint(gl_VertexID) + 7919u);
  vec2 to = aTo / ${PARTS}.;
  bool comes = aFrom.x < -5000., goes = aTo.x > ${GONE - 1}.;
  vPlace = vec2(-1e4);
  vPicked = 0.;
  vKind = kindOf(uKindTo);
  vColour = mix(uColours[kindOf(uKindFrom)], uColours[vKind], uKindMix) * (.93 + .14 * r2);
  vTurn = r * 6.2831853;
  vSize = 0.;
  gl_PointSize = 0.;
  gl_Position = vec4(3., 3., 3., 1.);
  if (comes && goes) return;

  float late = .4 * r;
  if (uPour > 0.) late = mix(late, clamp(.62 * to.x / uScreen.x + .1 * (1. - to.y / uScreen.y) + .1 * r, 0., .82), uPour);
  float t = clamp((uTime - late) / (1. - max(.4, .82 * uPour)), 0., 1.);
  vec2 p;
  if (comes) {
    // Falls from above, faster and faster.
    p = vec2(to.x, mix(-30. - (.2 + .5 * r2) * uScreen.y, to.y, t * t));
  } else if (goes) {
    if (t >= 1.) return;
    p = aFrom + vec2((r2 - .5) * 90. * t, t * t * (uScreen.y - aFrom.y + 40.));
  } else {
    float e = t * t * t * (t * (t * 6. - 15.) + 10.);
    vec2 way = to - aFrom;
    p = mix(aFrom, to, e) + vec2(-way.y, way.x) * sin(e * 3.14159) * (r2 - .5) * .22;
  }
  vPlace = p;

  float size = mix(uSizeFrom, uSizeTo, smoothstep(0., 1., comes ? 1. : t));
  if (uLens.w > 0.) {
    p = uLens.xy + (p - uLens.xy) * uLens.w;
    size *= uLens.w;
    if (distance(p, uLens.xy) > uLens.z + size) return;
  }
  if (gl_VertexID == uPicked) {
    vPicked = 1.;
    size *= 1.5;
  }
  vSize = size;
  gl_PointSize = max(size, 1.);
  gl_Position = vec4(p / uScreen * 2. - 1., vPicked > 0. ? -.5 : 0., 1.);
  gl_Position.y *= -1.;
}`;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
uniform vec4 uLens;
uniform vec2 uScreen;
uniform bool uSand;
flat in vec3 vColour;
flat in float vSize, vTurn, vPicked;
flat in int vKind;
out vec4 colour;
void main() {
  float edge = 1.;
  if (uLens.w > 0.) {
    vec2 at = vec2(gl_FragCoord.x, uScreen.y - gl_FragCoord.y);
    edge = clamp(uLens.z - distance(at, uLens.xy) + .5, 0., 1.);
    if (edge <= 0.) discard;
  }
  if (uSand && uLens.w == 0. || vSize < 3.) { colour = vec4(vColour * edge, edge); return; }
  vec2 q = gl_PointCoord * 2. - 1.;
  float soft = 2.4 / vSize;
  if (vSize < 11.) {
    float a = smoothstep(1., 1. - soft, length(q)) * edge;
    colour = vec4(vColour * (1.02 - .16 * (q.x + q.y)) * a, a);
    return;
  }
  // Close up, each kind has its own shape: rice, chickpea, red lentil, mung bean, kidney bean.
  float c = cos(vTurn), s = sin(vTurn);
  vec2 o = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  vec2 r = vKind == 0 ? vec2(.98, .40) : vKind == 1 ? vec2(.90, .84) : vKind == 2 ? vec2(.90, .80) : vKind == 3 ? vec2(.96, .70) : vec2(.98, .62);
  if (vKind == 4) o.y += .26 * o.x * o.x - .1;
  if (vKind == 1) r.y *= 1. - .16 * smoothstep(.2, .9, o.x);
  vec2 e = o / r;
  float d = length(e), a = smoothstep(1., 1. - soft * 1.3, d);
  float high = sqrt(max(0., 1. - d * d));
  vec3 n = normalize(vec3(e * .9, high * (vKind == 2 ? 1.6 : 1.) + .08));
  // Back to the screen, so the light always comes from the upper left.
  n.xy = vec2(n.x * c + n.y * s, -n.x * s + n.y * c);
  float light = max(dot(n, normalize(vec3(-.45, -.62, .72))), 0.);
  vec3 shade = vColour * (.42 + .72 * light);
  shade += vec3(1., .97, .9) * pow(light, 26.) * (vKind == 0 ? .16 : .3);
  // The seam of a chickpea and the eye of a mung bean.
  if (vKind == 1) shade *= 1. - .3 * smoothstep(.1, .0, abs(o.y)) * smoothstep(-.1, .7, o.x);
  if (vKind == 3) shade = mix(shade, vec3(.93, .92, .84) * (.6 + .5 * light), smoothstep(.3, .22, length((o - vec2(0., .5)) / vec2(1., .34))) * .85);
  if (vKind == 4) shade = mix(shade, shade * .35, smoothstep(.2, .1, length((o - vec2(0., .46)) / vec2(1., .5))));
  if (vPicked > 0.) {
    float ring = smoothstep(1. - soft, 1. - soft * 2., length(q)) * smoothstep(1. - soft * 3.4, 1. - soft * 2.4, length(q));
    shade = mix(shade, vec3(1.), ring);
    a = max(a, ring);
  }
  a *= edge;
  colour = vec4(shade * a, a);
}`;

/** Only keeps the places, so that a new move can start in the middle of another. */
const NOTHING = `#version 300 es
precision highp float;
out vec4 colour;
void main() { colour = vec4(0.); }`;

export type Colours = Record<number, [number, number, number]>;

export type Show = {
  places: Uint16Array;
  size: number;
  sand: boolean;
  /** 0 plan, 1 status, 2 method, 3 region. */
  kind: number;
  seconds: number;
  /** The grains are poured in from left to right. */
  pour?: boolean;
};

export class Grains {
  private readonly gl: WebGL2RenderingContext;
  private readonly draw: WebGLProgram;
  private readonly keep: WebGLProgram;
  private readonly names = new Map<string, WebGLUniformLocation | null>();
  private readonly feedback: WebGLTransformFeedback;
  private arrays: [WebGLVertexArrayObject, WebGLVertexArrayObject];
  private from: [WebGLBuffer, WebGLBuffer];
  private readonly to: WebGLBuffer;
  private started = 0;
  private seconds = 0;
  private pour = 0;
  private sizeFrom = 4;
  private sizeTo = 4;
  private sand = true;
  private kindFrom = 0;
  private kindTo = 0;
  private frame = 0;
  private asked = true;
  private width = 1;
  private height = 1;
  private lens: { x: number; y: number; radius: number; zoom: number } | null =
    null;
  private picked = -1;
  /** Called after each picture, for the numbers that move along. */
  onDraw?: (progress: number) => void;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly count: number,
    kinds: Uint8Array,
    private readonly colours: number[],
    private readonly cloth: [number, number, number],
  ) {
    const gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    if (!gl) throw new Error("This browser has no WebGL 2");
    this.gl = gl;
    this.draw = this.program(VERTEX, FRAGMENT);
    this.keep = this.program(VERTEX, NOTHING, ["vPlace"]);

    const buffer = (data: AllowSharedBufferSource | number, usage: number) => {
      const made = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, made);
      if (typeof data === "number") gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      else gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      return made;
    };
    const nowhere = new Float32Array(count * 2).fill(-1e4);
    this.from = [
      buffer(nowhere, gl.DYNAMIC_COPY),
      buffer(nowhere, gl.DYNAMIC_COPY),
    ];
    this.to = buffer(new Uint16Array(count * 2).fill(GONE), gl.DYNAMIC_DRAW);
    const sides = buffer(kinds, gl.STATIC_DRAW);
    this.arrays = this.from.map((from) => {
      const array = gl.createVertexArray();
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, from);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.to);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, sides);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, 0, 0);
      return array;
    }) as [WebGLVertexArrayObject, WebGLVertexArrayObject];
    gl.bindVertexArray(null);
    this.feedback = gl.createTransformFeedback();
  }

  private program(vertex: string, fragment: string, keep?: string[]) {
    const { gl } = this;
    const made = gl.createProgram();
    for (const [type, text] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader) ?? "Shader error");
      }
      gl.attachShader(made, shader);
    }
    if (keep) gl.transformFeedbackVaryings(made, keep, gl.SEPARATE_ATTRIBS);
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(made) ?? "Program error");
    }
    return made;
  }

  private place(program: WebGLProgram, name: string) {
    const key = `${program === this.draw ? "d" : "k"}${name}`;
    if (!this.names.has(key)) {
      this.names.set(key, this.gl.getUniformLocation(program, name));
    }
    return this.names.get(key)!;
  }

  resize(width: number, height: number) {
    this.width = this.canvas.width = width;
    this.height = this.canvas.height = height;
    this.ask();
  }

  /** Where the move is, 0 to 1. */
  private get progress() {
    if (this.seconds <= 0) return 1;
    return Math.min(
      1,
      (performance.now() - this.started) / 1000 / this.seconds,
    );
  }

  private setUniforms(program: WebGLProgram, progress: number, lens: boolean) {
    const { gl } = this;
    const at = (name: string) => this.place(program, name);
    gl.useProgram(program);
    gl.uniform1f(at("uTime"), progress);
    gl.uniform1f(at("uPour"), this.pour);
    gl.uniform1f(at("uSizeFrom"), this.sizeFrom);
    gl.uniform1f(at("uSizeTo"), this.sizeTo);
    gl.uniform2f(at("uScreen"), this.width, this.height);
    gl.uniform1i(at("uKindFrom"), this.kindFrom);
    gl.uniform1i(at("uKindTo"), this.kindTo);
    gl.uniform1f(at("uKindMix"), Math.min(1, progress * 2.2));
    gl.uniform1i(at("uPicked"), lens ? this.picked : -1);
    gl.uniform1i(at("uSand"), this.sand ? 1 : 0);
    gl.uniform3fv(at("uColours[0]"), this.colours);
    const { x = 0, y = 0, radius = 0, zoom = 0 } = (lens && this.lens) || {};
    gl.uniform4f(at("uLens"), x, y, radius, zoom);
  }

  /** Sends the grains to new places. A move that is under way goes on from where it is. */
  show({ places, size, sand, kind, seconds, pour = false }: Show) {
    const { gl } = this;
    const progress = this.progress;
    this.setUniforms(this.keep, progress, false);
    gl.bindVertexArray(this.arrays[0]);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, this.feedback);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, this.from[1]);
    gl.enable(gl.RASTERIZER_DISCARD);
    gl.beginTransformFeedback(gl.POINTS);
    gl.drawArrays(gl.POINTS, 0, this.count);
    gl.endTransformFeedback();
    gl.disable(gl.RASTERIZER_DISCARD);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
    gl.bindVertexArray(null);
    this.from.reverse();
    this.arrays.reverse();

    gl.bindBuffer(gl.ARRAY_BUFFER, this.to);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, places);
    this.sizeFrom += (this.sizeTo - this.sizeFrom) * progress;
    this.sizeTo = size;
    this.sand = sand;
    this.kindFrom = this.kindTo;
    this.kindTo = kind;
    this.seconds = seconds;
    this.pour = pour ? 1 : 0;
    this.started = performance.now();
    this.picked = -1;
    this.ask();
  }

  /** Grains under the loupe are drawn so large that one can tell them apart. */
  look(lens: typeof this.lens) {
    this.lens = lens;
    if (!lens) this.picked = -1;
    this.ask();
  }

  pick(row: number) {
    if (row === this.picked) return;
    this.picked = row;
    this.ask();
  }

  /** How large a grain is on the screen at the moment, in device pixels. */
  get size() {
    return this.sizeTo;
  }

  ask() {
    this.asked = true;
    if (!this.frame) this.frame = requestAnimationFrame(this.step);
  }

  private step = () => {
    this.frame = 0;
    const progress = this.progress;
    this.asked = false;
    this.paint(progress);
    this.onDraw?.(progress);
    if (progress < 1 || this.asked) this.ask();
  };

  private paint(progress: number) {
    const { gl } = this;
    gl.viewport(0, 0, this.width, this.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(this.arrays[0]);
    if (!this.sand) gl.enable(gl.BLEND);
    else gl.disable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.setUniforms(this.draw, progress, false);
    gl.drawArrays(gl.POINTS, 0, this.count);

    if (this.lens && this.lens.zoom > 0) {
      // Clean cloth under the loupe, then the same grains again, enlarged.
      const { x, y, radius } = this.lens;
      gl.enable(gl.SCISSOR_TEST);
      this.disc(x, y, radius);
      gl.disable(gl.SCISSOR_TEST);
      gl.enable(gl.BLEND);
      this.setUniforms(this.draw, progress, true);
      gl.drawArrays(gl.POINTS, 0, this.count);
      if (this.picked >= 0) gl.drawArrays(gl.POINTS, this.picked, 1);
    }
    gl.bindVertexArray(null);
  }

  /** A round piece of cloth, laid in rows of pixels. */
  private disc(x: number, y: number, radius: number) {
    const { gl, cloth } = this;
    gl.clearColor(cloth[0], cloth[1], cloth[2], 1);
    const r = Math.floor(radius);
    for (let row = -r; row < r; row++) {
      const half = Math.floor(Math.sqrt(r * r - row * row));
      gl.scissor(
        Math.round(x) - half,
        this.height - Math.round(y) + row,
        half * 2,
        1,
      );
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.frame = -1;
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
