import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Eraser, Eye, EyeOff } from 'lucide-react';

interface WritingCanvasProps {
  character: string;
}

export function WritingCanvas({ character }: WritingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showGuide, setShowGuide] = useState(true);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  useEffect(() => {
    clearCanvas();
  }, [character]);

  const getPoint = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const { x, y } = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#1f1d1a';
    setIsDrawing(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    setIsDrawing(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div className="mb-2 flex w-full items-center justify-between text-xs text-[#6f655a]">
        <span className="font-semibold uppercase tracking-wide">Tập viết (田字格)</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#e6dfd5] bg-white px-2 py-1 text-[#4a423a] transition hover:bg-[#f4efe7]"
            title={showGuide ? 'Ẩn chữ mẫu' : 'Hiện chữ mẫu'}
          >
            {showGuide ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showGuide ? 'Ẩn mẫu' : 'Hiện mẫu'}
          </button>
          <button
            type="button"
            onClick={clearCanvas}
            className="inline-flex items-center gap-1 rounded-lg border border-[#e6dfd5] bg-white px-2 py-1 text-[#4a423a] transition hover:bg-[#f4efe7]"
          >
            <Eraser className="h-3.5 w-3.5" />
            Xóa
          </button>
        </div>
      </div>

      <div className="tianzige relative h-44 w-44 overflow-hidden rounded-xl shadow-inner select-none">
        {showGuide && (
          <div className="font-hanzi pointer-events-none absolute inset-0 flex items-center justify-center text-[112px] leading-none text-[#1f1d1a]/12">
            {character}
          </div>
        )}
        <canvas
          ref={canvasRef}
          width={352}
          height={352}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative z-10 h-full w-full cursor-crosshair touch-none"
        />
      </div>
      <p className="mt-1.5 text-[11px] text-[#8c8175]">Dùng chuột hoặc ngón tay viết thử</p>
    </div>
  );
}
