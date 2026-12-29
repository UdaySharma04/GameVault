'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crop,
  ImagePlus,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  ZoomIn,
} from 'lucide-react';
import { PRESET_AVATARS, PresetAvatar } from '@/data/avatars';
import { UserAvatar } from '@/components/user-avatar';
import { useAuth, useToast } from '@/components/providers';
import { useRouter } from 'next/navigation';

interface AvatarPickerProps {
  currentAvatarUrl: string | null;
  displayName: string;
  onAvatarChange: (nextUrl: string | null) => void;
}

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const CROP_VIEWPORT_SIZE = 240;
const OUTPUT_SIZE = 512;

export function AvatarPicker({
  currentAvatarUrl,
  displayName,
  onAvatarChange,
}: AvatarPickerProps) {
  const { setUser } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [tab, setTab] = useState<'presets' | 'upload'>('presets');
  const [category, setCategory] = useState<'All' | PresetAvatar['category']>('All');
  const [selectedPreset, setSelectedPreset] = useState<string | null>(
    PRESET_AVATARS.some((a) => a.src === currentAvatarUrl) ? currentAvatarUrl : null
  );
  const [savingPreset, setSavingPreset] = useState(false);
  const [removing, setRemoving] = useState(false);

  // Upload & Cropper state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [rawImageSrc, setRawImageSrc] = useState<string | null>(null);
  const [imageDims, setImageDims] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const [croppedPreviewUrl, setCroppedPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const filteredPresets = useMemo(
    () =>
      category === 'All'
        ? PRESET_AVATARS
        : PRESET_AVATARS.filter((item) => item.category === category),
    [category]
  );

  // Clean up object URLs on unmount or change
  useEffect(() => {
    return () => {
      if (rawImageSrc) URL.revokeObjectURL(rawImageSrc);
    };
  }, [rawImageSrc]);

  const clampOffset = useCallback(
    (nextX: number, nextY: number, currentZoom: number, dims: { w: number; h: number }) => {
      const baseScale = Math.max(CROP_VIEWPORT_SIZE / dims.w, CROP_VIEWPORT_SIZE / dims.h);
      const drawW = dims.w * baseScale * currentZoom;
      const drawH = dims.h * baseScale * currentZoom;
      const maxX = Math.max(0, (drawW - CROP_VIEWPORT_SIZE) / 2);
      const maxY = Math.max(0, (drawH - CROP_VIEWPORT_SIZE) / 2);
      return {
        x: Math.max(-maxX, Math.min(maxX, nextX)),
        y: Math.max(-maxY, Math.min(maxY, nextY)),
      };
    },
    []
  );

  // Draw the cropper canvas and update live preview
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = loadedImageRef.current;
    if (!canvas || !img || !imageDims) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseScale = Math.max(
      CROP_VIEWPORT_SIZE / imageDims.w,
      CROP_VIEWPORT_SIZE / imageDims.h
    );
    const drawW = imageDims.w * baseScale * zoom;
    const drawH = imageDims.h * baseScale * zoom;
    const dx = (CROP_VIEWPORT_SIZE - drawW) / 2 + offset.x;
    const dy = (CROP_VIEWPORT_SIZE - drawH) / 2 + offset.y;

    ctx.clearRect(0, 0, CROP_VIEWPORT_SIZE, CROP_VIEWPORT_SIZE);
    ctx.fillStyle = '#090A0C';
    ctx.fillRect(0, 0, CROP_VIEWPORT_SIZE, CROP_VIEWPORT_SIZE);
    ctx.drawImage(img, dx, dy, drawW, drawH);

    // Update lightweight live preview
    try {
      setCroppedPreviewUrl(canvas.toDataURL('image/webp', 0.85));
    } catch {
      setCroppedPreviewUrl(canvas.toDataURL('image/png'));
    }
  }, [imageDims, zoom, offset]);

  const handleFileSelected = useCallback(
    (file: File) => {
      if (!ACCEPTED_TYPES.has(file.type)) {
        toast('Please choose a JPG, PNG, or WEBP image.', 'error');
        return;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        toast('Image must be 5 MB or smaller.', 'error');
        return;
      }

      if (rawImageSrc) URL.revokeObjectURL(rawImageSrc);
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        loadedImageRef.current = img;
        setRawImageSrc(objectUrl);
        setImageDims({ w: img.naturalWidth, h: img.naturalHeight });
        setZoom(1);
        setOffset({ x: 0, y: 0 });
        setTab('upload');
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        toast('Could not read that image file.', 'error');
      };
      img.src = objectUrl;
    },
    [rawImageSrc, toast]
  );

  const handleApplyPreset = async (presetSrc: string) => {
    setSelectedPreset(presetSrc);
    setSavingPreset(true);
    try {
      const res = await fetch('/api/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: presetSrc }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not update avatar.', 'error');
      } else {
        setUser(data.user);
        onAvatarChange(data.user.avatarUrl);
        toast('Gaming avatar applied!', 'success');
        router.refresh();
      }
    } catch {
      toast('Network error while saving avatar.', 'error');
    } finally {
      setSavingPreset(false);
    }
  };

  const handleUploadCropped = async () => {
    const img = loadedImageRef.current;
    if (!img || !imageDims) return;

    setUploading(true);
    try {
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = OUTPUT_SIZE;
      exportCanvas.height = OUTPUT_SIZE;
      const ctx = exportCanvas.getContext('2d');
      if (!ctx) {
        toast('Canvas export unavailable.', 'error');
        return;
      }

      const ratio = OUTPUT_SIZE / CROP_VIEWPORT_SIZE;
      const baseScale = Math.max(
        CROP_VIEWPORT_SIZE / imageDims.w,
        CROP_VIEWPORT_SIZE / imageDims.h
      );
      const drawW = imageDims.w * baseScale * zoom * ratio;
      const drawH = imageDims.h * baseScale * zoom * ratio;
      const dx = ((CROP_VIEWPORT_SIZE - imageDims.w * baseScale * zoom) / 2 + offset.x) * ratio;
      const dy = ((CROP_VIEWPORT_SIZE - imageDims.h * baseScale * zoom) / 2 + offset.y) * ratio;

      ctx.fillStyle = '#090A0C';
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
      ctx.drawImage(img, dx, dy, drawW, drawH);

      const blob = await new Promise<Blob | null>((resolve) =>
        exportCanvas.toBlob((b) => resolve(b), 'image/webp', 0.9)
      );
      const finalBlob =
        blob ||
        (await new Promise<Blob | null>((resolve) =>
          exportCanvas.toBlob((b) => resolve(b), 'image/png')
        ));

      if (!finalBlob) {
        toast('Failed to encode cropped avatar.', 'error');
        return;
      }

      const ext = finalBlob.type === 'image/png' ? 'png' : 'webp';
      const formData = new FormData();
      formData.append('file', new File([finalBlob], `avatar.${ext}`, { type: finalBlob.type }));

      const res = await fetch('/api/account/avatar', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Avatar upload failed.', 'error');
      } else {
        setUser(data.user);
        onAvatarChange(data.avatarUrl);
        setSelectedPreset(null);
        setRawImageSrc(null);
        setImageDims(null);
        setCroppedPreviewUrl(null);
        toast('Custom profile picture saved!', 'success');
        router.refresh();
      }
    } catch {
      toast('Network error while uploading avatar.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setRemoving(true);
    try {
      const res = await fetch('/api/account/avatar', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not remove avatar.', 'error');
      } else {
        setUser(data.user);
        onAvatarChange(null);
        setSelectedPreset(null);
        toast('Profile picture removed.', 'info');
        router.refresh();
      }
    } catch {
      toast('Network error while removing avatar.', 'error');
    } finally {
      setRemoving(false);
    }
  };

  const activePreview =
    tab === 'upload' && croppedPreviewUrl
      ? croppedPreviewUrl
      : selectedPreset || currentAvatarUrl;

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#0B0C10] p-4 sm:p-5 space-y-5">
      {/* Live Avatar Header & Preview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <UserAvatar
              src={activePreview}
              name={displayName}
              size="lg"
              className="ring-2 ring-[#D4A853]/40 shadow-lg shadow-[#D4A853]/10"
            />
            {activePreview && (
              <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#D4A853] text-[#090A0C] shadow">
                <Sparkles className="h-3 w-3" />
              </span>
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-[#F2F3F5]">Profile Picture</p>
            <p className="text-xs text-[#9CA3AF]">
              {tab === 'upload' && croppedPreviewUrl
                ? 'Live crop preview — click Save Custom PFP to apply'
                : currentAvatarUrl
                  ? currentAvatarUrl.startsWith('/avatars/')
                    ? 'Using a GameVault Gaming Avatar'
                    : 'Using a custom uploaded image'
                  : 'No profile picture set — showing your initial'}
            </p>
          </div>
        </div>

        {currentAvatarUrl && (
          <button
            type="button"
            onClick={handleRemoveAvatar}
            disabled={removing || uploading || savingPreset}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-white/10 bg-[#14161D] px-3 py-1.5 text-xs font-medium text-[#A1A7B3] hover:border-red-500/40 hover:text-red-400 transition-colors disabled:opacity-50"
          >
            {removing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            Remove PFP
          </button>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('presets')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
            tab === 'presets'
              ? 'bg-[#D4A853] text-[#090A0C] shadow-md shadow-[#D4A853]/15'
              : 'border border-white/10 bg-[#12141A] text-[#A1A7B3] hover:text-[#F2F3F5]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Gaming Avatars ({PRESET_AVATARS.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('upload')}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
            tab === 'upload'
              ? 'bg-[#D4A853] text-[#090A0C] shadow-md shadow-[#D4A853]/15'
              : 'border border-white/10 bg-[#12141A] text-[#A1A7B3] hover:text-[#F2F3F5]'
          }`}
        >
          <Upload className="h-3.5 w-3.5" />
          Upload Custom PFP
        </button>
      </div>

      {/* Tab 1: Ready-Made Gaming Avatars */}
      {tab === 'presets' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Sci-Fi', 'Fantasy', 'Stealth', 'Retro'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  category === cat
                    ? 'bg-white/10 text-[#F2F3F5] border border-[#D4A853]/40'
                    : 'text-[#8C93A0] hover:text-[#D0D4DC] border border-transparent'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {filteredPresets.map((avatar) => {
              const isActive = currentAvatarUrl === avatar.src;
              const isSelected = selectedPreset === avatar.src;
              return (
                <button
                  key={avatar.id}
                  type="button"
                  disabled={savingPreset}
                  onClick={() => handleApplyPreset(avatar.src)}
                  className={`group relative flex flex-col items-center rounded-xl border p-2 transition-all duration-200 hover:-translate-y-0.5 ${
                    isActive
                      ? 'border-[#D4A853] bg-[#D4A853]/10 shadow-md shadow-[#D4A853]/10'
                      : isSelected
                        ? 'border-[#D4A853]/50 bg-[#151821]'
                        : 'border-white/[0.07] bg-[#111319] hover:border-white/20'
                  }`}
                >
                  <div className="relative h-14 w-14 sm:h-16 sm:w-16 overflow-hidden rounded-xl bg-[#090A0C]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={avatar.src}
                      alt={avatar.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {isActive && (
                      <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#D4A853] text-[#090A0C]">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <span className="mt-1.5 w-full truncate text-center text-[11px] font-medium text-[#E5E7EB]">
                    {avatar.name}
                  </span>
                  <span className="w-full truncate text-center text-[10px] text-[#7E8594]">
                    {avatar.role}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Upload & Crop Custom PFP */}
      {tab === 'upload' && (
        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileSelected(file);
              e.target.value = '';
            }}
          />

          {!rawImageSrc ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileSelected(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
                isDraggingOver
                  ? 'border-[#D4A853] bg-[#D4A853]/10'
                  : 'border-white/15 bg-[#101218] hover:border-[#D4A853]/50 hover:bg-[#141720]'
              }`}
            >
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#D4A853]/15 text-[#D4A853]">
                <ImagePlus className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-[#F2F3F5]">
                Drop an image here or click to browse
              </p>
              <p className="mt-1 text-xs text-[#8E95A4]">
                Supports JPG, PNG, and WEBP up to 5 MB. Interactive crop & zoom included.
              </p>
            </div>
          ) : (
            <div className="flex flex-col md:flex-row items-center gap-6 rounded-2xl border border-white/10 bg-[#101218] p-4 sm:p-5">
              {/* Interactive Canvas Cropper */}
              <div className="flex flex-col items-center gap-3">
                <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#090A0C] shadow-inner">
                  <canvas
                    ref={canvasRef}
                    width={CROP_VIEWPORT_SIZE}
                    height={CROP_VIEWPORT_SIZE}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setIsPanning(true);
                      panStartRef.current = {
                        x: e.clientX,
                        y: e.clientY,
                        origX: offset.x,
                        origY: offset.y,
                      };
                    }}
                    onPointerMove={(e) => {
                      if (!isPanning || !panStartRef.current || !imageDims) return;
                      const dx = e.clientX - panStartRef.current.x;
                      const dy = e.clientY - panStartRef.current.y;
                      setOffset(
                        clampOffset(
                          panStartRef.current.origX + dx,
                          panStartRef.current.origY + dy,
                          zoom,
                          imageDims
                        )
                      );
                    }}
                    onPointerUp={() => {
                      setIsPanning(false);
                      panStartRef.current = null;
                    }}
                    onPointerCancel={() => {
                      setIsPanning(false);
                      panStartRef.current = null;
                    }}
                    className={`block touch-none ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
                  />
                  {/* Circular Crop Guide Overlay */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-[#D4A853]/80 shadow-[0_0_0_9999px_rgba(9,10,12,0.55)]"
                  />
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#8E95A4]">
                  <Crop className="h-3 w-3 text-[#D4A853]" />
                  Drag image to reposition
                </span>
              </div>

              {/* Controls & Save */}
              <div className="flex-1 w-full space-y-4">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs text-[#A1A7B3]">
                    <span className="inline-flex items-center gap-1.5">
                      <ZoomIn className="h-3.5 w-3.5 text-[#D4A853]" />
                      Zoom
                    </span>
                    <span className="font-mono text-[#F2F3F5]">{zoom.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.02}
                    value={zoom}
                    onChange={(e) => {
                      const nextZoom = Number(e.target.value);
                      setZoom(nextZoom);
                      if (imageDims) {
                        setOffset((prev) => clampOffset(prev.x, prev.y, nextZoom, imageDims));
                      }
                    }}
                    className="w-full accent-[#D4A853]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleUploadCropped}
                    disabled={uploading}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#D4A853] px-4 py-2 text-xs font-semibold text-[#090A0C] hover:bg-[#DFB96B] transition-colors disabled:opacity-50"
                  >
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    {uploading ? 'Uploading...' : 'Save Custom PFP'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1);
                      setOffset({ x: 0, y: 0 });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#151821] px-3 py-2 text-xs font-medium text-[#A1A7B3] hover:text-[#F2F3F5] transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#151821] px-3 py-2 text-xs font-medium text-[#A1A7B3] hover:text-[#F2F3F5] transition-colors"
                  >
                    Choose Another
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
