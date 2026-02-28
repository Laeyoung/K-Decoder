# Love Decoder 개발 계획 (Development Plan)

## 1. 기술 스택 (Tech Stack)

| 구분 | 기술 | 선정 이유 |
|------|------|-----------|
| 프레임워크 | **Next.js 16 (App Router)** | React 기반, API Routes로 백엔드 통합, Vercel 배포 최적화 |
| 언어 | **TypeScript** | 타입 안전성, 개발 생산성 |
| 스타일링 | **Tailwind CSS v4** | 반응형 디자인 빠른 구현, 유틸리티 기반 |
| UI 컴포넌트 | **shadcn/ui** | 커스터마이징 용이, 접근성 내장, Tailwind 기반 |
| AI 엔진 | **Google Gemini API** (@google/genai v1.43) | 요구사항 명시, 최신 공식 SDK |
| 다국어 | **next-intl v4** | Next.js App Router와 자연스러운 통합 |
| 배포 | **Vercel** | Next.js 최적화, HTTPS 기본 제공, 서버리스 |
| 패키지 매니저 | **pnpm** | 빠른 설치, 디스크 효율 |
| 테스트 | **Vitest** | Vite 기반, 빠른 실행, TypeScript 네이티브 |

> **DB 불필요:** 데이터 휘발성 요구사항에 따라 데이터베이스를 사용하지 않는다. 모든 데이터는 클라이언트 세션 내에서만 존재한다.

---

## 2. 프로젝트 구조 (Project Structure)

```
LoveDecoderV3/
├── messages/
│   ├── ko.json                  # 한국어 메시지
│   └── en.json                  # 영어 메시지
├── src/
│   ├── app/
│   │   ├── [locale]/            # 다국어 라우팅
│   │   │   ├── layout.tsx       # 로케일 레이아웃 + generateMetadata
│   │   │   └── page.tsx         # 메인 페이지 (입력 폼 + 결과)
│   │   ├── api/
│   │   │   └── analyze/
│   │   │       └── route.ts     # Gemini API 호출 엔드포인트
│   │   └── globals.css
│   ├── components/
│   │   ├── analysis-form.tsx    # 전체 폼 조합 + 상태 관리
│   │   ├── analysis-result.tsx  # 분석 결과 표시 (아이콘 + 섹션)
│   │   ├── chat-input.tsx       # 채팅 로그 입력 (파일 업로드 + 텍스트)
│   │   ├── frequency-select.tsx # 연락 빈도 선택
│   │   ├── header.tsx           # 헤더 + 앱 이름
│   │   ├── language-switcher.tsx# 언어 전환 버튼
│   │   ├── loading-overlay.tsx  # 로딩 애니메이션
│   │   ├── profile-form.tsx     # 사용자/파트너 프로필 폼
│   │   └── ui/                  # shadcn/ui 컴포넌트
│   ├── i18n/
│   │   ├── navigation.ts       # createNavigation (Link, useRouter)
│   │   ├── request.ts          # getRequestConfig
│   │   └── routing.ts          # defineRouting (ko/en)
│   ├── lib/
│   │   ├── __tests__/           # Vitest 유닛 테스트
│   │   ├── chat-statistics.ts   # 채팅 통계 추출
│   │   ├── countries.ts         # 국가 목록 데이터
│   │   ├── gemini.ts            # Gemini API 클라이언트
│   │   ├── kakao-parser.ts      # 카카오톡 대화 파싱
│   │   ├── prompt-builder.ts    # AI 프롬프트 조합
│   │   └── validators.ts        # 입력 유효성 검증
│   ├── middleware.ts            # next-intl 미들웨어
│   └── types/
│       └── index.ts             # 공통 타입 정의
├── .env.example                 # 환경변수 템플릿
├── vitest.config.ts
├── REQUIREMENT.md
├── PLAN.md
└── package.json
```

---

## 3. 개발 단계 (Development Phases)

### Phase 1: 프로젝트 초기 설정
- [x] Next.js 프로젝트 생성 (TypeScript, Tailwind CSS, App Router)
- [x] shadcn/ui 초기 설정 및 기본 컴포넌트 설치
- [x] next-intl 설정 (ko/en 라우팅)
- [x] 프로젝트 디렉토리 구조 생성
- [x] 환경변수 설정 (.env.example 템플릿)

### Phase 2: 카카오톡 파서 개발
- [x] 카카오톡 내보내기 텍스트 형식 분석 및 파싱 로직 구현 (`kakao-parser.ts`)
  - 날짜/시간 파싱 (오전/오후, 12시 경계 처리)
  - 발화자 식별
  - 메시지 내용 추출 (멀티라인 지원)
  - 이모티콘/사진/동영상 등 미디어 태그 처리
  - 시스템 메시지/헤더 필터링
- [x] 파싱 결과에서 기초 통계 추출 (`chat-statistics.ts`)
  - 화자별 메시지 수, 평균 길이, 이모티콘/사진 수
  - 대화 시작 빈도 (3시간 갭 기준)
  - 평균 답장 시간 (24시간 이내)
  - 시간대별 분포
- [x] 파서 유닛 테스트 (Vitest, 25개 테스트)

### Phase 3: 입력 폼 UI 개발
- [x] 메인 레이아웃 및 반응형 헤더 (언어 전환 포함)
- [x] 채팅 로그 입력 컴포넌트 (`chat-input.tsx`)
  - 파일(.txt) 드래그 앤 드롭 / 파일 선택 업로드
  - 텍스트 붙여넣기 영역
  - 글자 수 표시 및 제한 (100,000자)
- [x] 사용자 프로필 폼 (`profile-form.tsx`)
  - 역할 선택 (한국인/외국인)
  - 국가/문화권 드롭다운 (외국인 선택 시 표시, 25개국)
  - 성별 선택
- [x] 파트너 프로필 폼 (사용자 역할 변경 시 자동 반대 역할 동기화)
- [x] 연락 빈도 선택 (`frequency-select.tsx`, 6단계)
- [x] 폼 유효성 검증 및 '분석하기' 버튼 활성화 로직

### Phase 4: AI 분석 백엔드 개발
- [x] Gemini API 클라이언트 설정 (`gemini.ts`, @google/genai)
- [x] 분석 프롬프트 설계 (`prompt-builder.ts`)
  - 채팅 로그 요약 + 파싱된 통계 포함
  - 대표 발췌문 추출 (처음15 + 중간20 + 마지막15) 토큰 최적화
  - 사용자/파트너 프로필 정보 포함
  - 연락 빈도 컨텍스트 포함
  - 문화적 차이 분석 지시
  - 카카오톡 소통 패턴 분석 지시
  - 응답 언어 지정 (사용자 설정 언어)
  - 구조화된 JSON 응답 형식 지정
- [x] API Route 구현 (`/api/analyze`)
  - 입력 데이터 서버사이드 검증 (`validators.ts`)
  - Gemini API 호출 및 응답 처리
  - 에러 핸들링 (API 한도, 타임아웃, 빈 응답)
  - 인메모리 레이트 리밋 (IP별 10req/min)

### Phase 5: 분석 결과 UI 개발
- [x] 결과 페이지 레이아웃 (스크롤 상단 이동)
- [x] 분석 결과 표시 컴포넌트 (`analysis-result.tsx`)
  - 섹션별 아이콘 + 색상 구분 (5개 카드)
  - 관계 상태 / 감정 분석 / 문화적 차이 / 소통 패턴 / 조언
- [x] 로딩 상태 UI (`loading-overlay.tsx`)
  - 스피너 애니메이션 + 순환 팁 메시지 + 프로그레스 바
- [x] 에러 상태 UI (빨간 배경 에러 메시지)

### Phase 6: 다국어 적용
- [x] 한국어 메시지 파일 작성 (`messages/ko.json`)
- [x] 영어 메시지 파일 작성 (`messages/en.json`)
- [x] 모든 UI 텍스트에 다국어 키 적용 (하드코딩 문자열 0건)
- [x] 언어 전환 시 URL 리다이렉트 처리
- [x] 로케일별 페이지 메타데이터 (generateMetadata)

### Phase 7: 테스트 및 마무리
- [x] 유닛 테스트 통과 (25개)
- [x] ESLint 경고 0건
- [x] TypeScript 타입 체크 통과
- [x] 프로덕션 빌드 성공
- [x] 보안 점검 완료
  - API 키 서버사이드 격리 확인
  - 데이터 비저장 확인
  - 보안 헤더 추가 (HSTS, X-Frame-Options, X-Content-Type-Options)
  - 레이트 리밋 추가
  - 에러 메시지 필터링 (내부 정보 노출 방지)
- [ ] Vercel 배포 및 환경변수 설정
- [ ] 도메인 연결 (필요 시)

---

## 4. 핵심 설계 결정 (Key Design Decisions)

### 4.1 카카오톡 파싱 전략
카카오톡 내보내기 형식은 다음과 같다:
```
--------------- 2024년 1월 15일 월요일 ---------------
[홍길동] [오후 3:21] 안녕하세요
[John] [오후 3:22] 네 안녕하세요!
```
- 정규식 기반으로 날짜 구분선, 발화자, 시간, 메시지를 파싱한다.
- 파싱된 데이터에서 답장 시간 간격, 대화 시작 비율, 메시지 길이 등 통계를 추출한다.
- 긴 대화는 대표 발췌문(처음/중간/끝) 방식으로 Gemini에 전달하여 토큰 한도를 관리한다.

### 4.2 Gemini API 호출 전략
- 채팅 로그 원본 전체를 보내지 않고, 파싱된 통계 + 대표 발췌문 방식으로 전달하여 토큰 사용량을 최적화한다.
- JSON 응답 모드 (`responseMimeType: "application/json"`)를 사용하여 결과를 일관된 형식으로 받는다.
- API 키는 서버사이드(API Route)에서만 사용하여 클라이언트 노출을 방지한다.

### 4.3 데이터 프라이버시
- 채팅 로그는 클라이언트 → API Route → Gemini 호출 후 즉시 메모리에서 해제한다.
- 서버에 파일 시스템 저장이나 DB 저장을 하지 않는다.
- 분석 결과는 클라이언트 state로만 보관하며, 페이지 이탈 시 소멸한다.

---

## 5. 배포 체크리스트

- [ ] Vercel 프로젝트 생성
- [ ] 환경변수 설정: `GEMINI_API_KEY`
- [ ] 배포 후 `/ko`, `/en` 양쪽 경로 확인
- [ ] API 엔드포인트 (`/api/analyze`) 동작 확인
- [ ] 모바일/태블릿 반응형 확인
