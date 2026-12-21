# 갈 GAL 프로젝트 안내 (Claude용)

제주 콘텐츠 AI 부트캠프 과제. 제주 갈옷의 감물염색을 빈티지 아메카지 워크웨어로 풀어낸 브랜드 **갈 GAL**의 웹사이트와 기획 문서.
개발 내용과 남은 일은 [docs/개발기록.md](docs/개발기록.md)에 있다. 작업을 이어서 하기 전에 먼저 읽는다.

## 사용자와 말투

- 사용자는 개발자가 아닌 부트캠프 참가자다. 쉬운 한국어 해요체로 답하고, 전문 용어는 풀어서 쓴다.
- 브랜드 톤: 묵직하고 쿨한 빈티지 아메카지 워크웨어. 사투리, 캐릭터, 이모지 문구를 쓰지 않는다.
- 서비스는 **웹사이트**가 기준이다. 안드로이드 앱은 배포된 웹사이트를 그대로 보여 주는 껍데기다.

## 지켜야 할 것

- 커밋과 푸시는 사용자가 요청할 때만 한다. 푸시 전에 키, 토큰, 비밀번호가 없는지 점검한다.
- `config.js`, `.env`, 서명 키(`*.jks`, `*.keystore`, `keystore.properties`), `test-server/data/`(가입자와 기록)는 절대 올리지 않는다. `.gitignore`에 막혀 있다.
- Supabase 관리자용 키(service_role)는 어디에도 넣지 않는다. 화면 코드에는 공개용 키만 쓴다.
- 1년 뒤 미리보기의 네 칸 사진은 자르지 않고 한 장 그대로 보여 준다.
- 기획서를 고칠 때는 바뀐 부분에 ‘N일차 반영’처럼 표시한다.

## 확정된 가격

손수건 18,000 / 반다나 28,000 / 비니 36,000 / 토트백 48,000 / 스웨트 59,000 / 감물 워크 셔츠 59,000 / 팬츠 79,000 / 네이비 자켓 119,000 / 부츠 149,000
작업 벨트 59,000 / 현무암 반지 49,000 / 감꼭지 목걸이 35,000 / 말총 팔찌 29,000 / 해녀 매듭 키링 15,000 / 소라 단추 핀 3개 19,000
상품 자료는 `ai/materials.js` 한 곳에 있다. 가격은 여기서만 고친다.

## 파일 지도

| 무엇 | 파일 |
|---|---|
| 홈페이지 (한 파일, 화면 전환은 주소의 #) | `index.html` |
| 랜딩 페이지 | `landing.html` |
| 상품 자료 | `ai/materials.js` |
| 내 옷의 1년 뒤 미리보기 데이터 | `data/aging.js` |
| 코디 제안 (AI 없으면 기본 코디) | `ai/outfit.js`, `prompts/outfit-prompt.md` |
| 옷 고르기 상담 챗봇 (AI 없으면 규칙 대화) | `ai/chatbot.js`, `data/chat.js`, `prompts/system-prompt.md` |
| 로그인 없이 쓰기 / 로그인, 내 기록 | `account.js` |
| AI 설정 예시 (실제 값은 `config.js`, 올리지 않음) | `config.example.js` |
| 내 컴퓨터 테스트 서버 (Windows PowerShell) | `test-server/server.ps1` |
| 안드로이드 앱 | `android/`, `.github/workflows/android.yml` |
| 기획서 | `docs/기획서.md` |
| 발표 PPT와 대본 (짧은 주소 /ppt, /script) | `갈GAL_발표.pptx`, `ppt/`, `갈GAL_발표_대본.md`, `script/` |
| 발표 음성, 음성과 함께 재생, 발표 영상 | `발표_음성/`, `발표_자동재생/`, `갈GAL_발표_영상.mp4` |

## 확인하는 법

- 배포 주소: https://jejugal.vercel.app (Vercel, main에 푸시하면 자동 배포), https://imhanseo.github.io/JEJU_gal (GitHub Pages)
- 테스트 서버는 Windows PowerShell 전용이다. 다른 환경에서는 `python -m http.server` 같은 정적 서버로 화면만 볼 수 있고, AI 답과 로그인은 동작하지 않는다(화면이 알아서 규칙 대화와 ‘준비 중’으로 바뀐다).
- 안드로이드 APK는 GitHub Actions가 만든다. `v`로 시작하는 태그를 올리면 Releases에 APK와 다운로드 QR코드가 올라간다.
