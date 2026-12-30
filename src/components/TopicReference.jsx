import { useMemo, useRef, useState } from 'react';
import { useProgress } from '../store/ProgressContext.jsx';
import { TOPIC_REFERENCE } from '../data/reference.js';
import { useI18n } from '../i18n.js';
import Icon from './Icon.jsx';
import DropdownSelect from './DropdownSelect.jsx';

const LEVELS = [
  { value: 'Начальный', label: 'Beginner' },
  { value: 'Средний', label: 'Intermediate' },
  { value: 'Продвинутый', label: 'Advanced' },
];
const TOKEN_PATTERN = /(<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|<\/?[A-Za-z][^>]*>|#[\da-fA-F]{3,8}\b|\b(?:const|let|var|function|return|if|else|for|of|in|while|class|new|throw|try|catch|finally|async|await|import|from|export|default|extends|this|typeof|instanceof|true|false|null|undefined|NaN|display|flex|grid|color|background|margin|padding|border|width|height|position|transform|transition|animation|gap|font-family|font-size|@media)\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|ms|s|fr)?\b)/g;

function HighlightedCode({ code }) {
  const parts = code.split(TOKEN_PATTERN);
  return parts.map((part, index) => {
    if (!part) return null;
    let className = '';
    if (/^(<!--|\/\*|\/\/)/.test(part)) className = 'syntax-comment';
    else if (/^(["'`])/.test(part)) className = 'syntax-string';
    else if (/^<\/?[A-Za-z]/.test(part)) className = 'syntax-tag';
    else if (/^#[\da-fA-F]{3,8}$/.test(part)) className = 'syntax-color';
    else if (/^(?:const|let|var|function|return|if|else|for|of|in|while|class|new|throw|try|catch|finally|async|await|import|from|export|default|extends|this|typeof|instanceof|true|false|null|undefined|NaN)$/.test(part)) className = 'syntax-keyword';
    else if (/^\d/.test(part)) className = 'syntax-number';
    else if (/^(?:display|flex|grid|color|background|margin|padding|border|width|height|position|transform|transition|animation|gap|font-family|font-size|@media)$/.test(part)) className = 'syntax-property';
    return className
      ? <span className={className} key={index}>{part}</span>
      : <span key={index}>{part}</span>;
  });
}

export default function TopicReference({ courseId }) {
  const topics = TOPIC_REFERENCE[courseId] || [];
  const { state, toggleReferenceFavorite, completeReference } = useProgress();
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [copyMessage, setCopyMessage] = useState('');
  const categoryNavRef = useRef(null);
  const categoryPointerX = useRef(null);
  const favorites = state.reference.favorites;
  const completed = state.reference.completed;
  const favoriteCount = topics.filter((item) => favorites[item.id]).length;
  const courseName = courseId === 'js' ? 'JavaScript' : courseId.toUpperCase();
  const categories = useMemo(() => [...new Set(topics.map((item) => item.category))], [topics]);
  const categoryOptions = [
    { value: '', label: t('All categories') },
    ...categories.map((item) => ({ value: item, label: item })),
  ];
  const levelOptions = [
    { value: '', label: t('All levels') },
    ...LEVELS.map((item) => ({ value: item.value, label: t(item.label) })),
  ];
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredTopics = useMemo(() => topics.filter((item) => {
    const matchesSearch = !normalizedQuery || [
      item.title, item.category, item.subcategory, item.summary, item.details, item.keywords, item.code,
    ].join(' ').toLocaleLowerCase().includes(normalizedQuery);
    return matchesSearch
      && (!category || item.category === category)
      && (!level || item.level === level)
      && (!favoritesOnly || !!favorites[item.id]);
  }), [topics, normalizedQuery, category, level, favoritesOnly, favorites]);
  const completedCount = topics.filter((item) => completed[item.id]).length;
  const percent = topics.length ? Math.round((completedCount / topics.length) * 100) : 0;

  const copyCode = async (item) => {
    try {
      await navigator.clipboard.writeText(item.code);
      setCopyMessage(t('Copied'));
    } catch {
      setCopyMessage(t('Copy failed. Check clipboard permissions.'));
    }
    window.setTimeout(() => setCopyMessage(''), 2200);
  };

  const clearFilters = () => {
    setQuery('');
    setCategory('');
    setLevel('');
    setFavoritesOnly(false);
  };

  const scrollCategoriesWithPointer = (event) => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const nav = categoryNavRef.current;
    if (nav && categoryPointerX.current !== null) {
      nav.scrollLeft -= event.clientX - categoryPointerX.current;
    }
    categoryPointerX.current = event.clientX;
  };

  return (
    <section className="topic-reference" aria-labelledby={`reference-title-${courseId}`}>
      <div className="topic-reference-heading">
        <div>
          <span className="eyebrow">{t('Study guide')}</span>
          <h2 id={`reference-title-${courseId}`}>{t('Reference catalog')}: {courseName}</h2>
          <p className="muted">{t('Browse the reference inside this course lesson. Search terms, filter topics, save favorites, and track what you have learned.')}</p>
        </div>
        <div className="reference-progress" aria-label={t('{completed} of {total} topics completed', { completed: completedCount, total: topics.length })}>
          <strong>{percent}%</strong>
          <span>{t('{completed} of {total} learned', { completed: completedCount, total: topics.length })}</span>
          <div className="reference-progress-track"><span style={{ width: `${percent}%` }} /></div>
        </div>
      </div>

      <div className="reference-controls">
        <label className="reference-search">
          <Icon name="search" size={18} />
          <input
            type="search"
            className="input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('Search all topics, properties, tags, or methods')}
            aria-label={t('Search all topics')}
          />
        </label>
        <DropdownSelect
          id={`category-${courseId}`}
          label={t('Category')}
          value={category}
          options={categoryOptions}
          onChange={setCategory}
        />
        <DropdownSelect
          id={`difficulty-${courseId}`}
          label={t('Difficulty')}
          value={level}
          options={levelOptions}
          onChange={setLevel}
        />
        <button
          className={`btn btn-ghost reference-favorites ${favoritesOnly ? 'active' : ''}`}
          type="button"
          aria-pressed={favoritesOnly}
          onClick={() => setFavoritesOnly((value) => !value)}
        >
          <Icon name="star" size={16} /> {t('Favorites')} ({favoriteCount})
        </button>
      </div>

      <nav
        className="reference-categories"
        aria-label={t('Reference categories')}
        ref={categoryNavRef}
        onMouseMove={scrollCategoriesWithPointer}
        onMouseLeave={() => { categoryPointerX.current = null; }}
      >
        <button className={`reference-category ${!category ? 'active' : ''}`} type="button" onClick={() => setCategory('')}>
          {t('All categories')}
        </button>
        {categories.map((item) => (
          <button
            className={`reference-category ${category === item ? 'active' : ''}`}
            key={item}
            type="button"
            onClick={() => setCategory(category === item ? '' : item)}
          >
            {item}
          </button>
        ))}
      </nav>

      <div className="reference-results" aria-live="polite">
        {t('{shown} of {total} topics', { shown: filteredTopics.length, total: topics.length })}
      </div>

      {filteredTopics.length ? (
        <div className="reference-topic-list">
          {filteredTopics.map((item) => {
            const isOpen = openId === item.id;
            const isFavorite = !!favorites[item.id];
            const isCompleted = !!completed[item.id];
            return (
              <article className={`card reference-topic ${isCompleted ? 'learned' : ''}`} key={item.id}>
                <div className="reference-topic-header">
                  <div className="reference-topic-meta">
                    <span className="reference-category-label">{item.category}</span>
                    <span>{item.subcategory}</span>
                    <span className={`reference-level level-${item.level === 'Начальный' ? 'beginner' : item.level === 'Средний' ? 'intermediate' : 'advanced'}`}>
                      {t(LEVELS.find((option) => option.value === item.level).label)}
                    </span>
                  </div>
                  <button
                    className={`icon-btn reference-favorite ${isFavorite ? 'selected' : ''}`}
                    type="button"
                    aria-label={`${isFavorite ? t('Remove from favorites') : t('Add to favorites')}: ${item.title}`}
                    aria-pressed={isFavorite}
                    onClick={() => toggleReferenceFavorite(item.id)}
                  >
                    <Icon name="star" size={18} />
                  </button>
                </div>
                <h3>{item.title}</h3>
                <p className="reference-summary">{item.summary}</p>
                <button
                  type="button"
                  className="reference-details-toggle"
                  aria-expanded={isOpen}
                  onClick={() => { setOpenId(isOpen ? null : item.id); setCopyMessage(''); }}
                >
                  {isOpen ? t('Hide details') : t('Open detailed description')}
                  <Icon name="chevron" size={16} />
                </button>
                {isOpen && (
                  <div className="reference-details">
                    <p>{item.details}</p>
                    <div className="code-block reference-code-block">
                      <div className="code-top">
                        <span>{t('Code example')}</span>
                        <button className="btn btn-ghost btn-sm" type="button" onClick={() => copyCode(item)}>
                          <Icon name="copy" size={15} /> {t('Copy code')}
                        </button>
                      </div>
                      <pre><code><HighlightedCode code={item.code} /></code></pre>
                    </div>
                    {copyMessage && <p className="reference-copy-message" role="status">{copyMessage}</p>}
                    <button
                      type="button"
                      className={`btn ${isCompleted ? 'btn-ghost' : 'btn-primary'} btn-sm reference-complete`}
                      aria-pressed={isCompleted}
                      onClick={() => completeReference(item.id, !isCompleted)}
                    >
                      <Icon name={isCompleted ? 'check' : 'book'} size={16} />
                      {isCompleted ? t('Mark as not learned') : t('Mark as learned')}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="card reference-empty">
          <Icon name="search" size={24} />
          <strong>{t('No topics found')}</strong>
          <span className="muted">{t('Try another search or clear the selected filters.')}</span>
          <button className="btn btn-ghost btn-sm" type="button" onClick={clearFilters}>{t('Clear filters')}</button>
        </div>
      )}
    </section>
  );
}
