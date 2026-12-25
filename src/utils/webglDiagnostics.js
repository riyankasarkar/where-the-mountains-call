/**
 * Lightweight WebGL diagnostic logger and optional `?debug=webgl` HUD store.
 * Captures GPU capabilities, context lifecycle, shader/init errors, texture
 * failures, and first-frame confirmation for debugging on real mobile devices.
 */

const state = {
  webglProbe: null,
  isWebGL2: null,
  renderer: 'unknown',
  vendor: 'unknown',
  maxTextureSize: 0,
  maxRenderbufferSize: 0,
  maxVertexUniforms: 0,
  maxFragmentUniforms: 0,
  canvasWidth: 0,
  canvasHeight: 0,
  clientWidth: 0,
  clientHeight: 0,
  dpr: 1,
  renderPath: 'pending',
  profileTier: 'unknown',
  enablePost: false,
  isMobile: false,
  isTablet: false,
  frameCount: 0,
  firstFrameMs: null,
  contextLostCount: 0,
  contextRestoredCount: 0,
  errors: [],
  textureErrors: [],
  listeners: new Set(),
  bootTime: typeof performance !== 'undefined' ? performance.now() : 0,
};

function notify() {
  state.listeners.forEach((fn) => {
    try {
      fn({ ...state, errors: [...state.errors], textureErrors: [...state.textureErrors] });
    } catch {
      // Never break rendering from diagnostics
    }
  });
}

export function isWebGLDebugEnabled() {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('debug') === 'webgl';
  } catch {
    return false;
  }
}

export function logWebGL(level, message, extra) {
  const prefix = '[Mountains WebGL]';
  if (level === 'error') {
    state.errors.push(String(message));
    if (state.errors.length > 8) state.errors.shift();
    console.error(prefix, message, extra ?? '');
  } else if (level === 'warn') {
    console.warn(prefix, message, extra ?? '');
  } else if (isWebGLDebugEnabled()) {
    console.info(prefix, message, extra ?? '');
  }
  notify();
}

export function recordWebGLProbe(probe) {
  state.webglProbe = probe;
  notify();
}

export function recordProfile(profile) {
  state.profileTier = profile.tier;
  state.enablePost = profile.enablePost;
  state.isMobile = profile.isMobile;
  state.isTablet = profile.isTablet;
  notify();
}

export function recordRenderPath(path) {
  if (state.renderPath !== path) {
    state.renderPath = path;
    logWebGL('info', `Render path: ${path}`);
  }
}

export function recordTextureError(url) {
  state.textureErrors.push(String(url));
  if (state.textureErrors.length > 6) state.textureErrors.shift();
  logWebGL('error', `Texture load failed: ${url}`);
}

export function recordRendererInfo(gl) {
  try {
    const ctx = gl.getContext();
    const caps = gl.capabilities;
    const canvas = gl.domElement;

    state.isWebGL2 = Boolean(caps?.isWebGL2);
    state.dpr = gl.getPixelRatio();
    state.canvasWidth = canvas?.width || 0;
    state.canvasHeight = canvas?.height || 0;
    state.clientWidth = canvas?.clientWidth || 0;
    state.clientHeight = canvas?.clientHeight || 0;

    if (ctx) {
      state.maxTextureSize = ctx.getParameter(ctx.MAX_TEXTURE_SIZE) || 0;
      state.maxRenderbufferSize = ctx.getParameter(ctx.MAX_RENDERBUFFER_SIZE) || 0;
      state.maxVertexUniforms = ctx.getParameter(ctx.MAX_VERTEX_UNIFORM_VECTORS) || 0;
      state.maxFragmentUniforms = ctx.getParameter(ctx.MAX_FRAGMENT_UNIFORM_VECTORS) || 0;

      const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        state.vendor = String(ctx.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || 'unknown');
        state.renderer = String(ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || 'unknown');
      } else {
        state.vendor = String(ctx.getParameter(ctx.VENDOR) || 'unknown');
        state.renderer = String(ctx.getParameter(ctx.RENDERER) || 'unknown');
      }

      const attrs = ctx.getContextAttributes?.();
      logWebGL('info', 'Renderer initialized', {
        webgl2: state.isWebGL2,
        vendor: state.vendor,
        renderer: state.renderer,
        canvas: `${state.canvasWidth}x${state.canvasHeight}`,
        css: `${state.clientWidth}x${state.clientHeight}`,
        dpr: state.dpr,
        maxTextureSize: state.maxTextureSize,
        maxRenderbufferSize: state.maxRenderbufferSize,
        attrs,
      });
    }
  } catch (err) {
    logWebGL('error', `Failed inspecting renderer: ${err?.message || err}`);
  }
  notify();
}

export function recordFrameRendered(gl) {
  state.frameCount += 1;
  if (state.frameCount === 1) {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    state.firstFrameMs = Math.round(now - state.bootTime);
    if (gl?.domElement) {
      state.canvasWidth = gl.domElement.width;
      state.canvasHeight = gl.domElement.height;
      state.clientWidth = gl.domElement.clientWidth;
      state.clientHeight = gl.domElement.clientHeight;
      state.dpr = gl.getPixelRatio();
    }
    logWebGL('info', `First frame rendered in ${state.firstFrameMs}ms`, {
      renderPath: state.renderPath,
      canvas: `${state.canvasWidth}x${state.canvasHeight}`,
    });
    notify();
  } else if (isWebGLDebugEnabled() && state.frameCount % 60 === 0) {
    notify();
  }
}

export function recordContextLost() {
  state.contextLostCount += 1;
  logWebGL('error', `webglcontextlost (#${state.contextLostCount})`);
}

export function recordContextRestored() {
  state.contextRestoredCount += 1;
  logWebGL('warn', `webglcontextrestored (#${state.contextRestoredCount})`);
}

export function getWebGLDiagnosticsSnapshot() {
  return { ...state, errors: [...state.errors], textureErrors: [...state.textureErrors] };
}

export function subscribeWebGLDiagnostics(listener) {
  state.listeners.add(listener);
  listener(getWebGLDiagnosticsSnapshot());
  return () => state.listeners.delete(listener);
}
