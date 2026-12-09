<div align="center">
  <img src="public/logo.png" alt="Coming" width="180" />

  <br />
  <br />

  **Jpop 아티스트 내한 공연 정보 통합 플랫폼**

  공연·아티스트·음반 정보와 커뮤니티를 보여 주는 웹 클라이언트 (React SPA)

  <br />

  [![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
  [![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
  [![React Query](https://img.shields.io/badge/React_Query-v5-FF4154?style=flat-square&logo=reactquery&logoColor=white)](https://tanstack.com/query)
  [![Zustand](https://img.shields.io/badge/Zustand-v5-433E38?style=flat-square)](https://zustand-demo.pmnd.rs/)
  [![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)](LICENSE)

  <br />

  **[→ www.comingg.com](https://www.comingg.com)**

</div>

---

## 소개

Coming은 Jpop 아티스트의 내한 공연·음악 발매 정보를 한곳에서 보고, 아티스트 팔로우·공연 캘린더·별점·커뮤니티를 쓸 수 있는 서비스입니다.

이 레포는 그 웹 클라이언트입니다. 공연·아티스트·음반 데이터는 Backend REST API에서 받아 화면으로 보여 주고, 로그인·글쓰기·평점 같은 사용자 기능과 운영자용 관리 화면(`/admin`)까지 이 레포가 맡습니다.

- 서비스: [www.comingg.com](https://www.comingg.com)

## 화면

<div align="center">
  <img src="docs/screenshots/home-desktop.png" alt="홈" width="100%" />
  <p><sub><b>홈</b> — 공연·티켓팅 일정과 새 음반을 한 화면에</sub></p>
</div>

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/concerts-desktop.png" alt="공연 목록" width="100%" />
      <sub><b>공연 목록</b> — 내한 공연 검색·필터</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/concert-detail-desktop.png" alt="공연 상세" width="100%" />
      <sub><b>공연 상세</b> — 포스터 · 예매처 · setlist.fm 출처 표기</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/artist-detail-desktop.png" alt="아티스트 상세" width="100%" />
      <sub><b>아티스트 상세</b> — 팔로우 · 소셜 링크 · 디스코그래피</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/calendar-desktop.png" alt="캘린더" width="100%" />
      <sub><b>캘린더</b> — 월별 공연·티켓팅 일정</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/post-detail-desktop.png" alt="커뮤니티 게시글 상세" width="100%" />
      <sub><b>게시글 상세</b> — 본문 사진 · 공연·아티스트 멘션 카드 · 댓글</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/mypage-desktop.png" alt="마이페이지" width="100%" />
      <sub><b>마이페이지</b> — 프로필 사진 · 관심 아티스트 · 예정·다녀온 공연</sub>
    </td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/home-mobile.png" alt="홈 — 모바일" width="100%" />
      <sub><b>홈</b> — 모바일</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/concert-detail-mobile.png" alt="공연 상세 — 모바일" width="100%" />
      <sub><b>공연 상세</b> — 모바일</sub>
    </td>
  </tr>
</table>

## 주요 기능

- **공연** (`/concerts`) — KOPIS 기반 내한 공연 목록·필터, 상세(출연 아티스트·예매처·가격), setlist.fm 셋리스트와 출처 링크
- **아티스트** (`/artists`) — MusicBrainz 연동 프로필, 소셜 링크, 관련 공연·음반, 팔로우
- **음악** (`/releases`) — 음반 릴리즈 정보, 수록곡, Spotify 바로가기
- **캘린더** (`/calendar`) — 월별 공연·티켓팅 일정
- **평점** — 공연·음반 별점
- **커뮤니티** (`/community`) — Tiptap 에디터 기반 게시글·댓글, 공연·아티스트·음반 멘션 카드, 본문 사진, 공지, 신고
- **마이페이지** (`/me/*`) — 프로필 사진, 관심 아티스트, 예정·다녀온 공연, 1:1 문의
- **이미지 업로드** — 브라우저에서 리사이즈·재인코딩한 뒤 presigned URL로 올리는 흐름 (게시글 본문·프로필 사진, 관리자 포스터)
- **관리자** (`/admin/*`, `AdminRoute` 보호) — 공연·아티스트 데이터, 승인 대기·제외 공연, 문의, 신고, 회원, 공지, 약관
- **인증** — Google · Kakao 소셜 로그인. Access Token은 Authorization 헤더, Refresh Token은 HttpOnly Cookie. 401은 Axios 인터셉터가 자동 갱신하고, 비로그인 상태에서 보호 기능에 접근하면 페이지 이동 없이 로그인 모달을 띄웁니다.
- **다크 모드** — 시스템 설정 연동 + 수동 전환

## 기술 스택

| 분류 | 기술 |
|------|------|
| 프레임워크 | React 19, Vite 8 |
| 라우팅 | React Router v7 |
| 서버 상태 | TanStack Query v5 |
| 클라이언트 상태 | Zustand v5 |
| HTTP 통신 | Axios (인터셉터 중앙화, 자동 토큰 갱신) |
| 스타일 | CSS Modules |
| 에디터 | Tiptap v3 |
| 날짜 | date-fns, react-datepicker |
| 테스트 | Vitest, React Testing Library |
| 분석 | Vercel Analytics, Speed Insights |
| 배포 | Vercel |

## 구조

```text
src/
├── pages/              # 라우트 단위 페이지 (admin/ 은 AdminRoute 보호)
├── components/         # 도메인별 컴포넌트
│   ├── artist/ concert/ release/ calendar/ rating/
│   ├── post/           # 게시글 목록·본문, 댓글, 에디터(Tiptap), 사이드바, 신고 모달
│   ├── auth/           # 로그인 모달
│   ├── layout/         # 헤더, 푸터, PrivateRoute, AdminRoute
│   └── ui/             # 공통 UI (Badge, Pagination, EmptyState 등)
├── services/           # 도메인별 API 함수 (Axios 인스턴스 기반)
├── stores/             # Zustand 스토어 (auth, loginModal, suspension, theme)
├── hooks/              # 공통 훅
├── constants/          # 라우트 경로 등 상수
├── utils/              # 날짜·Spotify·이미지 업로드·구조화 데이터 등
└── test/               # 테스트 공통 setup
scripts/                # sitemap 생성, 메타 프리렌더
docs/                   # UX 컨벤션, 화면 캡처
```

## 시작하기

### 요구 사항

- Node.js 22.12+

### 환경 변수

[`.env.example`](.env.example)을 복사해 `.env`를 만듭니다(커밋 대상 아님). 이름만 적습니다.

- `VITE_API_BASE_URL` — 개발 서버 프록시(`/api`, `/oauth2`)가 향하는 Backend 주소
- `VITE_GA_MEASUREMENT_ID` — Google Analytics 4 측정 ID (없으면 GA 비활성화)

### 실행

```bash
npm install
cp .env.example .env
npm run dev          # http://localhost:5173
```

<details>
<summary>명령어 전체</summary>

```bash
npm run dev         # 개발 서버
npm run build       # 프로덕션 빌드 (prebuild: sitemap.xml 생성, postbuild: 메타 프리렌더)
npm run preview     # 빌드 결과 미리보기
npm run lint        # ESLint
npm run test        # Vitest 1회 실행
npm run test:watch  # Vitest watch 모드
```

</details>

## 테스트

Vitest + React Testing Library(jsdom, setup은 `src/test/setup.js`)를 씁니다. 테스트 파일은 대상 파일 옆에 `*.test.js(x)`로 둡니다.

```bash
npm run test
npm run lint
```

스타일·반응형 전용 변경은 테스트 대상이 아니라 브라우저에서 직접 확인합니다.

## CI/CD · 배포

- **CI** ([`ci.yml`](.github/workflows/ci.yml)): `main` 대상 PR을 열 때와 PR 브랜치에 push할 때 실행합니다. `npm ci --ignore-scripts` → `lint` → `test` → `build` 순서이고, 병합 뒤 `main` push에서는 다시 돌리지 않습니다.
- **보안 감사** ([`audit.yml`](.github/workflows/audit.yml)): `package.json`·`package-lock.json`이 바뀐 `main` 대상 PR과 매주 월요일 02:00(UTC)에 `npm audit --audit-level=high`를 실행합니다.
- **배포**: Vercel. [`vercel.json`](vercel.json)이 보안 헤더, `/assets/*` 장기 캐시, `/api/*`·`/oauth2/*`의 `https://api.comingg.com` 리라이트, SPA 폴백을 정의합니다.

## AI 협업

Claude Code로 이슈부터 PR까지 진행합니다. 단계별로 쓰는 스킬·에이전트는 다음과 같습니다.

| 단계 | 스킬·에이전트 |
|------|--------------|
| 계획 | `/issue`, `/plan-issue`, [`web-design`](.claude/agents/web-design.md) (화면·UX 판단이 필요한 작업만) |
| 구현 | 메인 세션 |
| 테스트 | [`write-tests`](.claude/agents/write-tests.md) |
| 리뷰 | [`/fe-review`](.claude/skills/fe-review/SKILL.md), `/simplify` |
| PR | `/commit`, `/pr` |

링크가 있는 것은 이 레포의 [`.claude/`](.claude/)에 있고, 나머지는 전역 또는 Claude Code 기본 스킬입니다. 개발 흐름·병렬 테스트 작성 규칙은 [`CLAUDE.md`](CLAUDE.md), 훅과 코드 리뷰 체크리스트는 [`.claude/`](.claude/)에 있습니다.

### 사용 플러그인

| 플러그인 | 용도 |
|---------|------|
| [Playwright](https://github.com/microsoft/playwright-mcp) (`claude-plugins-official`) | 브라우저 자동화 MCP — 화면 QA·스크린샷 |
| [impeccable](https://github.com/pbakaus/impeccable) | 프론트엔드 디자인 스킬 (polish·audit·critique 명령, 안티패턴 탐지) |
| [hallmark](https://github.com/Nutlope/hallmark) | AI 생성물 티가 나지 않는 디자인 스킬 |
| [taste-skill](https://github.com/Leonxlnx/taste-skill) | 실제 브라우저로 확인하는 웹사이트 디자인 스킬 |

[Ponytail](https://github.com/DietrichGebert/ponytail)(가장 단순한 해법을 쓰게 하는 모드)은 [`.claude/settings.json`](.claude/settings.json)에서 켜 두고 적용 중입니다.

### 레포 간 작업

여러 레포에 걸친 변경은 Specification 레포의 조율 세션이 G0(기획)·G1(계약)·G2(결과)·G3(배포) 게이트로 진행하고, 레포별 구현·리뷰·QA·PR은 워크트리마다 분리된 워커가 맡습니다. 이 레포의 [`orca.yaml`](orca.yaml)이 워커 워크트리의 환경(`.env`)을 준비합니다.

## 관련 레포지토리

| 레포 | 설명 |
|------|------|
| [Backend](https://github.com/Cominggg/Backend) | Spring Boot 백엔드 (REST API) |
| [App](https://github.com/Cominggg/App) | 모바일 앱 |
| [Data](https://github.com/Cominggg/Data) | Python 데이터 파이프라인 (KOPIS·MusicBrainz·setlist.fm) |
| [Specification](https://github.com/Cominggg/Specification) | ERD, API 명세, 인증 정책 |

---

## License

이 프로젝트는 [MIT License](LICENSE)를 따릅니다.

## Contact

| 채널 | 링크 |
|------|------|
| GitHub | [You-Hyuk](https://github.com/You-Hyuk) |
| Email | dbgur3315@gmail.com |
| Blog | [velog.io/@youhyuk_](https://velog.io/@youhyuk_/posts) |
