import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, PenLine } from "lucide-react";

function getPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
}

export default function SignaturePad({ onChange }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const [hasSignature, setHasSignature] = useState(false);

  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    const rect = canvas.getBoundingClientRect();
    const previous = canvas.toDataURL();

    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;

    const context = canvas.getContext("2d");
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = 3.2;
    context.strokeStyle = "#123766";

    if (hasSignature && previous) {
      const image = new Image();
      image.onload = () => context.drawImage(image, 0, 0, rect.width, rect.height);
      image.src = previous;
    }
  };

  useEffect(() => {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    return () => window.removeEventListener("resize", resizeCanvas);
  }, [hasSignature]);

  const emitChange = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => onChange?.({ blob, isEmpty: !hasSignature }), "image/png", 0.95);
  };

  useEffect(() => {
    emitChange();
  }, [hasSignature]);

  const startDrawing = (event) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawingRef.current = true;
    lastPointRef.current = getPoint(event, canvas);
    setHasSignature(true);
    canvas.setPointerCapture?.(event.pointerId);
  };

  const draw = (event) => {
    const canvas = canvasRef.current;
    if (!canvas || !drawingRef.current) return;
    const context = canvas.getContext("2d");
    const currentPoint = getPoint(event, canvas);
    const lastPoint = lastPointRef.current || currentPoint;

    context.beginPath();
    context.moveTo(lastPoint.x, lastPoint.y);
    context.lineTo(currentPoint.x, currentPoint.y);
    context.stroke();

    lastPointRef.current = currentPoint;
  };

  const stopDrawing = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    emitChange();
  };

  const clear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
    setTimeout(emitChange, 0);
  };

  return (
    <section className="signature-card">
      <div className="section-heading compact">
        <div>
          <span className="eyebrow">Firma digital</span>
          <h2>Firma de conformidad</h2>
        </div>
        <button className="ghost-button" type="button" onClick={clear} disabled={!hasSignature}>
          <RotateCcw size={17} /> Limpiar
        </button>
      </div>

      <div className="canvas-shell">
        {!hasSignature && (
          <div className="signature-hint">
            <PenLine size={22} />
            <span>Firma aquí con tu dedo</span>
          </div>
        )}
        <canvas
          ref={canvasRef}
          className="signature-canvas"
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={stopDrawing}
          onPointerCancel={stopDrawing}
          onPointerLeave={stopDrawing}
        />
      </div>
      <p className="signature-note">Al firmar confirmas que revisaste la evidencia y aceptas el servicio realizado.</p>
    </section>
  );
}
