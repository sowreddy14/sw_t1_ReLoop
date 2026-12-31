import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client, { getApiErrorMessage } from '../api/client.js';
import { CATEGORIES, CONDITIONS } from '../utils/constants.js';
import { CloseIcon } from './Icons.jsx';
import ImageUploadField from './ImageUploadField.jsx';

const NAME_MAX = 160;
const DESCRIPTION_MAX = 2000;
const PICKUP_MAX = 200;
const COLLEGE_MAX = 160;
const IMAGE_URL_MAX = 500;
const MAX_SELL_PRICE = 1000000;

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function EditListingModal({ item, onClose, onSaved }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [condition, setCondition] = useState('Good');
  const [listingType, setListingType] = useState('DONATE');
  const [price, setPrice] = useState('0');
  const [pickupLocation, setPickupLocation] = useState('');
  const [college, setCollege] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!item) return;
    setName(item.name || '');
    setDescription(item.description || '');
    setCategory(item.category || CATEGORIES[0]);
    setCondition(item.condition || 'Good');
    setListingType(item.listing_type || 'DONATE');
    setPrice(String(item.price ?? 0));
    setPickupLocation(item.pickup_location || '');
    setCollege(item.college || '');
    setImageUrl(item.image_url || '');
    setImageFile(null);
    setServerError('');
    setFieldErrors({});
  }, [item]);

  useEffect(() => {
    if (!item) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, submitting, onClose]);

  if (!item) return null;

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = () => {
    const errors = {};
    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    const trimmedPickup = pickupLocation.trim();
    const trimmedImageUrl = imageUrl.trim();

    if (trimmedName.length < 2) {
      errors.name = 'Item name must be at least 2 characters.';
    } else if (trimmedName.length > NAME_MAX) {
      errors.name = `Item name must be ${NAME_MAX} characters or fewer.`;
    }

    if (trimmedDesc.length < 5) {
      errors.description = 'Description must be at least 5 characters.';
    } else if (trimmedDesc.length > DESCRIPTION_MAX) {
      errors.description = `Description must be ${DESCRIPTION_MAX} characters or fewer.`;
    }

    if (trimmedPickup.length < 2) {
      errors.pickupLocation = 'Pickup location is required.';
    } else if (trimmedPickup.length > PICKUP_MAX) {
      errors.pickupLocation = `Pickup location must be ${PICKUP_MAX} characters or fewer.`;
    }

    if (listingType === 'SELL') {
      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
        errors.price = 'Selling listings require a price greater than 0.';
      } else if (numericPrice > MAX_SELL_PRICE) {
        errors.price = `Price must be ₹${MAX_SELL_PRICE.toLocaleString('en-IN')} or less.`;
      }
    }

    if (trimmedImageUrl) {
      if (trimmedImageUrl.length > IMAGE_URL_MAX) {
        errors.imageUrl = `Image URL must be ${IMAGE_URL_MAX} characters or fewer.`;
      } else if (!isValidHttpUrl(trimmedImageUrl)) {
        errors.imageUrl = 'Please enter a valid http:// or https:// image URL.';
      }
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      name: name.trim(),
      description: description.trim(),
      category: category.trim(),
      condition: condition.trim(),
      listingType,
      price: listingType === 'DONATE' ? 0 : Number(price),
      pickupLocation: pickupLocation.trim(),
      college: college.trim() ? college.trim() : null,
      imageUrl: imageUrl.trim() ? imageUrl.trim() : null,
    };

    setSubmitting(true);
    try {
      const res = await client.put(`/items/${item.id}`, payload);
      onSaved(res.data?.item || { ...item, ...payload });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to update listing.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-listing-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
              Edit Listing
            </p>
            <h2 id="edit-listing-title" className="mt-0.5 text-xl font-bold text-forest-950">
              Update &ldquo;{item.name}&rdquo;
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close edit dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="edit-item-name" className="block text-sm font-semibold text-ink">
                Item name
              </label>
              <span className="text-[11px] text-slate-500">
                {name.length}/{NAME_MAX}
              </span>
            </div>
            <input
              id="edit-item-name"
              type="text"
              maxLength={NAME_MAX}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearFieldError('name');
              }}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'edit-item-name-error' : undefined}
              className={`mt-1 block w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-ink ${
                fieldErrors.name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
              }`}
            />
            {fieldErrors.name && (
              <p
                id="edit-item-name-error"
                role="alert"
                className="mt-1 text-xs font-medium text-rose-700"
              >
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="edit-item-description"
                className="block text-sm font-semibold text-ink"
              >
                Description
              </label>
              <span className="text-[11px] text-slate-500">
                {description.length}/{DESCRIPTION_MAX}
              </span>
            </div>
            <textarea
              id="edit-item-description"
              rows={3}
              maxLength={DESCRIPTION_MAX}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                clearFieldError('description');
              }}
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={
                fieldErrors.description ? 'edit-item-description-error' : undefined
              }
              className={`mt-1 block w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-ink ${
                fieldErrors.description ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
              }`}
            />
            {fieldErrors.description && (
              <p
                id="edit-item-description-error"
                role="alert"
                className="mt-1 text-xs font-medium text-rose-700"
              >
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-item-category" className="block text-sm font-semibold text-ink">
                Category
              </label>
              <select
                id="edit-item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-ink"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="edit-item-condition" className="block text-sm font-semibold text-ink">
                Condition
              </label>
              <select
                id="edit-item-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-ink"
              >
                {CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-sm font-semibold text-ink">Listing type</span>
              <div className="mt-1 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                {['DONATE', 'SELL'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={listingType === type}
                    onClick={() => {
                      setListingType(type);
                      if (type === 'DONATE') setPrice('0');
                      clearFieldError('price');
                    }}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                      listingType === type
                        ? 'bg-white text-forest-950 shadow-sm'
                        : 'text-slate-600 hover:text-ink'
                    }`}
                  >
                    {type === 'DONATE' ? 'DONATE (Free)' : 'SELL (Fixed)'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="edit-item-price" className="block text-sm font-semibold text-ink">
                Price (₹)
              </label>
              <input
                id="edit-item-price"
                type="number"
                min="0"
                step="1"
                disabled={listingType === 'DONATE'}
                value={listingType === 'DONATE' ? '0' : price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  clearFieldError('price');
                }}
                aria-invalid={Boolean(fieldErrors.price)}
                aria-describedby={fieldErrors.price ? 'edit-item-price-error' : undefined}
                className={`mt-1 block w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-ink disabled:bg-slate-100 disabled:text-slate-500 ${
                  fieldErrors.price ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {fieldErrors.price && (
                <p
                  id="edit-item-price-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-rose-700"
                >
                  {fieldErrors.price}
                </p>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="edit-item-pickup" className="block text-sm font-semibold text-ink">
                Pickup location
              </label>
              <span className="text-[11px] text-slate-500">
                {pickupLocation.length}/{PICKUP_MAX}
              </span>
            </div>
            <input
              id="edit-item-pickup"
              type="text"
              maxLength={PICKUP_MAX}
              value={pickupLocation}
              onChange={(e) => {
                setPickupLocation(e.target.value);
                clearFieldError('pickupLocation');
              }}
              aria-invalid={Boolean(fieldErrors.pickupLocation)}
              aria-describedby={
                fieldErrors.pickupLocation ? 'edit-item-pickup-error' : undefined
              }
              className={`mt-1 block w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-ink ${
                fieldErrors.pickupLocation ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
              }`}
            />
            {fieldErrors.pickupLocation && (
              <p
                id="edit-item-pickup-error"
                role="alert"
                className="mt-1 text-xs font-medium text-rose-700"
              >
                {fieldErrors.pickupLocation}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="edit-item-college" className="block text-sm font-semibold text-ink">
              College <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="edit-item-college"
              type="text"
              maxLength={COLLEGE_MAX}
              placeholder="e.g. The Apollo University"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-ink"
            />
          </div>

          <ImageUploadField
            imageUrl={imageUrl}
            onImageUrlChange={(value) => {
              setImageUrl(value);
              clearFieldError('imageUrl');
            }}
            imageFile={imageFile}
            onImageFileChange={setImageFile}
            urlError={fieldErrors.imageUrl}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <Link
              to={`/items/${item.id}/edit`}
              className="text-xs font-semibold text-forest-800 hover:underline"
            >
              Open full editor page &rarr;
            </Link>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-forest-800 disabled:opacity-60"
              >
                {submitting ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
