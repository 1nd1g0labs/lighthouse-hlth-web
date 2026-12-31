'use client';

import { useEffect, useRef } from 'react';
import { shadedColors, toWorld, worldSize } from '@/lib/front-range/terrain';
import { LINE_COLORS, MAX_PX_PER_KM } from './stage';
import type { StageProps } from './stage';

/** The flat map: the same shaded terrain seen from straight above, with nothing that moves by itself. */
export default function StageFlat({ heights, meta, lines, handle, onView }: StageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onViewRef = useRef(onView);
  onViewRef.current = onView;

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !host || !ctx) return;

    const { widthKm, depthKm } = worldSize(meta);
    const relief = document.createElement('canvas');
    relief.width = meta.width;
    relief.height = meta.height;
    const reliefCtx = relief.getContext('2d');
    if (reliefCtx) {
      const image = reliefCtx.createImageData(meta.width, meta.height);
      image.data.set(shadedColors(heights, meta));
      reliefCtx.putImageData(image, 0, 0);
    }

    let width = 1;
    let height = 1;
    let fit = 1; // kilometers per pixel that shows the whole map
    let kmPerPx = 1;
    let centerX = 0;
    let centerZ = 0;
    let started = false;

    const project = (lon: number, lat: number) => {
      const p = toWorld(meta, lon, lat);
      const x = width / 2 + (p.x - centerX) / kmPerPx;
      const y = height / 2 + (p.z - centerZ) / kmPerPx;
      return { x, y, visible: x >= 0 && x <= width && y >= 0 && y <= height };
    };

    const stroke = (points: number[][], color: string, lineWidth: number, dash: number[]) => {
      ctx.beginPath();
      points.forEach(([lon, lat], i) => {
        const p = project(lon, lat);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.setLineDash(dash);
      ctx.stroke();
    };

    let immersive = false;
    const draw = () => {
      const zoomed = kmPerPx < fit * 0.999;
      if (!zoomed) {
        centerX = 0;
        centerZ = 0;
      }
      centerX = Math.min(Math.max(centerX, -widthKm / 2), widthKm / 2);
      centerZ = Math.min(Math.max(centerZ, -depthKm / 2), depthKm / 2);
      // At full view there is nothing to drag, so a finger on the map scrolls the page, unless the map fills the screen.
      canvas.style.touchAction = zoomed || immersive ? 'none' : 'auto';
      canvas.style.cursor = zoomed ? 'grab' : 'default';

      const ratio = window.devicePixelRatio || 1;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const left = width / 2 + (-widthKm / 2 - centerX) / kmPerPx;
      const top = height / 2 + (-depthKm / 2 - centerZ) / kmPerPx;
      const w = widthKm / kmPerPx;
      const h = depthKm / kmPerPx;

      ctx.save();
      ctx.shadowColor = 'rgba(31, 58, 46, 0.28)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = '#1F3A2E';
      ctx.fillRect(left, top, w, h);
      ctx.restore();

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(relief, left, top, w, h);

      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, w, h);
      ctx.clip();
      stroke(lines.mountainFront, LINE_COLORS.mountainFront, 1.75, [7, 5]);
      stroke(lines.i25, LINE_COLORS.i25, 3, []);
      ctx.restore();

      onViewRef.current({ project, pxPerKm: 1 / kmPerPx, width, height, bearing: 0 });
    };

    const resize = () => {
      const box = host.getBoundingClientRect();
      width = Math.max(1, box.width);
      height = Math.max(1, box.height);
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const wasWhole = !started || kmPerPx >= fit * 0.999;
      fit = Math.max(widthKm / (width * 0.9), depthKm / (height * 0.9));
      if (wasWhole) kmPerPx = fit;
      kmPerPx = Math.min(kmPerPx, fit);
      started = true;
      draw();
    };

    handle.current = {
      zoomBy(factor) {
        kmPerPx = Math.min(Math.max(kmPerPx / factor, 1 / MAX_PX_PER_KM), fit);
        draw();
      },
      turnBy() {},
      tiltBy() {},
      show(area) {
        if (!area) {
          kmPerPx = fit;
        } else {
          const middle = toWorld(meta, (area.west + area.east) / 2, (area.south + area.north) / 2);
          centerX = middle.x;
          centerZ = middle.z;
          kmPerPx = Math.min(fit, Math.max(area.heightKm / height, area.widthKm / width));
        }
        draw();
      },
      setImmersive(on) {
        immersive = on;
        draw();
      },
    };

    let drag: { id: number; x: number; y: number } | null = null;
    const onDown = (event: PointerEvent) => {
      if (kmPerPx >= fit * 0.999) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = 'grabbing';
    };
    const onMove = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      centerX -= (event.clientX - drag.x) * kmPerPx;
      centerZ -= (event.clientY - drag.y) * kmPerPx;
      drag = { id: drag.id, x: event.clientX, y: event.clientY };
      draw();
    };
    const onUp = (event: PointerEvent) => {
      if (drag?.id === event.pointerId) drag = null;
      canvas.style.cursor = kmPerPx < fit * 0.999 ? 'grab' : 'default';
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    return () => {
      observer.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      handle.current = null;
    };
  }, [heights, meta, lines, handle]);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}
