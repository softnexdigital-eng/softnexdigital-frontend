'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { showToast } from '@/lib/toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { FiSave, FiAlertCircle, FiCheckCircle, FiLoader } from 'react-icons/fi';

interface Brand {
  id: string;
  name: string;
  slug: string;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  parent?: { id: string; name: string } | null;
}

export default function CreateProductDemoPage() {
  const { t } = useLanguage();
  const router = useRouter();

  const [saving, setSaving] = useState(false);
  const [lastPayload, setLastPayload] = useState<any>(null);
  const [lastResponse, setLastResponse] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const DUMMY_DATA = {
    name: 'blank t shirt',
    description: 'Blank T-Shirt - dummy test product',
    basePrice: '400',
    brandId: '',
    selectedCatIds: [] as string[],
    imageUrls: [] as string[],
    metaTitle: 'Blank T-Shirt',
    metaDescription: 'Blank T-Shirt dummy product',
    metaKeywords: 'blank, t-shirt, tshirt',
  };

  const [brands, setBrands] = useState<Brand[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [brandRes, catRes] = await Promise.all([
          api.get('/brands'),
          api.get('/categories'),
        ]);
        if (brandRes.data.success) setBrands(brandRes.data.data || []);
        if (catRes.data.success) setAllCategories(catRes.data.data || []);
      } catch {}
    };
    fetchData();
  }, []);

  const handleDummyCreate = async () => {
    setSaving(true);
    setError(null);
    setLastResponse(null);

    const payload: Record<string, any> = {
      name: DUMMY_DATA.name,
      description: DUMMY_DATA.description,
      brandId: DUMMY_DATA.brandId || null,
      categoryIds:
        DUMMY_DATA.selectedCatIds.length > 0 ? DUMMY_DATA.selectedCatIds : undefined,
      images: DUMMY_DATA.imageUrls.length > 0 ? DUMMY_DATA.imageUrls : [],
      basePrice: parseFloat(DUMMY_DATA.basePrice),
      metaTitle: DUMMY_DATA.metaTitle,
      metaDescription: DUMMY_DATA.metaDescription,
      metaKeywords: DUMMY_DATA.metaKeywords,
    };

    setLastPayload(payload);

    try {
      const response = await api.post('/product', payload);
      setLastResponse(response.data);
      if (response.data.success) {
        showToast.success('Product created successfully!');
        router.push(`/dashboard/product/${response.data.data.id}`);
      } else {
        setError(response.data.message || 'Product creation returned unsuccessful');
      }
    } catch (err: any) {
      const message =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to create product';
      setError(message);
      showToast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const token = localStorage.getItem('token');
  const branchId = localStorage.getItem('selectedBranchId');

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Product Create Demo (ডামি ডেটা সহ প্রোডাক্ট তৈরি)
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Pre-filled dummy data to test product creation and detect any problem (সমস্যা).
        </p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-sm p-4 mb-6">
        <h3 className="text-sm font-semibold text-blue-800 mb-2">তেস্ট তথ্য (Test Info)</h3>
        <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
          <li>
            API Endpoint: <code className="bg-blue-100 px-1.5 py-0.5 rounded">POST /api/product</code>
          </li>
          <li>
            Base URL:{' '}
            <code className="bg-blue-100 px-1.5 py-0.5 rounded">
              {process.env.NEXT_PUBLIC_API_URL || 'https://softnexdigital-backend.vercel.app/api'}
            </code>
          </li>
          <li>
            Auth Token: {token ? 'Available (' + token.slice(0, 12) + '...)' : 'Missing - login first'}
          </li>
          <li>Branch ID: {branchId || 'Not set (optional)'}</li>
        </ul>
      </div>

      <div className="bg-white rounded-sm shadow-sm border border-gray-100 p-6 md:p-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">
          ডামি ডেটা সহ প্রোডাক্ট তৈরি (Create with Dummy Data)
        </h2>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            পাঠানো হবে পে-লোড (Payload to be sent)
          </label>
          <pre className="bg-gray-100 border border-gray-200 rounded-sm p-3 text-xs overflow-x-auto font-mono text-gray-700 max-h-64">
            {JSON.stringify(lastPayload || DUMMY_DATA, null, 2)}
          </pre>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <button
            onClick={handleDummyCreate}
            disabled={saving}
            className="flex items-center gap-2 px-8 py-3.5 bg-indigo-600 text-white rounded-sm hover:bg-indigo-700 disabled:opacity-60 transition-all text-base font-semibold"
          >
            {saving ? (
              <>
                <FiLoader className="w-4 h-4 animate-spin" /> Creating...
              </>
            ) : (
              <>
                <FiSave className="w-4 h-4" /> Create Dummy Product
              </>
            )}
          </button>
          <button
            onClick={() => {
              setLastResponse(null);
              setError(null);
              setLastPayload(null);
            }}
            className="px-6 py-3.5 bg-gray-100 text-gray-700 rounded-sm hover:bg-gray-200 transition-all text-base font-semibold"
          >
            Reset
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-sm p-4 mb-6">
            <h3 className="text-sm font-semibold text-red-800 mb-1 flex items-center gap-1">
              <FiAlertCircle className="w-4 h-4" /> Problem (সমস্যা / Error)
            </h3>
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {lastResponse && (
          <div className="bg-green-50 border border-green-200 rounded-sm p-4 mb-6">
            <h3 className="text-sm font-semibold text-green-800 mb-1 flex items-center gap-1">
              <FiCheckCircle className="w-4 h-4" /> Success Response
            </h3>
            <pre className="text-sm text-green-700 font-mono bg-green-100/50 p-3 rounded-sm overflow-x-auto">
              {JSON.stringify(lastResponse, null, 2)}
            </pre>
          </div>
        )}
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-sm p-6 mt-8">
        <h3 className="text-sm font-semibold text-amber-800 mb-3">
          Possible Problems (সমস্যা থাকলে যাচাই করুন)
        </h3>
        <ul className="text-sm text-amber-700 space-y-2 list-disc list-inside">
          <li>Backend server running? (https://softnexdigital-backend.vercel.app)</li>
          <li>Logged in with valid token? (localStorage 'token')</li>
          <li>Brands/categories exist? Create them first if missing.</li>
          <li>selectedBranchId set? (optional)</li>
          <li>Check Network tab for real error message.</li>
        </ul>
      </div>
    </div>
  );
}
