import React from 'react';

export function WebGLFallback({ message }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#17282b] via-[#13241f] to-[#0b1311] px-6 text-center text-[#eef2ee]">
      <p className="text-[10px] uppercase tracking-[0.38em] text-[#f2cfa0]/75">
        Eastern Himalaya · Tawang
      </p>
      <h1 className="font-display mt-4 text-3xl font-light tracking-[0.22em] sm:text-5xl">
        WHERE THE MOUNTAINS CALL
      </h1>
      <div className="my-6 h-px w-16 bg-white/25" />
      <p className="max-w-md text-sm font-light leading-relaxed text-[#cfd9d5]/80">
        {message ||
          'This interactive 3D journey requires WebGL graphics support. Please enable hardware acceleration or open it in a modern browser.'}
      </p>
    </div>
  );
}
