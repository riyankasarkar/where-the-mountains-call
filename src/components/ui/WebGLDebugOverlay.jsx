import React, { useEffect, useState } from 'react';
import {
  getWebGLDiagnosticsSnapshot,
  isWebGLDebugEnabled,
  subscribeWebGLDiagnostics,
} from '../../utils/webglDiagnostics';

/**
 * On-screen WebGL diagnostics overlay rendered ONLY when `?debug=webgl` is set.
 * Lets real Android Chrome / iOS Safari testers inspect GPU limits, active render
 * path, frame count, and shader/context errors without USB remote debugging.
 */
export function WebGLDebugOverlay() {
  const [enabled] = useState(() => isWebGLDebugEnabled());
  const [snap, setSnap] = useState(() => getWebGLDiagnosticsSnapshot());

  useEffect(() => {
    if (!enabled) return undefined;
    return subscribeWebGLDiagnostics(setSnap);
  }, [enabled]);

  if (!enabled) return null;

  return (
    <aside
      aria-label="WebGL diagnostics"
      className="pointer-events-auto fixed left-2 top-2 z-[90] max-h-[60vh] w-[min(92vw,340px)] overflow-auto rounded-lg border border-cyan-300/35 bg-black/82 p-2.5 font-mono text-[10px] leading-snug text-cyan-100 backdrop-blur-sm select-text"
    >
      <div className="mb-1 flex items-center justify-between border-b border-white/15 pb-1 text-cyan-300">
        <strong>WebGL Debug</strong>
        <span>{snap.frameCount} frames</span>
      </div>
      <div>API: {snap.isWebGL2 === null ? 'pending' : snap.isWebGL2 ? 'WebGL2' : 'WebGL1'}</div>
      <div>Path: {snap.renderPath}</div>
      <div>
        Tier: {snap.profileTier} | post={String(snap.enablePost)} | mobile={String(snap.isMobile)} | tablet={String(snap.isTablet)}
      </div>
      <div>
        Buffer: {snap.canvasWidth}x{snap.canvasHeight} | CSS: {snap.clientWidth}x{snap.clientHeight} | DPR: {snap.dpr?.toFixed?.(2)}
      </div>
      <div>
        Limits: tex={snap.maxTextureSize} rb={snap.maxRenderbufferSize} vu={snap.maxVertexUniforms} fu={snap.maxFragmentUniforms}
      </div>
      <div className="truncate" title={snap.renderer}>
        GPU: {snap.renderer}
      </div>
      <div>
        First frame: {snap.firstFrameMs === null ? 'waiting' : `${snap.firstFrameMs}ms`} | lost={snap.contextLostCount} restored={snap.contextRestoredCount}
      </div>
      {snap.webglProbe && (
        <div>
          Probe: wgl2={String(snap.webglProbe.webgl2)} wgl1={String(snap.webglProbe.webgl1)} halfFloat={String(snap.webglProbe.colorBufferHalfFloat)} float={String(snap.webglProbe.colorBufferFloat)}
        </div>
      )}
      {snap.errors.length > 0 && (
        <div className="mt-1 border-t border-red-400/30 pt-1 text-red-300">
          {snap.errors.map((e, i) => (
            <div key={i}>ERR: {e}</div>
          ))}
        </div>
      )}
    </aside>
  );
}
