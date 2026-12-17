"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";
import { CompressedImage, compressImageFile } from "@/lib/image-compression";

interface ImageUploaderProps {
  images: CompressedImage[];
  onChange: (images: CompressedImage[]) => void;
  disabled?: boolean;
}

const MAX_IMAGES = 3;

export function ImageUploader({
  images,
  onChange,
  disabled = false,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || disabled) return;
    setError(null);

    const remainingSlots = MAX_IMAGES - images.length;
    if (remainingSlots <= 0) {
      setError(`يمكنك رفع ${MAX_IMAGES} صور كحد أقصى لكل فحص.`);
      return;
    }

    const selectedFiles = Array.from(fileList)
      .filter((file) => file.type.startsWith("image/"))
      .slice(0, remainingSlots);

    if (selectedFiles.length === 0) {
      setError("يرجى اختيار ملفات صور صالحة (JPG, PNG, WebP).");
      return;
    }

    setCompressing(true);
    try {
      const processed: CompressedImage[] = [];
      for (const file of selectedFiles) {
        const compressed = await compressImageFile(file, 800, 0.82);
        processed.push(compressed);
      }
      onChange([...images, ...processed]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "تعذر معالجة بعض الصور، يرجى المحاولة بصورة أخرى."
      );
    } finally {
      setCompressing(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const removeImage = (id: string) => {
    onChange(images.filter((img) => img.id !== id));
    setError(null);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-bold text-slate-800 dark:text-slate-100">
          صور المنتج (حتى {MAX_IMAGES} صور)
        </label>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          ضغط تلقائي حتى 800px لسرعة التحليل
        </span>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        onClick={() => {
          if (!disabled && images.length < MAX_IMAGES) {
            inputRef.current?.click();
          }
        }}
        className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
          disabled || images.length >= MAX_IMAGES
            ? "cursor-not-allowed border-slate-200 bg-slate-100/60 opacity-60 dark:border-slate-800 dark:bg-slate-900/40"
            : isDragging
              ? "border-emerald-500 bg-emerald-50/70 dark:border-emerald-400 dark:bg-emerald-950/30"
              : "border-slate-300 bg-slate-50/70 hover:border-emerald-500/70 hover:bg-emerald-50/30 dark:border-slate-700 dark:bg-[#0b192c]/60 dark:hover:border-emerald-500/60 dark:hover:bg-[#112642]/60"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          disabled={disabled || images.length >= MAX_IMAGES}
          onChange={(e) => void handleFiles(e.target.files)}
          className="hidden"
        />

        {compressing ? (
          <div className="flex flex-col items-center gap-2 py-2">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-600 dark:text-emerald-400" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              جاري ضغط وتجهيز الصور...
            </p>
          </div>
        ) : (
          <>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600/10 text-emerald-700 transition group-hover:scale-105 dark:bg-emerald-500/15 dark:text-emerald-400">
              {images.length > 0 ? (
                <ImagePlus className="h-6 w-6" />
              ) : (
                <UploadCloud className="h-6 w-6" />
              )}
            </div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {images.length >= MAX_IMAGES
                ? "تم الوصول للحد الأقصى (3 صور)"
                : "اسحب صور المنتج هنا أو اضغط للاختيار"}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              صورة للمنتج، العلبة، أو الملصق التقني (Label / Specs) تعطي دقة أعلى
            </p>
          </>
        )}
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </p>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {images.map((img) => (
            <div
              key={img.id}
              className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/80 dark:bg-[#0b192c]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.dataUrl}
                alt={img.name}
                className="h-24 w-full object-cover sm:h-28"
              />
              <button
                type="button"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  removeImage(img.id);
                }}
                aria-label="حذف الصورة"
                className="absolute left-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900/75 text-white backdrop-blur-sm transition hover:bg-red-600 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <div className="flex items-center justify-between bg-slate-50/90 px-2 py-1 text-[10px] font-medium text-slate-600 dark:bg-slate-900/90 dark:text-slate-300">
                <span className="truncate">
                  {img.width}×{img.height}
                </span>
                <span className="shrink-0 font-bold text-emerald-700 dark:text-emerald-400">
                  {img.compressedSizeKb} KB
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
