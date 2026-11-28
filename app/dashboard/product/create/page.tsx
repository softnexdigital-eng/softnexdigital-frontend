'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { showToast } from '@/lib/toast';
import ImageUpload from '@/components/ui/ImageUpload';
import { useLanguage } from '@/contexts/LanguageContext';
import { FiFolder, FiX, FiChevronDown, FiSave, FiPlus, FiTrash2, FiArrowLeft, FiTag, FiCalendar, FiRefreshCw } from 'react-icons/fi';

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

interface AttributeTemplate {
  id: string;
  name: string;
  type: string;
  options: string[];
}

interface VariantFormData {
  _id: string;
  sku: string;
  price: string;
  compareAtPrice: string;
  costPrice: string;
  stock: string;
  image: string;
  attributes: Record<string, string[]>;
  isPreOrder: boolean;
  preOrderPrice: string;
  preOrderEstimatedDelivery: string;
}

export default function CreateProductPage() {
  const { t } = useLanguage();
  const router = useRouter();

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [brandId, setBrandId] = useState('');
  const [selectedCatIds, setSelectedCatIds] = useState<string[]>([]);
  const [imageUrls, setImageUrls] = useState<string[]>([]);

  // SEO fields
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');

  // Data
  const [brands, setBrands] = useState<Brand[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [attributeTemplates, setAttributeTemplates] = useState<AttributeTemplate[]>([]);

  // UI
  const [saving, setSaving] = useState(false);
  const [showSeo, setShowSeo] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const createEmptyVariant = (_id: string): VariantFormData => ({
    _id,
    sku: '',
    price: '',
    compareAtPrice: '',
    costPrice: '',
    stock: '0',
    image: '',
    attributes: {},
    isPreOrder: false,
    preOrderPrice: '',
    preOrderEstimatedDelivery: '',
  });

  // Variants
  const [variants, setVariants] = useState<VariantFormData[]>([
    createEmptyVariant('variant-1'),
  ]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [brandRes, catRes, attrRes] = await Promise.all([
          api.get('/brands'),
          api.get('/categories'),
          api.get('/attribute-templates'),
        ]);
        if (brandRes.data.success) setBrands(brandRes.data.data || []);
        if (catRes.data.success) setAllCategories(catRes.data.data || []);
        if (attrRes.data.success) setAttributeTemplates(attrRes.data.data || []);
      } catch {}
    };
    fetchData();
  }, []);

  const toggleCategory = (catId: string) => {
    setSelectedCatIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const addVariant = () => {
    const newId = `variant-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    setVariants((prev) => [...prev, createEmptyVariant(newId)]);
  };

  const removeVariant = (index: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const updateVariantField = (index: number, field: keyof VariantFormData, value: any) => {
    setVariants((prev) => {
      const newVariants = [...prev];
      newVariants[index] = { ...newVariants[index], [field]: value };
      return newVariants;
    });
  };

  const updateVariantAttribute = (index: number, attrName: string, values: string[]) => {
    setVariants((prev) => {
      const newVariants = [...prev];
      newVariants[index] = {
        ...newVariants[index],
        attributes: { ...newVariants[index].attributes, [attrName]: values },
      };
      return newVariants;
    });
  };

  const generateSku = (index: number) => {
    const base = name.trim().replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8) || 'VAR';
    const attrs = variants[index].attributes;
    const attrValues = Object.values(attrs).flat().map(v => v.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3)).join('-');
    return `${base}${attrValues ? '-' + attrValues : ''}-${index + 1}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast.error('Product name is required');
      return;
    }

    // Validate variants
    for (let i = 0; i < variants.length; i++) {
      const v = variants[i];
      if (!v.sku.trim()) {
        showToast.error(`SKU is required for variant ${i + 1}`);
        return;
      }
      if (!v.price) {
        showToast.error(`Price is required for variant ${i + 1}`);
        return;
      }
      const attrError = validateVariantAttributes(v.attributes);
      if (attrError) {
        showToast.error(attrError);
        return;
      }
    }

    setSaving(true);
    try {
      // Step 1: Create product
      const productPayload: Record<string, any> = {
        name: name.trim(),
        description: description.trim(),
        brandId: brandId || null,
        categoryIds: selectedCatIds.length > 0 ? selectedCatIds : undefined,
        images: imageUrls.length > 0 ? imageUrls : [],
      };

      if (basePrice) productPayload.basePrice = parseFloat(basePrice);
      if (metaTitle.trim()) productPayload.metaTitle = metaTitle.trim();
      if (metaDescription.trim()) productPayload.metaDescription = metaDescription.trim();
      if (metaKeywords.trim()) productPayload.metaKeywords = metaKeywords.trim();

      const productResponse = await api.post('/product', productPayload);
      if (!productResponse.data.success) {
        throw new Error(productResponse.data.message || 'Product creation failed');
      }

      const productId = productResponse.data.data.id;
      showToast.success('Product created successfully!');

      // Step 2: Create variants sequentially
      for (let i = 0; i < variants.length; i++) {
        const v = variants[i];
        const variantPayload: Record<string, any> = {
          productId,
          sku: v.sku.trim(),
          price: parseFloat(v.price),
          attributes: v.attributes,
        };

        if (v.compareAtPrice) variantPayload.compareAtPrice = parseFloat(v.compareAtPrice);
        if (v.costPrice) variantPayload.costPrice = parseFloat(v.costPrice);
        if (v.stock) variantPayload.stock = parseInt(v.stock);
        if (v.image) variantPayload.image = v.image;

        const variantResponse = await api.post('/variants', variantPayload);
        if (!variantResponse.data.success) {
          throw new Error(`Variant ${i + 1} creation failed: ${variantResponse.data.message}`);
        }

        const variantId = variantResponse.data.data.id;

        // Step 3: Update pre-order settings if needed
        if (v.isPreOrder) {
          const preOrderPayload: Record<string, any> = { isPreOrder: true };
          if (v.preOrderPrice) preOrderPayload.preOrderPrice = parseFloat(v.preOrderPrice);
          if (v.preOrderEstimatedDelivery) preOrderPayload.preOrderEstimatedDelivery = v.preOrderEstimatedDelivery;

          const preOrderResponse = await api.put(`/dashboard/preorder/variants/${variantId}`, preOrderPayload);
          if (!preOrderResponse.data.success) {
            console.warn(`Pre-order update failed for variant ${variantId}:`, preOrderResponse.data.message);
          }
        }
      }

      showToast.success('All variants created!');
      router.push(`/dashboard/product/${productId}`);
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to create product';
      showToast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const validateVariantAttributes = (attributes: Record<string, string[]>): string | null => {
    if (!attributes || typeof attributes !== 'object') return 'Attributes must be an object';
    for (const [name, values] of Object.entries(attributes)) {
      if (!Array.isArray(values) || values.length === 0) {
        return `Attribute "${name}" must have at least one value`;
      }
      if (values.some(v => !v.trim())) {
        return `Attribute "${name}" has empty values`;
      }
    }
    return null;
  };

  const formatCurrency = (amount: number) => `৳${amount.toFixed(2)}`;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Create New Product</h1>
        <p className="text-sm text-gray-500 mt-1">
          Fill in product details, add images, and create variants in one place.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-sm shadow-sm border border-gray-100 p-6 md:p-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">
            <FiFolder className="w-4 h-4 inline mr-2" /> Basic Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Product Name <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-5 py-3 border border-gray-200 rounded-sm focus:ring-2 focus:ring-blue-500 outline-none text-base"
                placeholder="e.g. Premium Cotton T-Shirt"
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="w-full px-5 py-3 border border-gray-200 rounded-sm focus:ring-2 focus:ring-blue-500 outline-none text-base resize-none"
                placeholder="Describe your product..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Base Price</label>
              <div className="relative">
                <span className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 text-lg">৳</span>
                <input
                  type="number"
                  step="0.01"
                  value={basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  className="w-full pl-12 pr-5 py-3 border border-gray-200 rounded-sm focus:ring-2 focus:ring-blue-500 outline-none text-base"
                  placeholder="0.00"
                />
              </div>
              <p className="text-xs text-gray-400 mt-1.5">You can set individual variant prices later</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Brand</label>
              <select
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="w-full px-5 py-3 border border-gray-200 rounded-sm focus:ring-2 focus:ring-blue-500 outline-none text-base bg-white"
              >
                <option value="">No Brand</option>
                {brands.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Categories */}
          <div className="mt-5">
            <label className="block text-sm font-medium text-gray-700 mb-2">Categories</label>
            <div className="border border-gray-200 rounded-sm p-3 max-h-48 overflow-y-auto">
              {allCategories.length === 0 ? (
                <p className="text-xs text-gray-400 p-2">No categories yet. Create categories first.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {allCategories.map(cat => (
                    <label key={cat.id} className="flex items-center gap-2 px-2 py-1.5 hover:bg-gray-50 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedCatIds.includes(cat.id)}
                        onChange={() => toggleCategory(cat.id)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{cat.name}</span>
                      {cat.parent && <span className="text-xs text-gray-400">({cat.parent.name})</span>}
                    </label>
                  ))}
                </div>
              )}
            </div>
            {selectedCatIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {selectedCatIds.map(id => {
                  const cat = allCategories.find(c => c.id === id);
                  return cat ? (
                    <span key={id} className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-lg">
                      {cat.name}
                      <button type="button" onClick={() => toggleCategory(id)} className="text-blue-600 hover:text-blue-800">
                        <FiX className="w-3 h-3" />
                      </button>
                    </span>
                  ) : null;
                })}
              </div>
            )}
          </div>

          {/* Images */}
          <div className="mt-5">
            <label className="block text-sm font-medium text-gray-700 mb-2">Product Images</label>
            <p className="text-xs text-gray-400 mb-3">Add images (first one will be the primary/cover image)</p>
            <ImageUpload
              value={imageUrls}
              onChange={(value) => setImageUrls(Array.isArray(value) ? value : [value])}
              multiple
              folder="ecom/products"
              label="Upload Product Images"
              accept="image/*"
              maxFiles={10}
            />
          </div>
        </div>

        {/* Variants Section */}
        <div className="bg-white rounded-sm shadow-sm border border-gray-100 p-6 md:p-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">
            <FiTag className="w-4 h-4 inline mr-2" /> Variants
          </h2>

          <div className="space-y-4">
            <>
              {variants.map((variant, index) => (
                <div key={variant._id} className="border border-gray-200 rounded-sm p-4 bg-gray-50/30">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-medium text-gray-900">Variant {index + 1}</h4>
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeVariant(index)}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        title="Remove variant"
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">SKU <span className="text-red-500">*</span></label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={variant.sku}
                          onChange={(e) => updateVariantField(index, 'sku', e.target.value)}
                          className="flex-1 px-4 py-2.5 border border-gray-200 rounded-sm outline-none text-sm"
                          placeholder="e.g. TSHIRT-RED-M"
                        />
                        <button
                          type="button"
                          onClick={() => updateVariantField(index, 'sku', generateSku(index))}
                          className="px-3 py-2.5 bg-gray-100 text-gray-700 rounded-sm text-sm hover:bg-gray-200 transition-colors"
                          title="Auto-generate SKU"
                        >
                          <FiRefreshCw className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Price <span className="text-red-500">*</span></label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">৳</span>
                        <input
                          type="number"
                          step="0.01"
                          value={variant.price}
                          onChange={(e) => updateVariantField(index, 'price', e.target.value)}
                          className="w-full pl-8 pr-4 py-2.5 border border-gray-200 rounded-sm outline-none text-sm"
                          placeholder="0.00"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Compare At Price</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">৳</span>
                        <input
                          type="number"
                          step="0.01"
                          value={variant.compareAtPrice}
                          onChange={(e) => updateVariantField(index, 'compareAtPrice', e.target.value)}
                          className="w-full pl-8 pr-4 py-2.5 border border-gray-200 rounded-sm outline-none text-sm"
                          placeholder="0.00"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Cost Price</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">৳</span>
                        <input
                          type="number"
                          step="0.01"
                          value={variant.costPrice}
                          onChange={(e) => updateVariantField(index, 'costPrice', e.target.value)}
                          className="w-full pl-8 pr-4 py-2.5 border border-gray-200 rounded-sm outline-none text-sm"
                          placeholder="0.00"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Stock <span className="text-red-500">*</span></label>
                      <input
                        type="number"
                        value={variant.stock}
                        onChange={(e) => updateVariantField(index, 'stock', e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-sm outline-none text-sm"
                        placeholder="0"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Variant Image</label>
                      <ImageUpload
                        value={variant.image}
                        onChange={(v) => updateVariantField(index, 'image', typeof v === 'string' ? v : (v[0] || ''))}
                        folder="ecom/variants"
                        label="Upload Variant Image"
                        accept="image/*"
                      />
                    </div>
                  </div>

                  {/* Attributes */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Attributes</label>
                    <p className="text-xs text-gray-400 mb-3">Select attribute values for this variant</p>
                    {attributeTemplates.length === 0 ? (
                      <div className="bg-amber-50 border border-amber-200 rounded-sm p-3">
                        <p className="text-amber-800 text-sm">No attribute templates found. Create them first in Settings → Attribute Templates.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {attributeTemplates.map((tpl) => {
                          const currentSelected = variant.attributes[tpl.name] || [];
                          return (
                            <div key={tpl.id} className="border border-gray-200 rounded-sm p-3 bg-white">
                              <div className="flex items-center justify-between mb-2">
                                <label className="text-sm font-medium text-gray-700">{tpl.name}</label>
                                <span className="text-xs text-gray-400">{currentSelected.length} selected</span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {tpl.options.map((opt) => (
                                  <label key={opt} className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
                                    <input
                                      type="checkbox"
                                      checked={currentSelected.includes(opt)}
                                      onChange={(e) => {
                                        const newSelected = e.target.checked
                                          ? [...currentSelected, opt]
                                          : currentSelected.filter((v) => v !== opt);
                                        updateVariantAttribute(index, tpl.name, newSelected);
                                      }}
                                      className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                                    />
                                    <span className="text-sm text-gray-700">{opt}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Pre-order settings */}
                  <div className="border-t border-gray-200 pt-4 mt-4">
                    <div className="flex items-center gap-3 mb-3">
                      <input
                        type="checkbox"
                        id={`preorder-${index}`}
                        checked={variant.isPreOrder}
                        onChange={(e) => updateVariantField(index, 'isPreOrder', e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <label htmlFor={`preorder-${index}`} className="font-medium text-gray-900 cursor-pointer">
                        Pre-Order Enabled
                      </label>
                      <FiCalendar className="w-4 h-4 text-gray-400" />
                    </div>
                    {variant.isPreOrder && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pl-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1.5">Pre-Order Price</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">৳</span>
                            <input
                              type="number"
                              step="0.01"
                              value={variant.preOrderPrice}
                              onChange={(e) => updateVariantField(index, 'preOrderPrice', e.target.value)}
                              className="w-full pl-8 pr-4 py-2.5 border border-gray-200 rounded-sm outline-none text-sm"
                              placeholder="Optional: special pre-order price"
                            />
                          </div>
                          <p className="text-xs text-gray-400 mt-1">Leave empty to use regular price</p>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1.5">Estimated Delivery</label>
                          <input
                            type="text"
                            value={variant.preOrderEstimatedDelivery}
                            onChange={(e) => updateVariantField(index, 'preOrderEstimatedDelivery', e.target.value)}
                            className="w-full px-4 py-2.5 border border-gray-200 rounded-sm outline-none text-sm"
                            placeholder="e.g. 2-3 weeks, Dec 2024"
                          />
                          <p className="text-xs text-gray-400 mt-1">Free text, shown to customers</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addVariant}
                className="flex items-center gap-2 px-6 py-2.5 bg-gray-100 text-gray-700 rounded-sm hover:bg-gray-200 transition-all text-base font-semibold w-full sm:w-auto"
              >
                <FiPlus className="w-4 h-4" /> Add Another Variant
              </button>
            </>
          </div>
        </div>

        {/* Advanced / SEO Section */}
        <div className="bg-white rounded-sm shadow-sm border border-gray-100 p-6 md:p-8">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center justify-between w-full px-6 py-4 text-left text-lg font-semibold text-gray-900"
          >
            <span>Advanced Options (SEO)</span>
            <FiChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
          </button>

          {showAdvanced && (
            <div className="space-y-4 pt-4 border-t border-gray-100">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Meta Title</label>
                  <input
                    type="text"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-sm focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                    placeholder="SEO title"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Meta Description</label>
                  <textarea
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    rows={2}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-sm focus:ring-2 focus:ring-blue-500 outline-none text-sm resize-none"
                    placeholder="Brief description for search engines"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Meta Keywords</label>
                <input
                  type="text"
                  value={metaKeywords}
                  onChange={(e) => setMetaKeywords(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-sm focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                  placeholder="keyword1, keyword2"
                />
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between gap-4 pt-8 border-t border-gray-100">
          <button
            type="button"
            onClick={() => router.push('/dashboard/product')}
            className="flex items-center gap-2 px-8 py-3.5 bg-gray-100 text-gray-700 rounded-sm hover:bg-gray-200 transition-all text-base font-semibold"
          >
            <FiArrowLeft className="w-4 h-4" />
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-10 py-3.5 bg-blue-600 text-white rounded-sm hover:bg-blue-700 disabled:opacity-50 transition-all text-base font-semibold shadow-sm"
          >
            <FiSave className="w-5 h-5" />
            {saving ? 'Creating Product...' : 'Create Product'}
          </button>
        </div>
      </form>
    </div>
  );
}