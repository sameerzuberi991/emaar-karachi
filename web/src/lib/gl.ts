const VERT = '#version 300 es\nin vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
/** Full-screen fragment shader with float/vec uniforms and textures. Returns null when WebGL2 is unavailable. */
export function quad(canvas: HTMLCanvasElement, frag: string, alpha = false) {
  const gl = canvas.getContext('webgl2', { alpha, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) ?? 'shader'); return o; };
  const pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;\n' + frag)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const loc = new Map<string, WebGLUniformLocation | null>(), L = (n: string) => { if (!loc.has(n)) loc.set(n, gl.getUniformLocation(pr, n)); return loc.get(n)!; };
  return {
    gl,
    texture(img: TexImageSource) {
      const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
    },
    draw(u: Record<string, number | number[]>, tex: Record<string, WebGLTexture> = {}) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      Object.entries(u).forEach(([k, v]) => { if (typeof v === 'number') gl.uniform1f(L(k), v); else if (v.length === 2) gl.uniform2f(L(k), v[0], v[1]); else gl.uniform3f(L(k), v[0], v[1], v[2]); });
      Object.entries(tex).forEach(([k, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(L(k), i); }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
