'use client';

import { useMemo, useState } from 'react';
import type { Column } from '../lib/columnTypes';
import SafeImage from './SafeImage';

interface HomeColumnsArchiveProps {
  columns: Column[];
  eyebrow: string;
  title: string;
  subtitle: string;
  readMoreText: string;
  viewAllText: string;
}

export default function HomeColumnsArchive({
  columns = [],
  eyebrow,
  title,
  subtitle,
  readMoreText,
  viewAllText,
}: HomeColumnsArchiveProps) {
  // 메인페이지 기본 노출: '전체'의 최신 3개가 아닌 '자율신경실조증' 카테고리의 조회수 최다 3개 칼럼을 기본 노출
  const [selectedCategory, setSelectedCategory] = useState<string>('자율신경실조증');

  // Extract available categories from the columns in order
  const categories = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of columns) {
      counts[c.category] = (counts[c.category] || 0) + 1;
    }
    const order = [
      '자율신경실조증',
      '브레인포그',
      '초민감자(HSP)',
      'ADHD',
      '열대사장애',
      '다이어트',
      '위장관',
      '갑상선',
      '통증',
      '정량화뇌파검사',
      '기타',
    ];
    const presentCats = Object.keys(counts);
    presentCats.sort((a, b) => {
      const idxA = order.indexOf(a);
      const idxB = order.indexOf(b);
      return (idxA !== -1 ? idxA : 999) - (idxB !== -1 ? idxB : 999);
    });
    return presentCats.map((cat) => ({
      name: cat,
      count: counts[cat],
    }));
  }, [columns]);

  // Filter columns based on selected category (display up to 3)
  // '자율신경실조증' 카테고리는 조회수(views)가 가장 많은 칼럼 순으로 정렬하여 상위 3개 배치
  const displayedColumns = useMemo(() => {
    if (selectedCategory === '자율신경실조증') {
      const autonomicList = columns
        .filter((c) => c.category === '자율신경실조증')
        .slice()
        .sort(
          (a, b) =>
            (b.views || 0) - (a.views || 0) ||
            (b.uv || 0) - (a.uv || 0) ||
            new Date(b.date).getTime() - new Date(a.date).getTime()
        );
      return autonomicList.slice(0, 3);
    }
    const list =
      selectedCategory === 'all'
        ? columns
        : columns.filter((c) => c.category === selectedCategory);
    return list.slice(0, 3);
  }, [columns, selectedCategory]);

  return (
    <section className="home-columns-section reveal" id="columns">
      <div className="home-columns-header">
        <div className="section-heading split-heading">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2>{title}</h2>
          </div>
          <p>{subtitle}</p>
        </div>

        {/* Category Tabs (사진 속 탭 및 상단 탭 전환 지원) */}
        <div className="home-column-tabs-wrapper" role="tablist" aria-label="칼럼 카테고리 탭">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            className={`home-tab-pill ${selectedCategory === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedCategory('all')}
          >
            전체 ({columns.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.name}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat.name}
              className={`home-tab-pill ${selectedCategory === cat.name ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat.name)}
            >
              {cat.name} ({cat.count})
            </button>
          ))}
        </div>
      </div>

      {/* Columns Grid */}
      <div className="home-columns-grid">
        {displayedColumns.map((col) => (
          <article key={col.id || col.slug} className="home-column-card">
            <a href={`/columns/${col.slug}`} className="home-column-card-link">
              <div className="home-column-thumb-wrap">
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
                    className="home-column-thumb"
                    loading="lazy"
                  />
                )}
                {/* 사진 속 뱃지 탭 클릭 시 해당 카테고리로 즉시 전환 */}
                <button
                  type="button"
                  className="home-column-cat-pill interactive"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedCategory(col.category);
                  }}
                  title={`'${col.category}' 카테고리 칼럼 전환`}
                  aria-label={`${col.category} 카테고리 칼럼 전환`}
                >
                  {col.category}
                </button>
              </div>
              <div className="home-column-content">
                <div className="home-column-meta">
                  <time dateTime={col.date}>{col.date}</time>
                </div>
                <h3 className="home-column-title">{col.title}</h3>
                <p className="column-snippet home-column-summary">{col.snippet || col.summary}</p>
                <div className="home-column-footer">
                  <span className="read-more-text">
                    {readMoreText}
                    <i aria-hidden="true">→</i>
                  </span>
                </div>
              </div>
            </a>
          </article>
        ))}
      </div>

      {/* View All Action */}
      <div className="home-columns-action">
        <a
          href={
            selectedCategory === 'all'
              ? '/columns/'
              : `/columns/?category=${encodeURIComponent(selectedCategory)}`
          }
          className="button button-outline-dark"
        >
          {selectedCategory === 'all'
            ? viewAllText
            : `${selectedCategory} 칼럼 전체 보기`}
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  );
}
