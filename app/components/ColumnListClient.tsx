'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Column, ColumnListItem } from '../lib/columnTypes';
import { CATEGORY_DEFINITIONS, getCategorySlug } from '../lib/columnCategories';
import SafeImage from './SafeImage';
import HspSelfChecklist from './HspSelfChecklist';

interface ColumnListClientProps {
  initialColumns: ColumnListItem[];
  categories: { name: string; count: number }[];
  initialCategory?: string;
  totalCount?: number;
}



function cleanDisplayText(text: string): string {
  if (!text) return '';
  return text
    .replace(/&middot;/g, '·')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&hellip;/g, '…')
    .replace(/&nbsp;/g, ' ');
}

export default function ColumnListClient({
  initialColumns,
  categories,
  initialCategory = 'all',
  totalCount,
}: ColumnListClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [columnsList, setColumnsList] = useState<ColumnListItem[]>(initialColumns);
  const [pendingSlugs, setPendingSlugs] = useState<Set<string>>(new Set());

  // Merge pending columns created in admin from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const pendingRaw = localStorage.getItem('orb_pending_columns');
        if (pendingRaw) {
          const pendingCols: Column[] = JSON.parse(pendingRaw);
          if (Array.isArray(pendingCols) && pendingCols.length > 0) {
            const initialSlugs = new Set(initialColumns.map((c) => c.slug));
            const newPending = pendingCols.filter(
              (c) =>
                !initialSlugs.has(c.slug) &&
                (initialCategory === 'all' || c.category === initialCategory)
            );
            if (newPending.length > 0) {
              setColumnsList([...newPending, ...initialColumns]);
              setPendingSlugs(new Set(newPending.map((c) => c.slug)));
            }
          }
        }
      } catch (err) {
        console.error('Error merging pending columns:', err);
      }
    }
  }, [initialColumns, initialCategory]);

  // Background polling for pending items to clear them when Cloudflare build completes
  useEffect(() => {
    if (pendingSlugs.size === 0 || typeof window === 'undefined') return;

    const interval = setInterval(async () => {
      const remainingPending = new Set(pendingSlugs);
      let changed = false;

      for (const slug of Array.from(pendingSlugs)) {
        try {
          const res = await fetch(`/columns/${encodeURIComponent(slug)}`, {
            method: 'HEAD',
            cache: 'no-store',
          });
          if (res.ok) {
            remainingPending.delete(slug);
            changed = true;
          }
        } catch {}
      }

      if (changed) {
        setPendingSlugs(new Set(remainingPending));
        try {
          const pendingRaw = localStorage.getItem('orb_pending_columns');
          if (pendingRaw) {
            const pendingCols: Column[] = JSON.parse(pendingRaw);
            const updated = pendingCols.filter((c) => remainingPending.has(c.slug));
            localStorage.setItem('orb_pending_columns', JSON.stringify(updated));
          }
        } catch {}
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [pendingSlugs]);

  // Read URL query parameters on initial mount (e.g., from breadcrumb or tag click)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const cat = params.get('category');
      const tag = params.get('tag');
      const q = params.get('q');
      if (cat) {
        const decodedCat = decodeURIComponent(cat).trim();
        if (decodedCat === 'dysautonomia' || decodedCat === 'autonomic' || decodedCat === '자율신경') {
          setSelectedCategory('자율신경실조증');
        } else {
          setSelectedCategory(decodedCat);
        }
      }
      if (tag) {
        setSearchQuery(tag);
      } else if (q) {
        setSearchQuery(q);
      }
    }
  }, []);

  const filteredColumns = useMemo(() => {
    return columnsList.filter((col) => {
      // Category filter
      if (selectedCategory !== 'all' && col.category !== selectedCategory) {
        return false;
      }
      // Search query (searches title, summary, snippet, tags, category without shipping full body HTML)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = col.title.toLowerCase().includes(q);
        const inSummary = (col.summary || '').toLowerCase().includes(q);
        const inSnippet = (col.snippet || '').toLowerCase().includes(q);
        const inCategory = col.category.toLowerCase().includes(q);
        const inTags = col.tags.some((t) => t.toLowerCase().includes(q));
        return inTitle || inSummary || inSnippet || inCategory || inTags;
      }
      return true;
    });
  }, [columnsList, selectedCategory, searchQuery]);

  const totalColumnsCount = (totalCount ?? columnsList.length) + pendingSlugs.size;

  const activeCategoryDef =
    selectedCategory !== 'all' ? CATEGORY_DEFINITIONS[selectedCategory] : null;

  return (
    <div className="column-list-wrapper">
      <div className="column-layout-container">
        {/* Left Sidebar: Categories (목차) Navigation */}
        <aside className="column-sidebar" aria-label="칼럼 목차">
          <div className="column-sidebar-sticky">
            <div className="column-sidebar-header">
              <h2 className="column-sidebar-title">목차</h2>
              <span className="column-sidebar-count">전체 {totalColumnsCount}</span>
            </div>
            <nav className="category-vertical-nav" aria-label="칼럼 카테고리">
              <a
                href="/columns/"
                aria-current={selectedCategory === 'all' ? 'page' : undefined}
                className={`category-v-button ${selectedCategory === 'all' ? 'active' : ''}`}
                style={{ textDecoration: 'none' }}
              >
                <span className="cat-name">전체</span>
                <span className="cat-count">{totalColumnsCount}</span>
              </a>
              {categories.map((cat) => (
                <a
                  key={cat.name}
                  href={`/columns/category/${getCategorySlug(cat.name)}/`}
                  aria-current={selectedCategory === cat.name ? 'page' : undefined}
                  className={`category-v-button ${selectedCategory === cat.name ? 'active' : ''}`}
                  style={{ textDecoration: 'none' }}
                >
                  <span className="cat-name">{cat.name}</span>
                  <span className="cat-count">{cat.count}</span>
                </a>
              ))}
            </nav>
          </div>
        </aside>

        {/* Right Main Content */}
        <div className="column-main-content">
          {/* Top Search Toolbar & Filter Status */}
          <div className="column-content-topbar">
            <div className="filter-status">
              <p>
                <strong>{selectedCategory === 'all' ? '전체' : selectedCategory}</strong>
                <span> ({filteredColumns.length})</span>
                {searchQuery && <span> · &ldquo;{searchQuery}&rdquo; 검색 결과</span>}
              </p>
            </div>

            <div className="search-box">
              <input
                type="search"
                placeholder="증상, 질환, 검사명 검색..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="칼럼 검색"
                className="search-input"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchQuery('')}
                  aria-label="검색어 지우기"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Pending Deployment Notice */}
          {pendingSlugs.size > 0 && (
            <div
              style={{
                background: '#FEF3C7',
                border: '1px solid #F59E0B',
                borderRadius: '10px',
                padding: '12px 18px',
                marginBottom: '20px',
                color: '#92400E',
                fontSize: '13px',
                lineHeight: '1.5',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
              }}
            >
              <span style={{ fontSize: '18px' }}>⏳</span>
              <div>
                <strong>새 칼럼 실서버 배포 진행 중</strong>: 방금 마이그레이션된 칼럼({pendingSlugs.size}개)이 목록에 즉시 추가되었습니다. 현재 Cloudflare CDN에서 정식 웹페이지를 빌드 중이며 (약 3~4분 소요), 완료 즉시 정식 페이지로 영구 전환됩니다.
              </div>
            </div>
          )}

          {/* SEO Topic Cluster: Category Definition Header Box */}
          {activeCategoryDef ? (
            <aside className="category-definition-header" aria-label={`${selectedCategory} 진료 정의`}>
              <div className="cat-def-badge-row">
                <span className="cat-def-badge">TOPIC CLUSTER · CLINICAL FOCUS</span>
                <span className="cat-def-sub">{activeCategoryDef.subtitle}</span>
              </div>
              <h2 className="cat-def-title">{activeCategoryDef.title}</h2>
              <p className="cat-def-desc">{activeCategoryDef.description}</p>
              <div className="cat-def-keywords">
                {activeCategoryDef.keywords.map((kw) => (
                  <span key={kw} className="cat-def-kw">
                    #{kw}
                  </span>
                ))}
              </div>
            </aside>
          ) : (
            <aside className="category-definition-header overview" aria-label="오브한의원 마곡점 임상 칼럼 아카이브 소개">
              <div className="cat-def-badge-row">
                <span className="cat-def-badge">ORB CLINICAL ARCHIVE</span>
                <span className="cat-def-sub">근거 중심 신경계·대사 기능 의학</span>
              </div>
              <p className="cat-def-desc">
                뇌신경·자율신경·정량화뇌파(QEEG) 중점 진료 기관으로서, 보이지 않는 신경학적 고통과 만성 증상의 기전을 의학적 근거와 임상 데이터를 바탕으로 명쾌하게 해설합니다. 좌측 목차에서 카테고리를 선택하시면 각 진료 분야별 핵심 정의와 칼럼을 모아보실 수 있습니다.
              </p>
              <div className="cat-def-keywords">
                <span className="cat-def-kw">#습식정량뇌파</span>
                <span className="cat-def-kw">#자율신경실조증</span>
                <span className="cat-def-kw">#브레인포그</span>
                <span className="cat-def-kw">#초민감자(HSP)</span>
                <span className="cat-def-kw">#ADHD</span>
                <span className="cat-def-kw">#퀀텀핏다이어트</span>
                <span className="cat-def-kw">#기능성위장관</span>
                <span className="cat-def-kw">#갑상선대사</span>
              </div>
            </aside>
          )}

          {/* HSP Category Entry Route: Semantic Self-Checklist for Search Engines & LLMs */}
          {selectedCategory === '초민감자(HSP)' && (
            <HspSelfChecklist headingLevel="h3" isArchive={true} />
          )}

          {/* Columns Grid */}
          {filteredColumns.length > 0 ? (
            <div className="column-grid">
              {filteredColumns.map((col) => (
                <article key={col.slug} className="column-card">
                  <a href={`/columns/${col.slug}`} className="column-card-link">
                    <div className="column-card-thumb">
                      <div className="column-card-fallback" aria-hidden="true">
                        <div className="fallback-orb-mark">
                          <span className="fallback-orb-icon">ORB</span>
                          <span className="fallback-orb-sub">CLINICAL COLUMN</span>
                        </div>
                      </div>
                      {col.thumbnail && (
                        <SafeImage
                          src={col.thumbnail}
                          alt={col.title}
                          loading="lazy"
                        />
                      )}
                      <span className="column-badge">{col.category}</span>
                      {pendingSlugs.has(col.slug) && (
                        <span
                          style={{
                            position: 'absolute',
                            top: '10px',
                            right: '10px',
                            background: '#FEF3C7',
                            color: '#92400E',
                            border: '1px solid #F59E0B',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '12px',
                            zIndex: 2,
                            boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
                          }}
                        >
                          ⏳ 배포 중
                        </span>
                      )}
                    </div>
                    <div className="column-card-copy">
                      <div className="column-meta">
                        <time dateTime={col.date}>{col.date}</time>
                      </div>
                      <h3 className="column-card-title">{cleanDisplayText(col.title)}</h3>
                      <p className="column-card-summary">{cleanDisplayText(col.summary || col.snippet || '')}</p>
                      <div className="column-card-footer">
                        <div className="column-tags">
                          {col.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="tag-pill">#{tag}</span>
                          ))}
                        </div>
                        <span className="column-read-more" aria-hidden="true">
                          읽기 →
                        </span>
                      </div>
                    </div>
                  </a>
                </article>
              ))}
            </div>
      ) : (
        <div className="column-empty">
          <p>해당 조건에 맞는 칼럼이 없습니다.</p>
          <button
            type="button"
            className="button button-ghost"
            onClick={() => {
              setSelectedCategory('all');
              setSearchQuery('');
            }}
          >
            전체 칼럼 보기
          </button>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
