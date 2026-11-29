"use client";

import { useState, useMemo, useEffect } from "react";

interface SubCategoryItem {
  id: string;
  name: string;
  children?: Array<{ id: string; name: string }>;
}

interface CategoryItem {
  id: string;
  name: string;
  image?: string | null;
  badge?: string | null;
  subcategories?: SubCategoryItem[];
}

interface CategoryMegaMenuProps {
  categories: CategoryItem[];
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
  primary = "#0f172a",
}: CategoryMegaMenuProps) {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [tapId, setTapId] = useState<string | null>(null);

  const openId = tapId ?? hoverId;
  const list = categories || [];

  const openCat = useMemo(
    () => list.find((c) => c.id === openId) || null,
    [list, openId]
  );

  const subs = openCat?.subcategories || [];

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setHoverId(null);
        setTapId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const columns = useMemo(() => {
    if (!subs.length) return [];

    const hasNestedGroups = subs.some(
      (s) => Array.isArray(s.children) && s.children.length > 0
    );

    if (hasNestedGroups) {
      return subs.map((group) => ({
        id: group.id,
        title: group.name,
        items: group.children || [],
      }));
    }

    const colCount = Math.min(5, Math.max(1, Math.ceil(subs.length / 6)));
    const chunkSize = Math.ceil(subs.length / colCount);
    const result: Array<{
      id: string;
      title: string | null;
      items: Array<{ id: string; name: string }>;
    }> = [];

    for (let i = 0; i < subs.length; i += chunkSize) {
      result.push({
        id: `col-${i}`,
        title: null,
        items: subs.slice(i, i + chunkSize),
      });
    }

    return result;
  }, [subs]);

  const closeMenu = () => {
    setTapId(null);
    setHoverId(null);
  };

  const handleCategoryClick = (cat: CategoryItem) => {
    const hasSubs =
      Array.isArray(cat.subcategories) && cat.subcategories.length > 0;

    if (hasSubs) {
      setTapId((prev) => (prev === cat.id ? null : cat.id));
    } else {
      closeMenu();
      onSelectCategory(cat.id);
    }
  };

  if (list.length === 0) return null;

  return (
    <div
      className="relative z-30 w-full"
      onMouseLeave={() => {
        setHoverId(null);
        setTapId(null);
      }}
    >
      {/* Top horizontal category bar - Mobile & Desktop */}
      <nav
        aria-label="ক্যাটাগরি"
        className="sticky top-0 z-30 w-full border-b border-slate-200/90 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.04)]"
      >
        <div className="mx-auto flex min-h-[48px] max-w-[1280px] items-center justify-between gap-3 px-3 py-1.5 sm:min-h-[56px] sm:px-6 sm:py-2">
          {/* Horizontal scrollable category list on mobile */}
          <div className="flex w-full items-center gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-auto sm:flex-1 sm:gap-2.5 sm:pb-0">
            {list.map((c) => {
              const hasSubs =
                Array.isArray(c.subcategories) && c.subcategories.length > 0;
              const isOpen = openId === c.id;
              const isSelected = selectedCategory === c.id;

              return (
                <button
                  key={c.id}
                  type="button"
                  onMouseEnter={() => {
                    if (hasSubs) {
                      setHoverId(c.id);
                      setTapId(null);
                    } else {
                      setHoverId(null);
                    }
                  }}
                  onClick={() => handleCategoryClick(c)}
                  aria-current={isSelected ? "true" : undefined}
                  aria-expanded={hasSubs ? isOpen : undefined}
                  className={`group relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12.5px] transition-all duration-200 sm:px-3.5 sm:py-2 sm:text-[14px] ${
                    isOpen
                      ? "border-slate-300 bg-slate-100 font-semibold text-slate-950 shadow-xs"
                      : isSelected
                      ? "border-slate-200 bg-slate-100/90 font-semibold text-slate-950"
                      : "border-slate-200/70 bg-slate-50/70 font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950 sm:border-transparent sm:bg-transparent"
                  }`}
                >
                  {c.image && (
                    <img
                      src={c.image}
                      alt={c.name}
                      loading="lazy"
                      className="h-4 w-4 shrink-0 rounded-full object-cover ring-1 ring-slate-200 transition-transform duration-200 group-hover:scale-110 sm:h-5 sm:w-5"
                    />
                  )}

                  <span>{c.name}</span>

                  {c.badge && (
                    <span
                      className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white"
                      style={{ backgroundColor: primary }}
                    >
                      {c.badge}
                    </span>
                  )}

                  {/* সাব-মেনু আছে কি না তা বোঝানোর স্পষ্ট ইন্ডিকেটর */}
                  {hasSubs && (
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition-transform duration-200 sm:h-4 sm:w-4 ${
                        isOpen
                          ? "rotate-180 bg-slate-800 text-white"
                          : "bg-slate-200/90 text-slate-600 group-hover:bg-slate-300 group-hover:text-slate-900"
                      }`}
                    >
                      <svg
                        className="h-2.5 w-2.5 sm:h-3 sm:w-3"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </span>
                  )}

                  {/* Active / Open bottom accent bar */}
                  <span
                    className={`pointer-events-none absolute inset-x-3 -bottom-[5px] h-[2.5px] rounded-full transition-all duration-200 sm:-bottom-[7px] ${
                      isOpen || isSelected
                        ? "scale-x-100 opacity-100"
                        : "scale-x-0 opacity-0 group-hover:scale-x-75 group-hover:opacity-60"
                    }`}
                    style={{ backgroundColor: primary }}
                  />
                </button>
              );
            })}
          </div>

          {/* Desktop right-side quick button */}
          {openCat && (
            <button
              type="button"
              onClick={() => {
                closeMenu();
                onSelectCategory(openCat.id);
              }}
              className="group hidden shrink-0 items-center gap-1 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-800 sm:inline-flex"
            >
              <span>সব {openCat.name} দেখুন</span>
              <span className="transition-transform duration-200 group-hover:translate-x-0.5">
                →
              </span>
            </button>
          )}
        </div>
      </nav>

      {/* Mega dropdown panel - Mobile & Desktop */}
      {openId && openCat && columns.length > 0 && (
        <div className="absolute inset-x-0 top-full z-40 mx-auto max-w-[1280px] px-2.5 pt-1.5 sm:px-6">
          <div className="max-h-[75vh] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_20px_45px_-12px_rgba(15,23,42,0.2)] sm:max-h-none sm:overflow-hidden">
            {/* Mobile header bar */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-slate-50/95 px-3.5 py-2.5 backdrop-blur-xs sm:hidden">
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-bold text-slate-900">
                  {openCat.name}
                </span>
                <span className="rounded-full bg-[#1d70b8]/12 px-2 py-0.5 text-[10px] font-semibold text-[#1d70b8]">
                  সাব-মেনু ({subs.length})
                </span>
              </div>
              <button
                type="button"
                onClick={closeMenu}
                aria-label="মেনু বন্ধ করুন"
                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-200/70 text-xs font-bold text-slate-700 hover:bg-slate-300"
              >
                ✕
              </button>
            </div>

            <div className="grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0 md:grid-cols-3 lg:grid-cols-5">
              {columns.map((col, idx) => (
                <div
                  key={col.id}
                  className={`p-3.5 sm:p-5 ${
                    idx % 2 === 1 ? "bg-slate-50/50" : "bg-white"
                  }`}
                >
                  {col.title && (
                    <div className="mb-2.5 flex items-center justify-between border-b border-slate-200/80 pb-1.5 sm:mb-3 sm:pb-2">
                      <h3 className="text-[13px] font-bold tracking-tight text-slate-900 sm:text-[14px]">
                        {col.title}
                      </h3>
                      <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                        {col.items.length}
                      </span>
                    </div>
                  )}

                  <ul className="max-h-[240px] space-y-1 overflow-y-auto pr-1 [scrollbar-color:#1d70b8_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#1d70b8] [&::-webkit-scrollbar-track]:bg-transparent">
                    {col.items.map((sc) => {
                      const isSubActive = selectedSubcategory === sc.id;
                      return (
                        <li key={sc.id}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              closeMenu();
                              onSelectSubcategory(openCat.id, sc.id);
                            }}
                            className={`group/item flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13px] leading-snug transition-all duration-150 sm:py-1.5 ${
                              isSubActive
                                ? "bg-[#1d70b8]/10 font-semibold text-[#1d70b8]"
                                : "font-normal text-slate-700 hover:bg-slate-100/90 hover:text-slate-950"
                            }`}
                          >
                            <span className="transition-transform duration-150 group-hover/item:translate-x-1">
                              {sc.name}
                            </span>
                            <span
                              className={`text-xs transition-all duration-150 ${
                                isSubActive
                                  ? "translate-x-0 opacity-100 text-[#1d70b8]"
                                  : "-translate-x-1 opacity-0 text-slate-400 group-hover/item:translate-x-0 group-hover/item:opacity-100"
                              }`}
                            >
                              ›
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>

            {/* Mobile bottom action bar */}
            <div className="sticky bottom-0 flex items-center justify-between border-t border-slate-100 bg-slate-50 px-3.5 py-2.5 sm:hidden">
              <span className="text-xs font-medium text-slate-600">
                {openCat.name}
              </span>
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  onSelectCategory(openCat.id);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#1d70b8] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:opacity-95"
              >
                <span>সব {openCat.name} দেখুন</span>
                <span>→</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}