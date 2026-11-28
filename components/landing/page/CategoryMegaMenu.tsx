"use client";

import { useState } from "react";

interface CategoryMegaMenuProps {
  categories: Array<{
    id: string;
    name: string;
    image?: string | null;
    subcategories?: Array<{ id: string; name: string }>;
  }>;
  selectedCategory: string | null;
  selectedSubcategory: string | null;
  onSelectCategory: (id: string) => void;
  onSelectSubcategory: (catId: string, subId: string) => void;
  primary?: string;
}

export default function CategoryMegaMenu({
  categories,
  selectedCategory,
  selectedSubcategory,
  onSelectCategory,
  onSelectSubcategory,
  primary = "#da240c",
}: CategoryMegaMenuProps) {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [tapId, setTapId] = useState<string | null>(null);
  const openId = tapId ?? hoverId;
  const list = categories || [];
  if (list.length === 0) return null;

  const openCat = list.find((c) => c.id === openId);
  const subs = openCat?.subcategories || [];

  const handleCategoryClick = (c: { id: string; subcategories?: { id: string; name: string }[] }) => {
    const hasSubs = Array.isArray(c.subcategories) && c.subcategories.length > 0;
    if (hasSubs) {
      setTapId((prev) => (prev === c.id ? null : c.id));
    } else {
      setTapId(null);
      setHoverId(null);
      onSelectCategory(c.id);
    }
  };

  return (
    <div
      className="relative w-full max-w-[1280px] mx-auto"
      onMouseLeave={() => {
        setHoverId(null);
        setTapId(null);
      }}
    >
      {/* Horizontal category strip */}
      <nav aria-label="ক্যাটাগরি" className="border-b border-[#e7e8ec] bg-white sticky top-0 z-20">
        <div className="flex h-12 items-center gap-2 overflow-x-auto whitespace-nowrap px-3 text-[13px] font-semibold scrollbar-hide sm:h-14 sm:gap-3 sm:px-5 sm:text-[15px] md:gap-4">
          {list.map((c) => {
            const active = selectedCategory === c.id || openId === c.id;
            const hasSubs = Array.isArray(c.subcategories) && c.subcategories.length > 0;
            return (
              <button
                key={c.id}
                type="button"
                onMouseEnter={() => hasSubs && (setHoverId(c.id), setTapId(null))}
                onClick={() => handleCategoryClick(c)}
                aria-current={selectedCategory === c.id ? "true" : undefined}
                aria-expanded={hasSubs ? openId === c.id : undefined}
                className={`relative flex h-8 flex-shrink-0 items-center gap-1.5 rounded-lg px-2.5 transition-all duration-200 first:ml-auto last:mr-auto active:scale-95 sm:h-10 sm:gap-2 sm:px-4 ${
                  active
                    ? "border border-red-500 bg-red-50/60 text-red-600 shadow-sm"
                    : "border border-transparent text-orange-600 hover:border-orange-500 hover:bg-orange-50/40"
                }`}
              >
                {c.image && (
                  <img
                    src={c.image}
                    alt={c.name}
                    loading="lazy"
                    className="h-5 w-5 flex-shrink-0 rounded-full object-cover sm:h-6 sm:w-6"
                  />
                )}
                <span className="text-[13px] sm:text-[15px]">{c.name}</span>
                {hasSubs && (
                  <svg
                    width="10" height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`flex-shrink-0 transition-transform duration-200 ${openId === c.id ? "rotate-180" : ""}`}
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Tap/hover subcategory dropdown panel */}
      {openId && openCat && subs.length > 0 && (
        <div className="mt-0.5">
          <div className="overflow-hidden rounded-xl border border-[#e7e8ec] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#f0f1f4] bg-[#fafafa] px-3 py-2 sm:px-4 sm:py-2.5">
              <div className="flex items-center gap-2">
                {openCat.image && (
                  <img
                    src={openCat.image}
                    alt={openCat.name}
                    className="h-5 w-5 rounded-full object-cover sm:h-6 sm:w-6"
                  />
                )}
                <span className="text-[11px] font-bold sm:text-[12px]" style={{ color: primary }}>
                  {openCat.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSelectCategory(openCat.id)}
                className="text-[11px] font-semibold text-orange-600 hover:underline sm:text-[12px]"
              >
                সব দেখুন
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 px-3 py-3 sm:grid-cols-3 sm:px-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {subs.map((sc) => {
                const active = selectedSubcategory === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setTapId(null);
                      setHoverId(null);
                      onSelectSubcategory(openCat.id, sc.id);
                    }}
                    className={`flex min-h-[36px] items-center justify-center rounded-full border px-2.5 py-1.5 text-center text-[11px] font-semibold transition-all line-clamp-2 sm:min-h-[40px] sm:text-[12px] ${
                      active
                        ? "border-red-500 bg-red-50 text-red-600 shadow-sm"
                        : "border-[#e7e8ec] bg-white text-[#4b5058] hover:border-orange-400 hover:bg-orange-50/40"
                    }`}
                  >
                    {sc.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
