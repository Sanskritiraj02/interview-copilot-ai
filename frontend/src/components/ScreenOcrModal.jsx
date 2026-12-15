import React, { useEffect, useRef, useState } from 'react';
import { Camera, Crop, FileImage, Loader2, Monitor, Sparkles, Upload, X } from 'lucide-react';
import { runOcrOnImage } from '../services/aiEngine';

export default function ScreenOcrModal({ isOpen, onClose, onApplyText, onSendToCoding }) {
  const [imageSrc, setImageSrc] = useState('');
  const [sources, setSources] = useState([]);
  const [loadingSources, setLoadingSources] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [parsedResult, setParsedResult] = useState(null);
  const [error, setError] = useState('');

  const [cropRect, setCropRect] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [startPt, setStartPt] = useState({ x: 0, y: 0 });

  const imgRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePaste = (e) => {
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) loadImageFile(file);
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen]);

  if (!isOpen) return null;

  const loadImageFile = (file) => {
    setError('');
    setParsedResult(null);
    setCropRect(null);
    const reader = new FileReader();
    reader.onload = () => setImageSrc(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleCaptureBrowserOrDesktop = async () => {
    setError('');
    if (window.electronAPI?.getScreenSources) {
      try {
        setLoadingSources(true);
        const list = await window.electronAPI.getScreenSources();
        setSources(list || []);
      } catch (err) {
        setError(`Desktop screen capture error: ${err.message}`);
      } finally {
        setLoadingSources(false);
      }
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const video = document.createElement('video');
      video.srcObject = stream;
      await video.play();
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);
      stream.getTracks().forEach((t) => t.stop());
      setImageSrc(canvas.toDataURL('image/png'));
      setCropRect(null);
      setParsedResult(null);
    } catch (err) {
      setError(`Screen capture cancelled or unavailable: ${err.message}`);
    }
  };

  const handleSelectElectronSource = async (sourceId) => {
    try {
      setLoadingSources(true);
      const dataUrl = await window.electronAPI.captureSource(sourceId);
      if (dataUrl) {
        setImageSrc(dataUrl);
        setSources([]);
        setCropRect(null);
        setParsedResult(null);
      }
    } catch (err) {
      setError(`Capture failed: ${err.message}`);
    } finally {
      setLoadingSources(false);
    }
  };

  const handleMouseDown = (e) => {
    if (!containerRef.current || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));
    setStartPt({ x, y });
    setCropRect({ x, y, w: 0, h: 0 });
    setDragging(true);
  };

  const handleMouseMove = (e) => {
    if (!dragging || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const curX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const curY = Math.max(0, Math.min(e.clientY - rect.top, rect.height));
    setCropRect({
      x: Math.min(startPt.x, curX),
      y: Math.min(startPt.y, curY),
      w: Math.abs(curX - startPt.x),
      h: Math.abs(curY - startPt.y),
    });
  };

  const handleMouseUp = () => setDragging(false);

  const handleRunOcr = async () => {
    if (!imageSrc) return;
    setIsScanning(true);
    setOcrProgress(0);
    setError('');
    try {
      let targetInput = imageSrc;
      if (cropRect && cropRect.w > 16 && cropRect.h > 16 && imgRef.current) {
        const imgEl = imgRef.current;
        const scaleX = imgEl.naturalWidth / imgEl.clientWidth;
        const scaleY = imgEl.naturalHeight / imgEl.clientHeight;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(cropRect.w * scaleX);
        canvas.height = Math.round(cropRect.h * scaleY);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(
          imgEl,
          cropRect.x * scaleX,
          cropRect.y * scaleY,
          cropRect.w * scaleX,
          cropRect.h * scaleY,
          0,
          0,
          canvas.width,
          canvas.height
        );
        targetInput = canvas.toDataURL('image/png');
      }

      const result = await runOcrOnImage(targetInput, setOcrProgress);
      setParsedResult(result);
    } catch (err) {
      setError(`OCR processing failed: ${err.message}`);
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="glass-card flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-cyan-500/15 p-2 text-cyan-400">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Screen Content Recognition (Tesseract OCR)</h3>
              <p className="text-xs text-slate-400">
                Capture a screen/window, upload an image, or press Ctrl+V to paste a screenshot. Drag to crop a region.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleCaptureBrowserOrDesktop}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
            >
              <Monitor className="h-4 w-4" />
              {loadingSources ? 'Loading Screens...' : 'Capture Screen / Window'}
            </button>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800">
              <Upload className="h-4 w-4" />
              Upload Screenshot
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && loadImageFile(e.target.files[0])}
              />
            </label>

            {imageSrc && (
              <>
                <button
                  onClick={() => setCropRect(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
                >
                  <Crop className="h-3.5 w-3.5" />
                  Reset Crop
                </button>
                <button
                  onClick={handleRunOcr}
                  disabled={isScanning}
                  className="ml-auto inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:opacity-50"
                >
                  {isScanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {isScanning ? `Extracting (${ocrProgress}%)` : cropRect?.w > 16 ? 'Extract Selected Region' : 'Extract Full Image'}
                </button>
              </>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
              {error}
            </div>
          )}

          {sources.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Select authorized screen or window:
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {sources.map((src) => (
                  <button
                    key={src.id}
                    onClick={() => handleSelectElectronSource(src.id)}
                    className="group overflow-hidden rounded-xl border border-slate-700 bg-slate-900/70 p-2 text-left transition hover:border-cyan-400"
                  >
                    <img src={src.thumbnail} alt={src.name} className="mb-2 h-24 w-full rounded-lg object-cover" />
                    <p className="truncate text-xs font-medium text-slate-200 group-hover:text-cyan-300">{src.name}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {imageSrc ? (
            <div
              ref={containerRef}
              className="relative inline-block max-h-[340px] w-full overflow-auto rounded-xl border border-slate-700 bg-slate-950 p-2 select-none"
            >
              <div className="relative inline-block cursor-crosshair" onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp}>
                <img ref={imgRef} src={imageSrc} alt="Captured screen" className="max-h-[310px] w-auto rounded-lg" draggable={false} />
                {cropRect && cropRect.w > 4 && cropRect.h > 4 && (
                  <div
                    className="pointer-events-none absolute border-2 border-cyan-400 bg-cyan-400/15"
                    style={{
                      left: cropRect.x,
                      top: cropRect.y,
                      width: cropRect.w,
                      height: cropRect.h,
                    }}
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 py-12 text-center">
              <FileImage className="mb-3 h-10 w-10 text-slate-500" />
              <p className="text-sm font-medium text-slate-300">No screenshot loaded yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Click Capture Screen, upload a problem screenshot, or press Ctrl+V anywhere in this modal.
              </p>
            </div>
          )}

          {parsedResult && (
            <div className="space-y-3 rounded-xl border border-slate-700 bg-slate-900/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    Structured OCR Extraction
                  </span>
                  <h4 className="text-sm font-semibold text-white">{parsedResult.title}</h4>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-xs text-indigo-300">
                    {parsedResult.classification.category}
                  </span>
                  {parsedResult.detected_languages.map((lang) => (
                    <span key={lang} className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs text-emerald-300">
                      {lang}
                    </span>
                  ))}
                </div>
              </div>

              <textarea
                value={parsedResult.raw_text}
                onChange={(e) => setParsedResult({ ...parsedResult, raw_text: e.target.value })}
                rows={5}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
              />

              {parsedResult.constraints.length > 0 && (
                <div className="text-xs text-slate-300">
                  <span className="font-semibold text-slate-200">Detected Constraints: </span>
                  {parsedResult.constraints.join(' | ')}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-1">
                <button
                  onClick={() => {
                    onSendToCoding(parsedResult.raw_text, parsedResult.detected_languages[0]);
                    onClose();
                  }}
                  className="rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
                >
                  Open in Coding Workspace
                </button>
                <button
                  onClick={() => {
                    onApplyText(parsedResult.raw_text);
                    onClose();
                  }}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  Send to Live Practice
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
