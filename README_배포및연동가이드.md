# 온정보청기 GitHub Pages 무료 홈페이지 & AI CRM 배포 가이드 (10분 완성)

## 1. 파일 구성
- `index.html`, `style.css`, `script.js`: 공식 홈페이지 (모바일 퍼스트 + 1분 자가진단 + 24시간 AI 챗봇 + 죽림로 11 주간/야간 외관)
- `images/exterior_day.jpg`, `images/exterior_night.jpg`: 웹 최적화 외관 사진
- `robots.txt`, `sitemap.xml`: 구글·네이버 검색엔진 등록용
- `google_apps_script/Code.gs`: 예약 폼 → 구글 시트 CRM 자동 기록 + Gemini AI 리드 분류 + 원장님 즉시 알림 백엔드

---

## 2. GitHub Pages 0원 홈페이지 배포 (5분)
1. [GitHub.com](https://github.com) 무료 회원가입 후 새 저장소(New Repository) 생성
   - Repository name: `onjeong-hearing` / **Public** 선택
2. 본 폴더 안의 파일(`index.html`, `style.css`, `script.js`, `robots.txt`, `sitemap.xml`, `images/` 폴더)을 업로드(Upload files) 후 **Commit changes**
3. 저장소 상단 **Settings** → 좌측 **Pages** → Source: `Deploy from a branch` → Branch: `main` / `/(root)` 선택 후 **Save**
4. 1~2분 후 `https://<내GitHub아이디>.github.io/onjeong-hearing/` 주소로 즉시 오픈됩니다!
   - *(선택)* `onjeonghearing.kr` 등 커스텀 도메인 구매 시 Pages 하단 `Custom domain`에 입력하면 연결 완료.

---

## 3. Google Sheets CRM + Gemini AI 자동화 연동 (5분)
1. 구글 드라이브에서 새 **Google 스프레드시트** 생성 (이름: `온정보청기_CRM`)
2. 상단 메뉴 **[확장 프로그램] → [Apps Script]** 클릭
3. `google_apps_script/Code.gs` 내용을 전체 복사해 붙여넣기
4. 상단 `SETTING`에서:
   - `DIRECTOR_EMAIL`: 원장님 이메일 주소 입력
   - `GEMINI_API_KEY`: [Google AI Studio](https://aistudio.google.com/apikey)에서 무료 API 키 발급 후 입력
5. 우측 상단 **[배포] → [새 배포]** 클릭
   - 유형: **웹 앱** / 다음 사용자 권한으로 실행: **나** / 액세스 권한: **모든 사용자** → 배포
6. 발급된 **웹 앱 URL**(`https://script.google.com/macros/s/.../exec`)을 복사해 홈페이지 `script.js` 12번째 줄 `APPS_SCRIPT_URL: ""` 안에 붙여넣고 GitHub에 저장하면 완료!

---

## 4. 구글지도 · 네이버 · 당근마켓 연결 팁
- 구글 비즈니스 프로필·네이버 스마트플레이스·카카오맵의 **웹사이트** 칸에 배포된 홈페이지 URL을 등록하세요.
- 광고별 출처 추적용 링크 예시:
  - 당근마켓 광고: `https://홈페이지주소/?utm_source=daangn`
  - 구글/유튜브 광고: `https://홈페이지주소/?utm_source=google`
  - 네이버 광고: `https://홈페이지주소/?utm_source=naver`
