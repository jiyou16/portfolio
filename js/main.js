// ===== 설정값 (README에 명시) =====
const GITHUB_USER = 'jiyou16';
const SCROLL_TOP_THRESHOLD = 300; // 스크롤 탑 버튼 노출 기준(px)
const NAV_SCROLL_THRESHOLD = 60;  // 네비게이션 배경 변경 기준(px)
const REVEAL_THRESHOLD = 0.2;     // Intersection Observer 임계값

// ===== DOM 선택 =====
const root = document.documentElement;
const header = document.querySelector('.header');
const navMenu = document.querySelector('.nav__menu');
const hamburger = document.querySelector('.hamburger');
const themeToggle = document.querySelector('.theme-toggle');
const scrollTopBtn = document.querySelector('.scroll-top');
const projectsEl = document.querySelector('.projects');
const filtersEl = document.querySelector('.filters');
const form = document.querySelector('.form');
const successEl = document.querySelector('.form__success');

// 사용자 데이터를 innerHTML에 넣기 전 이스케이프 (XSS 방지)
const escapeHTML = (str) =>
  String(str).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

/* =========================================================
   흐름 1. 다크 모드: 클릭 → theme 상태 변경 → data-theme 속성 → 전체 스타일
   ========================================================= */
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
let theme = localStorage.getItem('theme') ?? (prefersDark ? 'dark' : 'light');

const renderTheme = () => {
  root.setAttribute('data-theme', theme);
  themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
  themeToggle.setAttribute('aria-label', theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
};

themeToggle.addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', theme);
  renderTheme();
});
renderTheme();

/* =========================================================
   햄버거 메뉴 & 부드러운 스크롤
   ========================================================= */
const setMenuOpen = (open) => {
  navMenu.classList.toggle('active', open);
  hamburger.classList.toggle('active', open);
  hamburger.setAttribute('aria-expanded', String(open));
  hamburger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
};

hamburger.addEventListener('click', () => setMenuOpen(!navMenu.classList.contains('active')));

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth' });
    setMenuOpen(false);
  });
});

/* =========================================================
   스크롤: 네비 배경 변경 + 스크롤 탑 버튼
   ========================================================= */
const onScroll = () => {
  const { scrollY } = window;
  header.classList.toggle('scrolled', scrollY > NAV_SCROLL_THRESHOLD);
  scrollTopBtn.classList.toggle('visible', scrollY > SCROLL_TOP_THRESHOLD);
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* =========================================================
   스크롤 애니메이션 (Intersection Observer)
   ========================================================= */
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.add('visible');
      observer.unobserve(target); // 한 번 나타나면 관찰 종료
    });
  },
  { threshold: REVEAL_THRESHOLD }
);
const observeReveals = (scope = document) => scope.querySelectorAll('.reveal:not(.visible)').forEach((el) => observer.observe(el));
observeReveals();

/* =========================================================
   흐름 2 & 4. Projects: API 호출 / 필터 클릭 → 상태 변경 → 렌더링
   ========================================================= */
const projectState = {
  status: 'loading', // 'loading' | 'success' | 'error'
  repos: [],
  filter: 'All',
};

const setProjectState = (patch) => {
  Object.assign(projectState, patch);
  renderProjects();
};

const createCard = ({ name, description, html_url, language, stargazers_count }) => `
  <article class="card reveal">
    <h3 class="card__title">${escapeHTML(name)}</h3>
    <p class="card__desc">${escapeHTML(description ?? '설명이 없습니다.')}</p>
    <div class="card__meta">
      <span>💻 ${escapeHTML(language ?? 'N/A')}</span>
      <span>⭐ ${stargazers_count}</span>
    </div>
    <a class="card__link" href="${escapeHTML(html_url)}" target="_blank" rel="noopener">GitHub에서 보기 →</a>
  </article>`;

const renderFilters = () => {
  const { repos, filter, status } = projectState;
  if (status !== 'success' || repos.length === 0) {
    filtersEl.innerHTML = '';
    return;
  }
  const languages = ['All', ...new Set(repos.map(({ language }) => language).filter(Boolean))];
  filtersEl.innerHTML = languages
    .map((lang) => `<button type="button" class="filter-btn${lang === filter ? ' active' : ''}" data-lang="${escapeHTML(lang)}" aria-pressed="${lang === filter}">${escapeHTML(lang)}</button>`)
    .join('');
};

const renderProjects = () => {
  const { status, repos, filter } = projectState;
  renderFilters();

  if (status === 'loading') {
    projectsEl.innerHTML = '<div class="status"><div class="spinner"></div><p>로딩 중...</p></div>';
    return;
  }
  if (status === 'error') {
    projectsEl.innerHTML = `
      <div class="status">
        <p>프로젝트를 불러올 수 없습니다.</p>
        <button type="button" class="btn btn--outline retry-btn">다시 시도</button>
      </div>`;
    return;
  }

  const visible = filter === 'All' ? repos : repos.filter(({ language }) => language === filter);
  if (visible.length === 0) {
    projectsEl.innerHTML = '<div class="status"><p>표시할 프로젝트가 없습니다.</p></div>';
    return;
  }
  projectsEl.innerHTML = visible.map(createCard).join('');
  observeReveals(projectsEl);
};

const fetchRepos = async () => {
  setProjectState({ status: 'loading' });
  try {
    const res = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=100`);
    if (!res.ok) throw new Error(`GitHub API 오류: ${res.status}`);
    const data = await res.json();
    const repos = data.filter(({ fork }) => !fork); // 포크한 저장소는 제외
    setProjectState({ status: 'success', repos, filter: 'All' });
  } catch (error) {
    console.error(error);
    setProjectState({ status: 'error' });
  }
};

// 동적으로 생기는 버튼은 부모에 한 번만 리스너를 건다 (이벤트 위임)
filtersEl.addEventListener('click', (event) => {
  const btn = event.target.closest('.filter-btn');
  if (btn) setProjectState({ filter: btn.dataset.lang });
});
projectsEl.addEventListener('click', (event) => {
  if (event.target.closest('.retry-btn')) fetchRepos();
});

fetchRepos();

/* =========================================================
   흐름 3. 폼: 입력 → 유효성 상태 변경 → 에러 메시지 표시/숨김
   ========================================================= */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validators = {
  name: (value) => (value ? '' : '이름을 입력해 주세요.'),
  email: (value) => {
    if (!value) return '이메일을 입력해 주세요.';
    return EMAIL_RE.test(value) ? '' : '올바른 이메일 형식이 아닙니다. (예: name@example.com)';
  },
  message: (value) => (value ? '' : '메시지를 입력해 주세요.'),
};

const validateField = (field) => {
  const error = validators[field.name](field.value.trim());
  const errorEl = document.querySelector(`#${field.id}-error`);
  errorEl.textContent = error;
  field.classList.toggle('invalid', Boolean(error));
  field.setAttribute('aria-invalid', String(Boolean(error)));
  field.setAttribute('aria-describedby', errorEl.id);
  return !error;
};

const fields = form.querySelectorAll('input, textarea');

fields.forEach((field) => {
  field.addEventListener('input', () => {
    successEl.textContent = '';
    validateField(field);
  });
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  // every 대신 map을 써서 모든 필드의 에러를 한 번에 보여준다
  const results = [...fields].map(validateField);
  if (results.includes(false)) {
    form.querySelector('.invalid').focus();
    return;
  }
  const { value: name } = form.elements.name;
  successEl.textContent = `${name.trim()}님, 입력 내용이 확인되었습니다. 감사합니다!`;
  form.reset();
  fields.forEach((field) => field.classList.remove('invalid'));
});

/* =========================================================
   보너스: Hero 타이핑 효과
   ========================================================= */
const typingEl = document.querySelector('.typing');
const words = ['프론트엔드 개발자', '꾸준히 배우는 개발자', '문제를 쪼개는 개발자'];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduceMotion) {
  let wordIndex = 0;
  let charIndex = 0;
  let deleting = false;

  const type = () => {
    const word = words[wordIndex];
    charIndex += deleting ? -1 : 1;
    typingEl.textContent = word.slice(0, charIndex);

    let delay = deleting ? 60 : 120;
    if (!deleting && charIndex === word.length) {
      deleting = true;
      delay = 1500;
    } else if (deleting && charIndex === 0) {
      deleting = false;
      wordIndex = (wordIndex + 1) % words.length;
      delay = 400;
    }
    setTimeout(type, delay);
  };
  typingEl.textContent = '';
  type();
}
