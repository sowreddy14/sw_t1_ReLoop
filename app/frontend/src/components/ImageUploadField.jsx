import { useEffect, useRef, useState } from 'react';
import { TrashIcon, UploadIcon } from './Icons.jsx';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateImageFile(file) {
  if (!file) return '';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Unsupported file type. Please choose a JPG, PNG, WebP, or GIF image.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Image must be 5 MB or smaller.';
  }
  return '';
}

export default function ImageUploadField({
  imageUrl,
  onImageUrlChange,
  imageFile,
  onImageFileChange,
  urlError,
}) {
  const [sourceMode, setSourceMode] = useState(imageUrl ? 'url' : 'upload');
  const [dragActive, setDragActive] = useState(false);
  const [fileError, setFileError] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [urlPreviewFailed, setUrlPreviewFailed] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl('');
      return undefined;
    }

    if (typeof URL.createObjectURL !== 'function') {
      return undefined;
    }

    const objectUrl = URL.createObjectURL(imageFile);
    setPreviewUrl(objectUrl);
    return () => {
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [imageFile]);

  useEffect(() => {
    setUrlPreviewFailed(false);
  }, [imageUrl]);

  const handleFileSelection = (file) => {
    if (!file) return;
    const error = validateImageFile(file);
    if (error) {
      setFileError(error);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setFileError('');
    onImageFileChange(file);
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    handleFileSelection(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    handleFileSelection(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragActive) setDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const clearSelectedFile = () => {
    setFileError('');
    onImageFileChange(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const trimmedUrl = (imageUrl || '').trim();
  const hasValidPreviewUrl =
    /^https?:\/\//i.test(trimmedUrl) && !urlError && !urlPreviewFailed;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="block text-sm font-semibold text-ink">
          Item photo <span className="font-normal text-slate-500">(optional)</span>
        </span>
        <div
          role="tablist"
          aria-label="Image source mode"
          className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sourceMode === 'upload'}
            onClick={() => setSourceMode('upload')}
            className={`rounded-md px-3 py-1 font-semibold transition-all ${
              sourceMode === 'upload'
                ? 'bg-white text-forest-950 shadow-sm'
                : 'text-slate-600 hover:text-ink'
            }`}
          >
            Upload photo
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sourceMode === 'url'}
            onClick={() => setSourceMode('url')}
            className={`rounded-md px-3 py-1 font-semibold transition-all ${
              sourceMode === 'url'
                ? 'bg-white text-forest-950 shadow-sm'
                : 'text-slate-600 hover:text-ink'
            }`}
          >
            Image URL
          </button>
        </div>
      </div>

      {sourceMode === 'upload' ? (
        <div className="mt-2">
          <input
            ref={fileInputRef}
            id="item-image-file"
            type="file"
            accept={ALLOWED_IMAGE_TYPES.join(',')}
            onChange={handleInputChange}
            className="sr-only"
            aria-label="Upload item image"
            aria-describedby={fileError ? 'item-image-file-error' : 'item-image-file-hint'}
          />

          {!imageFile ? (
            <div
              onDragEnter={handleDragOver}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
                dragActive
                  ? 'border-forest-600 bg-forest-50'
                  : 'border-slate-300 bg-canvas/70 hover:border-forest-400 hover:bg-forest-50/40'
              }`}
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-forest-800 shadow-sm ring-1 ring-inset ring-slate-200">
                <UploadIcon className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-ink">
                Drag and drop an item photo here
              </p>
              <p id="item-image-file-hint" className="mt-1 text-xs text-slate-500">
                JPG, PNG, WebP, or GIF &middot; Maximum 5 MB
              </p>
              <button
                type="button"
                onClick={openFilePicker}
                className="mt-4 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-forest-900 shadow-sm transition-colors hover:border-forest-400 hover:bg-forest-50"
              >
                Choose image file
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-canvas/60">
              <div className="grid gap-4 p-4 sm:grid-cols-12 sm:items-center">
                <div className="sm:col-span-4">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={`Preview of ${imageFile.name}`}
                      className="h-32 w-full rounded-xl object-cover ring-1 ring-slate-200"
                    />
                  ) : (
                    <div className="flex h-32 w-full items-center justify-center rounded-xl bg-forest-50 text-xs font-semibold text-forest-800">
                      Image selected
                    </div>
                  )}
                </div>

                <div className="flex flex-col justify-between gap-3 sm:col-span-8">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{imageFile.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {imageFile.type || 'image'} &middot; {formatFileSize(imageFile.size)}
                    </p>
                  </div>

                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                    Preview ready. Server-side file storage (Multer{' '}
                    <code className="rounded bg-amber-100 px-1 py-0.5">upload.js</code>) is not yet
                    enabled on the backend, so use the <strong>Image URL</strong> tab if you need a
                    persisted photo immediately.
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={openFilePicker}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Replace photo
                    </button>
                    <button
                      type="button"
                      onClick={clearSelectedFile}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {fileError && (
            <p
              id="item-image-file-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-rose-700"
            >
              {fileError}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-2 space-y-3">
          <div>
            <label htmlFor="item-image-url" className="sr-only">
              Image URL
            </label>
            <input
              id="item-image-url"
              type="url"
              placeholder="https://example.com/item-photo.jpg"
              value={imageUrl}
              onChange={(e) => onImageUrlChange(e.target.value)}
              aria-invalid={Boolean(urlError)}
              aria-describedby={urlError ? 'item-image-url-error' : 'item-image-url-hint'}
              className={`block w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-ink ${
                urlError ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300 hover:border-slate-400'
              }`}
            />
            {urlError ? (
              <p
                id="item-image-url-error"
                role="alert"
                className="mt-1 text-xs font-medium text-rose-700"
              >
                {urlError}
              </p>
            ) : (
              <p id="item-image-url-hint" className="mt-1 text-xs text-slate-500">
                Paste a direct http:// or https:// image link (max 500 characters).
              </p>
            )}
          </div>

          {trimmedUrl && hasValidPreviewUrl && (
            <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-canvas/60 p-3">
              <img
                src={trimmedUrl}
                alt="Listing photo preview"
                onError={() => setUrlPreviewFailed(true)}
                className="h-20 w-24 shrink-0 rounded-lg object-cover ring-1 ring-slate-200"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-forest-900">Live URL preview</p>
                <p className="mt-0.5 truncate text-[11px] text-slate-500">{trimmedUrl}</p>
              </div>
              <button
                type="button"
                onClick={() => onImageUrlChange('')}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear
              </button>
            </div>
          )}

          {trimmedUrl && urlPreviewFailed && !urlError && (
            <p role="status" className="text-xs font-medium text-amber-700">
              Could not load a preview for this URL — double-check that the link points directly to
              an image.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
