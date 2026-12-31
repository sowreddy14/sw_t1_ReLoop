import { useEffect, useState } from 'react';
import { Upload, X, Gift, Tag } from 'lucide-react';
import { ITEM_CATEGORIES, ITEM_CONDITIONS, resolveImageUrl } from '../utils/constants';
import { itemsAPI } from '../services/endpoints';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export default function ItemForm({
  initialValues = null,
  submitLabel ='Publish Listing',
  submitting = false,
  onSubmit,
}) {
  const [form, setForm] = useState({
  title: initialValues?.title || '',
  description: initialValues?.description || '',
  category: initialValues?.category || ITEM_CATEGORIES[0],
  condition: initialValues?.condition || ITEM_CONDITIONS[2],
  listing_type: initialValues?.listing_type || 'DONATE',
  price: initialValues?.listing_type === 'SELL' ? String(initialValues.price || '') : '',
  college_name: initialValues?.college_name || '',
  });
  const [collegeSuggestions, setCollegeSuggestions] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(
  initialValues?.image_url ? resolveImageUrl(initialValues.image_url) : null
  );
  const [removeImage, setRemoveImage] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    let active = true;
    itemsAPI
      .colleges()
      .then((res) => {
        if (active && Array.isArray(res.data?.colleges)) {
          setCollegeSuggestions(res.data.colleges);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleChange = (e) => {
  const { name, value } = e.target;
  setForm((prev) => ({ ...prev, [name]: value }));
  setErrors((prev) => ({ ...prev, [name]: ''}));
  };

  const handleListingType = (type) => {
  setForm((prev) => ({
      ...prev,
  listing_type: type,
  price: type === 'DONATE' ? '': prev.price,
    }));
  setErrors((prev) => ({ ...prev, price: ''}));
  };

  const handleFileChange = (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  if (!ALLOWED_TYPES.includes(file.type)) {
  setErrors((prev) => ({
        ...prev,
  image: 'Only JPG, PNG, WebP, or GIF images are allowed.',
      }));
  return;
    }

  if (file.size > MAX_SIZE_BYTES) {
  setErrors((prev) => ({
        ...prev,
  image: 'Image size must be 5 MB or less.',
      }));
  return;
    }

  if (imagePreview && imagePreview.startsWith('blob:')) {
    URL.revokeObjectURL(imagePreview);
  }

  setImageFile(file);
  setRemoveImage(false);
  setImagePreview(URL.createObjectURL(file));
  setErrors((prev) => ({ ...prev, image: ''}));
  };

  const handleRemoveImage = () => {
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
  setImagePreview(null);
  setRemoveImage(true);
  };

  const validate = () => {
  const next = {};
  if (form.title.trim().length < 2) {
  next.title ='Please enter a title (at least 2 characters).';
    }
  if (form.description.trim().length < 5) {
  next.description ='Please describe the item (at least 5 characters).';
    }
  if (form.college_name.trim().length > 0 && form.college_name.trim().length < 2) {
  next.college_name = 'College name must be at least 2 characters.';
    }
  if (form.listing_type === 'SELL') {
  const priceNum = Number(form.price);
  if (!form.price || Number.isNaN(priceNum) || priceNum <= 0) {
  next.price ='Please enter a valid price greater than 0.';
      }
    }
  setErrors(next);
  return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
  e.preventDefault();
  if (!validate()) return;

  const fd = new FormData();
  fd.append('title', form.title.trim());
  fd.append('description', form.description.trim());
  fd.append('category', form.category);
  fd.append('condition', form.condition);
  fd.append('listing_type', form.listing_type);
  fd.append('price', form.listing_type === 'DONATE' ? '0': String(Number(form.price)));
  fd.append('college_name', form.college_name.trim());

  if (imageFile) {
  fd.append('image', imageFile);
    } else if (removeImage) {
  fd.append('remove_image','true');
    }

  onSubmit(fd);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left Column: Listing Details */}
        <div className="space-y-4 lg:col-span-7">
          {/* Listing Type Selector */}
          <div>
            <span className="label-text">Listing Type *</span>
            <div className="grid grid-cols-2 gap-3">
              <button
  type="button"
  onClick={() => handleListingType('DONATE')}
  className={`flex items-center justify-center gap-2.5 rounded-xl border-2 px-4 py-2.5 text-sm font-semibold transition ${
  form.listing_type === 'DONATE'
                    ? 'border-primary bg-primary-soft text-primary-text'
                    : 'border-line bg-card text-muted hover:border-primary/40 hover:text-ink'
                }`}
              >
                <Gift className="h-4 w-4" />
  Donate (Free)
              </button>
              <button
  type="button"
  onClick={() => handleListingType('SELL')}
  className={`flex items-center justify-center gap-2.5 rounded-xl border-2 px-4 py-2.5 text-sm font-semibold transition ${
  form.listing_type === 'SELL'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-line bg-card text-muted hover:border-primary/40 hover:text-ink'
                }`}
              >
                <Tag className="h-4 w-4" />
  Sell (Fixed Price)
              </button>
            </div>
          </div>

          {/* Title */}
          <div>
            <label htmlFor="title" className="label-text">
  Item Title *
            </label>
            <input
  id="title"
  name="title"
  type="text"
  value={form.title}
  onChange={handleChange}
  placeholder="e.g., Operating Systems Textbook (Galvin, 9th Ed)"
  className="input-field"
  maxLength={150}
  />
            {errors.title && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.title}
              </p>
            )}
          </div>

          {/* Category & Condition */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="category" className="label-text">
  Category *
              </label>
              <select
  id="category"
  name="category"
  value={form.category}
  onChange={handleChange}
  className="input-field"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="condition" className="label-text">
  Condition *
              </label>
              <select
  id="condition"
  name="condition"
  value={form.condition}
  onChange={handleChange}
  className="input-field"
              >
                {ITEM_CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Price & College Name */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="price" className="label-text">
                {form.listing_type === 'SELL' ? 'Price (INR) *' : 'Price'}
              </label>
              <input
                id="price"
                name="price"
                type="number"
                min="1"
                step="0.01"
                disabled={form.listing_type === 'DONATE'}
                value={form.listing_type === 'DONATE' ? '' : form.price}
                onChange={handleChange}
                placeholder={form.listing_type === 'DONATE' ? 'Free (Donation)' : 'e.g., 250'}
                className="input-field"
              />
              {form.listing_type === 'SELL' && (
                <p className="mt-1 text-xs text-muted">
                  Payment is settled directly offline at pickup.
                </p>
              )}
              {errors.price && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.price}</p>
              )}
            </div>

            <div>
              <label htmlFor="college_name" className="label-text">
                College Name
              </label>
              <input
                id="college_name"
                name="college_name"
                type="text"
                list="college-name-suggestions"
                value={form.college_name}
                onChange={handleChange}
                placeholder="e.g., The Apollo University"
                className="input-field"
                maxLength={150}
              />
              {collegeSuggestions.length > 0 && (
                <datalist id="college-name-suggestions">
                  {collegeSuggestions.map((college) => (
                    <option key={college} value={college} />
                  ))}
                </datalist>
              )}
              <p className="mt-1 text-xs text-muted">
                Helps students filter items from their own college.
              </p>
              {errors.college_name && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.college_name}</p>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="label-text">
  Description *
            </label>
            <textarea
  id="description"
  name="description"
  rows={4}
  value={form.description}
  onChange={handleChange}
  placeholder="Include details like edition, wear & tear, included accessories, or preferred pickup times..."
  className="input-field resize-y"
  maxLength={2000}
  />
            {errors.description && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.description}
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Image Upload */}
        <div className="flex flex-col lg:col-span-5">
          <span className="label-text">Item Photo (optional, max 5 MB)</span>
          {imagePreview ? (
            <div className="relative flex min-h-[260px] flex-1 items-center justify-center overflow-hidden rounded-2xl border border-line bg-surface p-3">
              <img
  src={imagePreview}
  alt="Listing preview"
  className="max-h-[340px] w-full rounded-xl object-contain"
  />
              <button
  type="button"
  onClick={handleRemoveImage}
  className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
              >
                <X className="h-3.5 w-3.5" />
  Remove
              </button>
            </div>
          ) : (
            <label
  htmlFor="item-image-input"
  className="flex min-h-[260px] flex-1 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line bg-surface/50 px-6 py-10 text-center transition hover:border-primary hover:bg-primary-soft/40"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary-text">
                <Upload className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-ink">Click to upload a photo</p>
              <p className="mt-1 text-xs text-muted">JPG, PNG, WebP or GIF up to 5 MB</p>
            </label>
          )}
          <input
  id="item-image-input"
  type="file"
  accept="image/jpeg,image/png,image/webp,image/gif"
  onChange={handleFileChange}
  className="sr-only"
  />
          {errors.image && (
            <p className="mt-1.5 text-xs font-medium text-red-600">
              {errors.image}
            </p>
          )}
          <div className="mt-4 rounded-xl border border-line bg-surface/60 px-4 py-3 text-xs leading-relaxed text-muted">
            <span className="font-semibold text-ink">Quick tip:</span> Clear photos and honest
  condition notes help hostel students request your item faster.
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-line pt-5">
        <button type="submit" disabled={submitting} className="btn-primary min-w-[170px]">
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
