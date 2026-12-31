import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { itemsAPI } from '../services/endpoints';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/format';
import ItemForm from '../components/ItemForm';
import { ErrorBanner, LoadingSpinner } from '../components/Feedback';

export default function EditItemPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    itemsAPI
      .getById(id)
      .then((res) => {
        if (!active) return;
        const found = res.data?.item;
        if (found.owner_id !== user?.id) {
          setError('You can only edit your own listings.');
        } else if (found.status === 'COMPLETED') {
          setError('Completed listings cannot be edited.');
        } else {
          setItem(found);
        }
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Could not load listing for editing.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, user?.id]);

  const handleUpdate = async (formData) => {
    setSubmitting(true);
    try {
      await itemsAPI.update(id, formData);
      toast.success('Listing updated!');
      navigate(`/items/${id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update listing.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <Link
        to={`/items/${id}`}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary-text"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Listing
      </Link>

      <div className="card p-6 sm:p-8">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">Edit Listing</h1>
        <p className="mt-1 text-sm text-muted">
          Update item details, pricing, college name, or replace the photo.
        </p>

        <div className="mt-6">
          {loading ? (
            <LoadingSpinner label="Loading listing..." />
          ) : error ? (
            <ErrorBanner message={error} />
          ) : (
            <ItemForm
              initialValues={item}
              submitLabel="Save Changes"
              submitting={submitting}
              onSubmit={handleUpdate}
            />
          )}
        </div>
      </div>
    </div>
  );
}
