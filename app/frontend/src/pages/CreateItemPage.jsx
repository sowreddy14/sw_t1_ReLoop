import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { itemsAPI } from '../services/endpoints';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/format';
import ItemForm from '../components/ItemForm';

export default function CreateItemPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  const presetType = searchParams.get('type') === 'SELL' ? 'SELL' : 'DONATE';

  const handleCreate = async (formData) => {
    setSubmitting(true);
    try {
      const res = await itemsAPI.create(formData);
      toast.success('Listing published!');
      navigate(`/items/${res.data.item.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to publish listing.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <Link
        to="/marketplace"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary-text"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Marketplace
      </Link>

      <div className="card p-6 sm:p-8">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
          List a Reusable Item
        </h1>
        <p className="mt-1 text-sm text-muted">
          Share something useful with fellow students — donate it for free or sell it at a fair
          fixed price.
        </p>

        <div className="mt-6">
          <ItemForm
            initialValues={{ listing_type: presetType }}
            submitLabel="Publish Listing"
            submitting={submitting}
            onSubmit={handleCreate}
          />
        </div>
      </div>
    </div>
  );
}
