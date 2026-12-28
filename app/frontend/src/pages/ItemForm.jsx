import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import client, { getApiErrorMessage } from '../api/client.js';
import { CATEGORIES, CONDITIONS } from '../utils/constants.js';

export default function ItemForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [condition, setCondition] = useState('Good');
  const [listingType, setListingType] = useState('DONATE');
  const [price, setPrice] = useState('0');
  const [pickupLocation, setPickupLocation] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!isEdit) return undefined;
    let active = true;
    setLoading(true);
    client
      .get(`/items/${id}`)
      .then((res) => {
        if (!active) return;
        const item = res.data?.item;
        if (!item) return;
        setName(item.name || '');
        setDescription(item.description || '');
        setCategory(item.category || CATEGORIES[0]);
        setCondition(item.condition || 'Good');
        setListingType(item.listing_type || 'DONATE');
        setPrice(String(item.price ?? 0));
        setPickupLocation(item.pickup_location || '');
        setImageUrl(item.image_url || '');
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Unable to load listing for editing.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const validate = () => {
    const errors = {};
    if (name.trim().length < 2) errors.name = 'Item name must be at least 2 characters.';
    if (description.trim().length < 5) {
      errors.description = 'Description must be at least 5 characters.';
    }
    if (!category.trim()) errors.category = 'Category is required.';
    if (!condition.trim()) errors.condition = 'Condition is required.';
    if (pickupLocation.trim().length < 2) {
      errors.pickupLocation = 'Pickup location is required.';
    }
    if (listingType === 'SELL') {
      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
        errors.price = 'Selling listings require a price greater than 0.';
      }
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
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
      imageUrl: imageUrl.trim() ? imageUrl.trim() : null,
    };

    setSubmitting(true);
    try {
      const res = isEdit
        ? await client.put(`/items/${id}`, payload)
        : await client.post('/items', payload);
      const savedId = res.data?.item?.id || id;
      navigate(savedId ? `/items/${savedId}` : '/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to save listing.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-slate-600" role="status">
        Loading listing...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to={isEdit ? `/items/${id}` : '/marketplace'}
        className="text-xs font-semibold text-slate-500 hover:text-forest-800"
      >
        &larr; {isEdit ? 'Back to listing' : 'Back to Marketplace'}
      </Link>

      <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
          Item Management (F4)
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-forest-950">
          {isEdit ? 'Edit listing' : 'List a hostel essential'}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Offer an item for free donation or a fixed campus price.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div>
            <label htmlFor="item-name" className="block text-sm font-semibold text-ink">
              Item name
            </label>
            <input
              id="item-name"
              type="text"
              placeholder="e.g. Engineering Mechanics Textbook"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-ink"
            />
            {fieldErrors.name && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="item-description" className="block text-sm font-semibold text-ink">
              Description
            </label>
            <textarea
              id="item-description"
              rows={4}
              placeholder="Share edition, usage, defects, or what is included."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              aria-invalid={Boolean(fieldErrors.description)}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-ink"
            />
            {fieldErrors.description && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="item-category" className="block text-sm font-semibold text-ink">
                Category
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-ink"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="item-condition" className="block text-sm font-semibold text-ink">
                Condition
              </label>
              <select
                id="item-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-ink"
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
              <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                {['DONATE', 'SELL'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={listingType === type}
                    onClick={() => {
                      setListingType(type);
                      if (type === 'DONATE') setPrice('0');
                      setFieldErrors((prev) => ({ ...prev, price: undefined }));
                    }}
                    className={`rounded-lg px-3 py-2 text-sm font-semibold transition-all ${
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
              <label htmlFor="item-price" className="block text-sm font-semibold text-ink">
                Price (₹)
              </label>
              <input
                id="item-price"
                type="number"
                min="0"
                step="1"
                disabled={listingType === 'DONATE'}
                value={listingType === 'DONATE' ? '0' : price}
                onChange={(e) => setPrice(e.target.value)}
                aria-invalid={Boolean(fieldErrors.price)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-ink disabled:bg-slate-100 disabled:text-slate-500"
              />
              {fieldErrors.price && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                  {fieldErrors.price}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="item-pickup" className="block text-sm font-semibold text-ink">
              Pickup location
            </label>
            <input
              id="item-pickup"
              type="text"
              placeholder="e.g. Block A Hostel Lobby"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              aria-invalid={Boolean(fieldErrors.pickupLocation)}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-ink"
            />
            {fieldErrors.pickupLocation && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                {fieldErrors.pickupLocation}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="item-image-url" className="block text-sm font-semibold text-ink">
              Image URL <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="item-image-url"
              type="url"
              placeholder="https://example.com/item-photo.jpg"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-ink"
            />
            <p className="mt-1 text-xs text-slate-500">
              Direct file upload will be enabled once Multer middleware is added to the backend.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <Link
              to={isEdit ? `/items/${id}` : '/marketplace'}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-forest-900 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-forest-800 disabled:opacity-60"
            >
              {submitting
                ? isEdit
                  ? 'Saving changes...'
                  : 'Publishing...'
                : isEdit
                  ? 'Save changes'
                  : 'Publish listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
