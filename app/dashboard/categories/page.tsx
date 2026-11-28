'use client';

import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import api from '@/lib/api';
import { showToast } from '@/lib/toast';
import ImageUpload from '@/components/ui/ImageUpload';
import {
  FiEdit2, FiTrash2, FiPlus, FiSearch, FiFolder,
  FiType, FiCheck, FiX, FiAlertCircle,
  FiGrid, FiEye, FiEyeOff, FiLayers, FiImage
} from 'react-icons/fi';
import Link from 'next/link';

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  parentId?: string | null;
  image?: string;
  isActive: boolean;
  order: number;
  parent?: { id: string; name: string; slug: string } | null;
  children?: Category[];
  _count?: { products: number };
}

type FormData = {
  name: string;
  image: string;
  parentId: string;
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<FormData>({
    defaultValues: { name: '', image: '', parentId: '' }
  });

  const watchedImage = watch('image');

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get('/categories');
      if (res.data.success) setCategories(res.data.data);
    } catch {
      showToast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  // Get flat list of all categories (no hierarchy)
  const allCategories = categories.filter(c => !c.parentId);
  const allSubCategories = categories.filter(c => c.parentId);

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', image: '', parentId: '' });
    setShowForm(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    reset({ name: cat.name, image: cat.image || '', parentId: cat.parentId || '' });
    setShowForm(true);
  };

  const onSubmit = async (data: FormData) => {
    setSaving(true);
    try {
      const payload = { name: data.name, image: data.image || null, parentId: data.parentId || null };
      if (editing) {
        const res = await api.put(`/categories/${editing.id}`, payload);
        if (res.data.success) showToast.success('Category updated successfully!');
      } else {
        const res = await api.post('/categories', payload);
        if (res.data.success) showToast.success('Category created!');
      }
      setShowForm(false);
      setEditing(null);
      reset({ name: '', image: '', parentId: '' });
      fetchCategories();
    } catch (err: unknown) {
      let msg = 'Failed to save category';
      if (typeof err === 'object' && err !== null && 'response' in err) {
        const response = (err as any).response;
        if (response?.data?.message) msg = response.data.message;
        else if (response?.data?.error) msg = response.data.error;
      } else if (err instanceof Error) {
        msg = err.message;
      }
      showToast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    try {
      const res = await api.delete(`/categories/${cat.id}`);
      if (res.data.success) {
        showToast.success(`"${cat.name}" deleted`);
        setDeleteConfirm(null);
        fetchCategories();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete';
      showToast.error(msg);
    }
  };

  // Filter categories based on search
  const filterCategories = (cats: Category[], query: string): Category[] => {
    if (!query) return cats;
    return cats.filter(c =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.slug.toLowerCase().includes(query.toLowerCase())
    );
  };

  const filteredCategories = filterCategories(allCategories, searchQuery);
  const filteredSubCategories = filterCategories(allSubCategories, searchQuery);

  const renderCategoryRow = (cat: Category) => {
    const productCount = cat._count?.products || 0;
    const isSub = !!cat.parentId;
    const parentName = cat.parent?.name || 'Unknown';

    return (
      <div
        key={cat.id}
        className={`group flex items-center gap-4 px-5 py-4 transition-all ${deleteConfirm === cat.id ? 'bg-red-50' : ''}`}
      >
        <div className={`w-10 h-10 rounded-sm flex items-center justify-center flex-shrink-0 ${isSub ? 'bg-purple-50' : 'bg-blue-50'}`}>
          {isSub ? <FiLayers className="w-5 h-5 text-purple-500" /> : <FiFolder className="w-5 h-5 text-blue-500" />}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-gray-900 truncate">{cat.name}</h3>
            {!cat.isActive && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-sm">
                <FiEyeOff className="w-2.5 h-2.5" /> Hidden
              </span>
            )}
            {isSub && (
              <span className="text-[10px] font-medium bg-purple-100 text-purple-600 px-1.5 py-0.5 rounded-sm">
                Sub of: {parentName}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-0.5 truncate">/{cat.slug}</p>
        </div>

        <div className="hidden sm:flex items-center gap-1 text-xs text-gray-400">
          <FiGrid className="w-3 h-3" />
          <span>{productCount}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => openEdit(cat)}
            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-sm transition-all opacity-0 group-hover:opacity-100"
            title="Edit"
          >
            <FiEdit2 className="w-4 h-4" />
          </button>
          {deleteConfirm === cat.id ? (
            <div className="flex items-center gap-1">
              <button
                onClick={() => handleDelete(cat)}
                className="p-2 text-white bg-red-500 hover:bg-red-600 rounded-sm transition-all text-xs font-medium"
                title="Confirm delete"
              >
                <FiCheck className="w-4 h-4" />
              </button>
              <button
                onClick={() => setDeleteConfirm(null)}
                className="p-2 text-gray-500 bg-gray-100 hover:bg-gray-200 rounded-sm transition-all"
                title="Cancel"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setDeleteConfirm(cat.id)}
              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-sm transition-all opacity-0 group-hover:opacity-100"
              title="Delete"
            >
              <FiTrash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Categories</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage categories and sub-categories
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-sm hover:bg-blue-700 transition-all shadow-sm"
        >
          <FiPlus className="w-4 h-4" /> New Category
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-white rounded-sm border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-sm bg-blue-50 flex items-center justify-center">
              <FiFolder className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{allCategories.length}</p>
              <p className="text-xs text-gray-500">Categories</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-sm border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-sm bg-purple-50 flex items-center justify-center">
              <FiLayers className="w-5 h-5 text-purple-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{allSubCategories.length}</p>
              <p className="text-xs text-gray-500">Sub-Categories</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-sm border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-sm bg-red-50 flex items-center justify-center">
              <FiGrid className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {categories.reduce((sum, c) => sum + (c._count?.products || 0), 0)}
              </p>
              <p className="text-xs text-gray-500">Products</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-sm border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-sm bg-red-50 flex items-center justify-center">
              <FiEye className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {categories.filter(c => c.isActive).length}
              </p>
              <p className="text-xs text-gray-500">Active</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      {categories.length > 0 && (
        <div className="mb-4">
          <div className="relative max-w-md">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-sm text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <FiX className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Create/Edit Form - Slide-in Panel */}
      {showForm && (
        <div className="mb-6">
          <div className="bg-white rounded-sm shadow-lg border border-gray-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-sm bg-blue-100 flex items-center justify-center">
                  {editing ? <FiEdit2 className="w-5 h-5 text-blue-600" /> : <FiFolder className="w-5 h-5 text-blue-600" />}
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {editing ? 'Edit Category' : 'Create New Category'}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {editing ? `Editing "${editing.name}"` : 'Enter the category name'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setShowForm(false); setEditing(null); }}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-white rounded-sm transition-all"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-6">
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                  <FiType className="w-4 h-4 text-gray-400" />
                  Category Name <span className="text-red-500">*</span>
                </label>
                <input
                  {...register('name', { required: 'Category name is required' })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-sm focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
                  placeholder="e.g. Electronics, Fashion, Home & Kitchen"
                  autoFocus
                />
                {errors.name && (
                  <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                    <FiAlertCircle className="w-3 h-3" /> {errors.name.message}
                  </p>
                )}
              </div>

              <div className="mt-3">
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                  <FiLayers className="w-4 h-4 text-gray-400" />
                  Parent Category <span className="text-xs font-normal text-gray-400">(optional)</span>
                </label>
                <select
                  {...register('parentId')}
                  className="w-full px-4 py-3 border border-gray-200 rounded-sm focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                >
                  <option value="">Top-level category (no parent)</option>
                  {categories
                    .filter((c) => c.id !== editing?.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.parent ? `${c.parent.name} / ` : ''}{c.name}
                      </option>
                    ))}
                </select>
                <p className="mt-1 text-xs text-gray-400">
                  Leave blank for a top-level category. Select any category to create a sub-category (or deeper).
                </p>
              </div>

              <div className="mt-3">
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                  <FiImage className="w-4 h-4 text-gray-400" />
                  Category Image
                </label>
                <div className="relative">
                  <ImageUpload
                    value={watchedImage || ''}
                    onChange={(v) => setValue('image', typeof v === 'string' ? v : (v[0] || ''), { shouldValidate: true })}
                    folder="ecom/categories"
                    label="Upload Category Image"
                    accept="image/*"
                  />
                  <input type="hidden" {...register('image')} />
                  {watchedImage && (
                    <div className="mt-2 w-20 h-20 rounded-sm overflow-hidden border border-gray-200 bg-white">
                      <img
                        src={watchedImage}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                </div>
                <p className="mt-1 text-xs text-gray-400">Optional. Leave blank for no image.</p>
              </div>

              <div className="flex items-center gap-3 mt-6 pt-5 border-t border-gray-100">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-sm text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-all shadow-sm"
                >
                  {saving ? (
                    <>
                      <div className="animate-spin rounded-sm h-4 w-4 border-2 border-white border-t-transparent" />
                      Saving...
                    </>
                  ) : editing ? (
                    <>Save Changes</>
                  ) : (
                    <>Create Category</>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowForm(false); setEditing(null); }}
                  className="px-6 py-3 bg-gray-100 text-gray-700 rounded-sm text-sm font-semibold hover:bg-gray-200 transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Categories List */}
      <div className="bg-white rounded-sm shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64">
            <div className="animate-spin rounded-sm h-10 w-10 border-2 border-blue-600 border-t-transparent mb-4" />
            <p className="text-sm text-gray-500">Loading categories...</p>
          </div>
        ) : categories.length === 0 ? (
          <div className="text-center py-16 px-6">
            <div className="w-20 h-20 rounded-sm bg-blue-50 flex items-center justify-center mx-auto mb-5">
              <FiFolder className="w-10 h-10 text-blue-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No categories yet</h3>
            <p className="text-sm text-gray-500 mb-6 max-w-md mx-auto">
              Create your first category to get started.
            </p>
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-sm text-sm font-semibold hover:bg-blue-700 transition-all shadow-sm"
            >
              <FiFolder className="w-4 h-4" />
              Create Your First Category
            </button>
          </div>
        ) : filteredCategories.length === 0 && filteredSubCategories.length === 0 ? (
          <div className="text-center py-16">
            <FiSearch className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-1">No matching categories</h3>
            <p className="text-sm text-gray-500">Try a different search term</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {filteredCategories.map(cat => renderCategoryRow(cat))}
            {filteredSubCategories.map(cat => renderCategoryRow(cat))}
          </div>
        )}
      </div>

      {/* Link to Sub-Categories page */}
      <div className="mt-6 text-center">
        <Link
          href="/dashboard/categories/subcategories"
          className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
        >
          <FiLayers className="w-4 h-4" />
          Manage Sub-Categories
        </Link>
      </div>
    </div>
  );
}