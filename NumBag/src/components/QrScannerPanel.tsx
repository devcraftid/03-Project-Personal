import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRightLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Flashlight,
  Keyboard,
  Loader2,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { playScanSuccessTone, unlockAudio } from '../utils/sound';

export interface ScanFeedback {
  type: 'success' | 'warning' | 'error';
  text: string;
  mismatchItemId?: string;
  detectedHubCode?: string | null;
}

interface QrScannerPanelProps {
  mode?: 'outbound' | 'incoming';
  activeHubCode?: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  allowDuplicate: boolean;
  onToggleAllowDuplicate: () => void;
  strictHubMatch?: boolean;
  onToggleStrictHubMatch?: () => void;
  onScanSubmit: (
    bagNumber: string,
    source: 'camera' | 'manual',
    note?: string
  ) => ScanFeedback & { ok: boolean };
  onBatchSubmit: (
    bagNumbers: string[],
    note?: string
  ) => { added: number; mismatchCount: number; skippedDuplicates: number; rejectedMismatch: number };
  onMoveItemToHub?: (itemId: string, targetHubCode: string) => void;
}

interface CameraDevice {
  id: string;
  label: string;
}

interface DetectedBarcode {
  rawValue?: string;
  boundingBox?: { width: number; height: number };
}

interface NativeBarcodeDetector {
  detect: (source: ImageBitmapSource) => Promise<DetectedBarcode[]>;
}

interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): NativeBarcodeDetector;
  getSupportedFormats?: () => Promise<string[]>;
}

const DESIRED_NATIVE_FORMATS = [
  'qr_code',
  'code_128',
  'code_39',
  'code_93',
  'data_matrix',
  'aztec',
  'pdf417',
  'ean_13',
  'ean_8',
  'itf',
  'codabar',
  'upc_a',
  'upc_e',
];

function normalizeScannedCode(raw: string): string {
  return raw
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/g, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

async function createNativeDetector(): Promise<NativeBarcodeDetector | null> {
  const win = window as unknown as { BarcodeDetector?: BarcodeDetectorCtor };
  const Ctor = win.BarcodeDetector;
  if (!Ctor) return null;

  try {
    let formats = DESIRED_NATIVE_FORMATS;
    if (typeof Ctor.getSupportedFormats === 'function') {
      const supported = await Ctor.getSupportedFormats();
      const filtered = DESIRED_NATIVE_FORMATS.filter((f) => supported.includes(f));
      if (filtered.length === 0) return null;
      formats = filtered;
    }
    return new Ctor({ formats });
  } catch {
    try {
      return new Ctor({ formats: ['qr_code'] });
    } catch {
      return null;
    }
  }
}

export const QrScannerPanel: React.FC<QrScannerPanelProps> = ({
  mode = 'outbound',
  activeHubCode = '',
  soundEnabled,
  onToggleSound,
  allowDuplicate,
  onToggleAllowDuplicate,
  strictHubMatch = false,
  onToggleStrictHubMatch,
  onScanSubmit,
  onBatchSubmit,
  onMoveItemToHub,
}) => {
  const isIncoming = mode === 'incoming';
  const [inputMode, setInputMode] = useState<'camera' | 'manual'>('camera');
  const [showOptions, setShowOptions] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [cameraIndex, setCameraIndex] = useState(0);
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);

  const [manualBag, setManualBag] = useState('');
  const [manualNote, setManualNote] = useState('');
  const [showNoteField, setShowNoteField] = useState(false);
  const [batchMode, setBatchMode] = useState(false);
  const [batchText, setBatchText] = useState('');
  const [feedback, setFeedback] = useState<ScanFeedback | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const rafRef = useRef<number | null>(null);
  const sessionTokenRef = useRef(0);
  const lastScannedRef = useRef<{ code: string; time: number }>({ code: '', time: 0 });
  const manualInputRef = useRef<HTMLInputElement | null>(null);

  const onScanSubmitRef = useRef(onScanSubmit);
  onScanSubmitRef.current = onScanSubmit;

  const ensureWorker = (): Worker | null => {
    if (workerRef.current) return workerRef.current;
    try {
      const worker = new Worker(new URL('../workers/qrDecodeWorker.ts', import.meta.url), {
        type: 'module',
      });
      workerRef.current = worker;
      return worker;
    } catch {
      return null;
    }
  };

  const handleDecodedCode = (rawText: string) => {
    const clean = normalizeScannedCode(rawText);
    if (!clean) return;
    const now = Date.now();
    if (
      lastScannedRef.current.code === clean &&
      now - lastScannedRef.current.time < 1300
    ) {
      return;
    }
    lastScannedRef.current = { code: clean, time: now };
    const res = onScanSubmitRef.current(clean, 'camera');
    setFeedback(res);
  };

  const stopCamera = () => {
    sessionTokenRef.current += 1;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const stream = streamRef.current;
    streamRef.current = null;
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setIsStarting(false);
    setIsScanning(false);
    setTorchOn(false);
    setTorchSupported(false);
  };

  const syncCameraDevices = async (activeDeviceId?: string) => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices
        .filter((d) => d.kind === 'videoinput' && d.deviceId)
        .map((d, idx) => ({
          id: d.deviceId,
          label: d.label || `Kamera ${idx + 1}`,
        }));
      if (videoInputs.length === 0) return;
      setCameras(videoInputs);
      if (activeDeviceId) {
        const activeIdx = videoInputs.findIndex((c) => c.id === activeDeviceId);
        if (activeIdx >= 0) setCameraIndex(activeIdx);
      }
    } catch {
      // Ignore enumerateDevices errors
    }
  };

  const startScanLoop = async (token: number) => {
    const nativeDetector = await createNativeDetector();
    if (token !== sessionTokenRef.current) return;

    const worker = ensureWorker();
    let workerBusy = false;
    let nativeBusy = false;
    let workerJobId = 0;
    let workerCounter = 0;
    let lastNativeAt = 0;
    let lastWorkerAt = 0;

    if (worker) {
      worker.onmessage = (e: MessageEvent<{ id: number; text: string | null }>) => {
        workerBusy = false;
        if (token !== sessionTokenRef.current) return;
        if (e.data?.text) {
          handleDecodedCode(e.data.text);
        }
      };
      worker.onerror = () => {
        workerBusy = false;
      };
    }

    const captureForWorker = (video: HTMLVideoElement) => {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (!vw || !vh) return;

      // Downscale to max 640px edge: preserves crisp 1D barcodes & dense QR while keeping getImageData <1ms
      const maxEdge = 640;
      const scale = Math.min(1, maxEdge / Math.max(vw, vh));
      const cw = Math.max(160, Math.round(vw * scale));
      const ch = Math.max(120, Math.round(vh * scale));

      let canvas = canvasRef.current;
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvasRef.current = canvas;
      }
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx || !worker) return;

      ctx.drawImage(video, 0, 0, cw, ch);
      const imageData = ctx.getImageData(0, 0, cw, ch);

      workerCounter += 1;
      workerBusy = true;
      workerJobId += 1;

      const tryInverted = workerCounter % 3 === 0;
      const tryHarder = workerCounter % 4 === 0;

      worker.postMessage(
        {
          id: workerJobId,
          buffer: imageData.data.buffer,
          width: cw,
          height: ch,
          tryHarder,
          tryInverted,
        },
        [imageData.data.buffer]
      );
    };

    const tick = (now: number) => {
      if (token !== sessionTokenRef.current) return;

      const video = videoRef.current;
      if (video && video.readyState >= 2 && video.videoWidth > 0) {
        // 1. Native hardware BarcodeDetector directly on <video> (~2ms, zero canvas copy)
        if (nativeDetector && !nativeBusy && now - lastNativeAt >= 36) {
          nativeBusy = true;
          lastNativeAt = now;
          nativeDetector
            .detect(video)
            .then((barcodes) => {
              if (token !== sessionTokenRef.current || !barcodes || barcodes.length === 0) return;
              let best = barcodes[0];
              if (barcodes.length > 1) {
                let bestArea = 0;
                for (const b of barcodes) {
                  const area = (b.boundingBox?.width ?? 0) * (b.boundingBox?.height ?? 0);
                  if (area > bestArea && b.rawValue) {
                    bestArea = area;
                    best = b;
                  }
                }
              }
              if (best?.rawValue) {
                handleDecodedCode(best.rawValue);
              }
            })
            .catch(() => {
              // Ignore transient frame detection errors
            })
            .finally(() => {
              nativeBusy = false;
            });
        }

        // 2. Off-thread Web Worker (all 17 formats + inverted codes + iOS/Firefox primary)
        const workerInterval = nativeDetector ? 420 : 35;
        if (worker && !workerBusy && now - lastWorkerAt >= workerInterval) {
          lastWorkerAt = now;
          captureForWorker(video);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const openMediaStream = async (preferredDeviceId?: string): Promise<MediaStream> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Browser tidak mendukung akses kamera.');
    }

    const baseVideo: MediaTrackConstraints = preferredDeviceId
      ? { deviceId: { exact: preferredDeviceId } }
      : { facingMode: { ideal: 'environment' } };

    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          ...baseVideo,
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, min: 15 },
        },
      });
    } catch (firstErr) {
      const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
      if (/NotAllowedError|Permission/i.test(msg)) throw firstErr;
      try {
        return await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: preferredDeviceId ? { deviceId: { exact: preferredDeviceId } } : { facingMode: 'environment' },
        });
      } catch (secondErr) {
        const secondMsg = secondErr instanceof Error ? secondErr.message : String(secondErr);
        if (/NotAllowedError|Permission/i.test(secondMsg)) throw secondErr;
        return await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
      }
    }
  };

  const startCamera = async (preferredDeviceId?: string) => {
    unlockAudio();
    setCameraError(null);
    stopCamera();

    const token = ++sessionTokenRef.current;
    setIsStarting(true);

    try {
      const stream = await openMediaStream(preferredDeviceId);
      if (token !== sessionTokenRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      const videoEl = videoRef.current;
      if (!videoEl) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      videoEl.srcObject = stream;
      await videoEl.play();

      if (token !== sessionTokenRef.current) {
        stopCamera();
        return;
      }

      setIsStarting(false);
      setIsScanning(true);

      const track = stream.getVideoTracks()[0];
      if (track) {
        try {
          const caps = (track.getCapabilities?.() ?? {}) as MediaTrackCapabilities & {
            focusMode?: string[];
            torch?: boolean;
          };
          setTorchSupported(Boolean(caps.torch));
          if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
            await track.applyConstraints({
              advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet],
            });
          }
        } catch {
          // Ignore unsupported track capabilities
        }

        try {
          const settings = track.getSettings?.();
          void syncCameraDevices(settings?.deviceId);
        } catch {
          void syncCameraDevices();
        }
      }

      void startScanLoop(token);
    } catch (err) {
      if (token !== sessionTokenRef.current) return;
      const msg = err instanceof Error ? err.message : String(err);
      if (/NotAllowedError|Permission/i.test(msg)) {
        setCameraError(
          'Izin kamera ditolak. Pastikan dibuka lewat HTTPS / localhost, atau gunakan Ketik Manual.'
        );
      } else {
        setCameraError(`Kamera gagal dibuka: ${msg}`);
      }
      setIsStarting(false);
      setIsScanning(false);
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (inputMode === 'manual') {
      stopCamera();
      setTimeout(() => manualInputRef.current?.focus(), 60);
    }
  }, [inputMode]);

  const handleSwitchCamera = () => {
    if (cameras.length < 2 || isStarting) return;
    const nextIdx = (cameraIndex + 1) % cameras.length;
    setCameraIndex(nextIdx);
    void startCamera(cameras[nextIdx].id);
  };

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchSupported) return;
    try {
      const next = !torchOn;
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    unlockAudio();
    if (batchMode) {
      const lines = batchText
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (lines.length === 0) {
        setFeedback({ type: 'error', text: 'Masukkan minimal 1 nomor bagging.' });
        return;
      }
      const { added, mismatchCount, skippedDuplicates, rejectedMismatch } = onBatchSubmit(
        lines,
        manualNote.trim()
      );
      setBatchText('');
      const parts: string[] = [
        isIncoming
          ? `${added} item masuk ke Incoming`
          : `${added} bagging masuk ke ${activeHubCode}`,
      ];
      if (mismatchCount > 0) parts.push(`${mismatchCount} salah hub`);
      if (rejectedMismatch > 0) parts.push(`${rejectedMismatch} ditolak`);
      if (skippedDuplicates > 0) parts.push(`${skippedDuplicates} duplikat`);
      setFeedback({
        type: mismatchCount > 0 || rejectedMismatch > 0 ? 'warning' : added > 0 ? 'success' : 'warning',
        text: parts.join(' · '),
      });
      return;
    }

    const code = manualBag.trim();
    if (!code) {
      setFeedback({
        type: 'error',
        text: isIncoming ? 'Isi nomor barcode terlebih dahulu.' : 'Isi nomor bagging terlebih dahulu.',
      });
      return;
    }
    const res = onScanSubmit(code, 'manual', manualNote.trim());
    setFeedback(res);
    if (res.ok) {
      setManualBag('');
      manualInputRef.current?.focus();
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
      {/* Clean Top Bar */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="inline-flex p-1 rounded-xl bg-slate-100">
          <button
            type="button"
            onClick={() => setInputMode('camera')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              inputMode === 'camera'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            Kamera QR
          </button>
          <button
            type="button"
            onClick={() => setInputMode('manual')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              inputMode === 'manual'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            Ketik Manual
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const nextEnabled = !soundEnabled;
              onToggleSound();
              if (nextEnabled) {
                unlockAudio();
                playScanSuccessTone(true);
              }
            }}
            className={`p-2 rounded-xl transition ${
              soundEnabled ? 'text-sky-600 bg-sky-50' : 'text-slate-400 hover:bg-slate-50'
            }`}
            title={soundEnabled ? 'Suara aktif (klik untuk matikan)' : 'Suara nonaktif (klik untuk aktifkan & tes)'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setShowOptions((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium transition ${
              showOptions ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Opsi</span>
          </button>
        </div>
      </div>

      {/* Collapsible Clean Options Drawer */}
      {showOptions && (
        <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-100 flex flex-wrap gap-2 text-xs">
          {!isIncoming && onToggleStrictHubMatch && (
            <button
              type="button"
              onClick={onToggleStrictHubMatch}
              className={`px-3 py-1.5 rounded-lg border font-medium transition ${
                strictHubMatch
                  ? 'bg-white border-sky-300 text-sky-700'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              {strictHubMatch ? 'Salah Hub: Tolak Otomatis' : 'Salah Hub: Tetap Catat & Tandai'}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleAllowDuplicate}
            className={`px-3 py-1.5 rounded-lg border font-medium transition ${
              !allowDuplicate
                ? 'bg-white border-emerald-300 text-emerald-700'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            {allowDuplicate ? 'Duplikat: Diizinkan' : 'Duplikat: Dicegah'}
          </button>
        </div>
      )}

      {/* Main Scanner or Manual Input Body */}
      <div className="p-4 space-y-3">
        {inputMode === 'camera' ? (
          <div className="space-y-3">
            <div className="relative rounded-xl bg-slate-50 border border-slate-200/80 overflow-hidden min-h-[220px] flex flex-col items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className={
                  isScanning
                    ? 'w-full h-auto max-h-[380px] object-contain bg-slate-950 block'
                    : 'hidden'
                }
              />

              {isScanning && (
                <>
                  {/* Lightweight corner reticle overlay (full-frame scanning active) */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="w-52 h-52 sm:w-60 sm:h-60 relative">
                      <span className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-sky-400 rounded-tl-xl" />
                      <span className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-sky-400 rounded-tr-xl" />
                      <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-sky-400 rounded-bl-xl" />
                      <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-sky-400 rounded-br-xl" />
                    </div>
                  </div>
                  <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-slate-900/65 text-white text-[11px] font-medium backdrop-blur-sm whitespace-nowrap">
                    Support semua QR &amp; Barcode · Auto-Fokus
                  </div>
                </>
              )}

              {!isScanning && (
                <div className="p-6 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-100">
                    <Camera className="w-6 h-6" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-slate-800">
                      {isIncoming
                        ? 'Scan Barcode / QR Incoming'
                        : `Scan QR / Barcode untuk Hub ${activeHubCode}`}
                    </p>
                    <p className="text-xs text-slate-400">
                      Mendukung QR Code, Code 128, Data Matrix, EAN, PDF417 &amp; lainnya
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isStarting}
                    onClick={() => startCamera()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 disabled:cursor-wait text-white text-sm font-semibold shadow-sm transition active:scale-[0.98]"
                  >
                    {isStarting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Membuka Kamera...
                      </>
                    ) : (
                      <>
                        <Camera className="w-4 h-4" />
                        Buka Kamera
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {isScanning && (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {cameras.length > 1 && (
                    <button
                      type="button"
                      onClick={handleSwitchCamera}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Putar Kamera
                    </button>
                  )}
                  {torchSupported && (
                    <button
                      type="button"
                      onClick={handleToggleTorch}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                        torchOn
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-100 text-slate-700 border-transparent'
                      }`}
                    >
                      <Flashlight className="w-3.5 h-3.5" />
                      Lampu
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition"
                >
                  <CameraOff className="w-3.5 h-3.5" />
                  Tutup Kamera
                </button>
              </div>
            )}

            {cameraError && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between gap-2">
                <span>{cameraError}</span>
                <button
                  type="button"
                  onClick={() => setInputMode('manual')}
                  className="shrink-0 font-semibold text-sky-700 underline"
                >
                  Ketik Manual
                </button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleManualSubmit} className="space-y-3">
            {batchMode ? (
              <textarea
                rows={4}
                value={batchText}
                onChange={(e) => setBatchText(e.target.value)}
                placeholder={
                  isIncoming
                    ? 'Tempel banyak nomor barcode / QR (pisahkan baris baru atau koma)...\nContoh: IN-2026-001'
                    : `Tempel banyak nomor bagging (pisahkan baris baru atau koma)...\nContoh: BAG-${activeHubCode}-001`
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 focus:bg-white"
              />
            ) : (
              <div className="flex gap-2">
                <input
                  ref={manualInputRef}
                  type="text"
                  value={manualBag}
                  onChange={(e) => setManualBag(e.target.value)}
                  placeholder={
                    isIncoming
                      ? 'Ketik / scan nomor barcode incoming...'
                      : `Ketik / scan nomor bagging (${activeHubCode})...`
                  }
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-400 focus:bg-white"
                />
                <button
                  type="submit"
                  className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold shadow-sm transition active:scale-[0.98]"
                >
                  <Plus className="w-4 h-4" />
                  Masuk
                </button>
              </div>
            )}

            {showNoteField && (
              <input
                type="text"
                value={manualNote}
                onChange={(e) => setManualNote(e.target.value)}
                placeholder="Catatan opsional..."
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:bg-white"
              />
            )}

            <div className="flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setBatchMode((v) => !v)}
                  className="hover:text-sky-600 font-medium transition"
                >
                  {batchMode ? '← Input satuan' : 'Paste banyak sekaligus'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowNoteField((v) => !v)}
                  className="hover:text-sky-600 font-medium transition"
                >
                  {showNoteField ? 'Tutup catatan' : '+ Catatan'}
                </button>
              </div>
              {batchMode && (
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Simpan Semua
                </button>
              )}
            </div>
          </form>
        )}

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex flex-wrap items-center justify-between gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50/90 border-emerald-200 text-emerald-800'
                : feedback.type === 'warning'
                  ? 'bg-amber-50/90 border-amber-200 text-amber-900'
                  : 'bg-rose-50/90 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : feedback.type === 'warning' ? (
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span className="break-all">{feedback.text}</span>
            </div>

            {feedback.mismatchItemId && feedback.detectedHubCode && onMoveItemToHub && (
              <button
                type="button"
                onClick={() => {
                  onMoveItemToHub(feedback.mismatchItemId!, feedback.detectedHubCode!);
                  setFeedback({
                    type: 'success',
                    text: `Dipindahkan ke Hub ${feedback.detectedHubCode}.`,
                  });
                }}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-sky-700 border border-sky-200 text-xs font-semibold shadow-sm"
              >
                <ArrowRightLeft className="w-3 h-3" />
                Pindah ke {feedback.detectedHubCode}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
