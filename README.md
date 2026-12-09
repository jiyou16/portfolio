# 김지유 포트폴리오

외부 라이브러리 없이 **순수 HTML / CSS / JavaScript**로 만든 반응형 포트폴리오 웹사이트입니다.
GitHub API로 내 저장소를 불러와 Projects 섹션에 동적으로 렌더링합니다.

- **배포 URL**: https://jiyou16.github.io/portfolio/ <!-- 저장소 이름에 맞게 수정 -->

## 스크린샷

| 데스크톱 (라이트) | 데스크톱 (다크) | 모바일 |
|---|---|---|
| ![데스크톱 라이트](images/screenshot-desktop.png) | ![데스크톱 다크](images/screenshot-dark.png) | ![모바일](images/screenshot-mobile.png) |

## 사용 기술

- HTML5 (시맨틱 마크업: `header`, `nav`, `main`, `section`, `article`, `footer`)
- CSS3 (CSS 변수, Flexbox, Grid, 미디어 쿼리, 모바일 퍼스트)
- JavaScript ES6+ (화살표 함수, 템플릿 리터럴, 구조분해 할당, `map`/`filter`/`forEach`, `fetch` + `async/await`)
- GitHub REST API, Intersection Observer, localStorage
- 배포: GitHub Pages

## 폴더 구조

```
├── index.html
├── css/style.css
├── js/main.js
└── images/
```

## 주요 기능

| 기능 | 설명 |
|---|---|
| 반응형 | 모바일 퍼스트. 브레이크포인트 **768px**(태블릿), **1024px**(데스크톱) |
| 햄버거 메뉴 | 768px 미만에서 메뉴가 숨겨지고 햄버거 버튼 클릭 시 `classList.toggle('active')`로 열림/닫힘 |
| 부드러운 스크롤 | 앵커 클릭 시 `preventDefault()` 후 `scrollIntoView({ behavior: 'smooth' })` |
| 스크롤 탑 버튼 | 스크롤 **300px** 초과 시 표시, 클릭 시 맨 위로 이동 |
| 네비게이션 스타일 | 스크롤 **60px** 초과 시 배경색/그림자 적용 |
| 다크 모드 | `[data-theme="dark"]` CSS 변수 교체. 설정은 localStorage에 저장되어 새로고침 후에도 유지 (저장값이 없으면 OS 설정을 따름) |
| 스크롤 애니메이션 | Intersection Observer, **threshold 0.2** |
| GitHub API | `https://api.github.com/users/jiyou16/repos` — 로딩(스피너) / 성공(카드) / 에러(메시지 + 재시도) / 빈 상태 표시. 포크 저장소는 제외 |
| 언어 필터 (보너스) | 저장소 언어 목록으로 버튼 생성, `filter()`로 목록 변경 |
| 타이핑 효과 (보너스) | Hero 문구가 한 글자씩 입력/삭제 |
| 폼 검증 | 이름/이메일/메시지 필수, 이메일 형식 검사, 필드 아래 에러 메시지, 제출 시 `preventDefault()` 후 성공 메시지 |

기준값은 `js/main.js` 상단 상수(`SCROLL_TOP_THRESHOLD`, `NAV_SCROLL_THRESHOLD`, `REVEAL_THRESHOLD`)에서 바꿀 수 있습니다.

## 상태 → 렌더링 흐름

1. **다크 모드**: 토글 클릭 → `theme` 상태 변경 + localStorage 저장 → `renderTheme()`가 `data-theme` 속성 변경 → 전체 색상 변경
2. **프로젝트 API**: `fetchRepos()` → `projectState.status`가 `loading` → `success`/`error`로 변경 → `renderProjects()`가 스피너/카드/에러 화면 렌더링
3. **폼**: `input` 이벤트 → `validateField()`가 유효성 판단 → 에러 메시지 표시/숨김 + `.invalid` 클래스 토글
4. **필터**: 필터 버튼 클릭 → `projectState.filter` 변경 → `renderProjects()`가 해당 언어 카드만 렌더링

모든 화면 변경은 "상태를 바꾸고 → render 함수를 호출"하는 한 가지 방식으로만 일어납니다. React의 `setState → 리렌더링`과 같은 구조입니다.

## 설계 메모

- **시맨틱 태그**: 화면 영역의 의미(머리말/탐색/본문/구획/독립 콘텐츠/꼬리말)에 맞춰 태그를 골라 스크린 리더와 검색엔진이 구조를 이해하도록 했습니다. 각 프로젝트 카드는 그 자체로 독립적인 콘텐츠이므로 `article`입니다.
- **Flexbox vs Grid**: 한 방향 정렬(네비게이션 로고↔메뉴, 버튼 묶음)은 Flexbox, 행과 열을 함께 다루는 카드 목록은 Grid(`repeat(auto-fit, minmax(260px, 1fr))`)를 사용했습니다.
- **이벤트 위임**: 필터 버튼과 재시도 버튼은 렌더링할 때마다 새로 생기므로, 부모 요소에 리스너를 한 번만 걸었습니다.
- **보안**: API 데이터를 `innerHTML`에 넣기 전에 이스케이프합니다.

## 로컬 실행

VS Code에서 폴더를 열고 **Live Server** 확장으로 `index.html`을 실행합니다.
