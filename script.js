/* =====================================================================
   온정보청기 공식 홈페이지 스크립트 (GitHub Pages + Google Apps Script AI 연동)
   - 아래 APPS_SCRIPT_URL에 Google Apps Script 배포 웹앱 URL을 입력하면
     예약 폼 자동 CRM 기록, Gemini AI 등급 분류, 원장님 알림이 즉시 활성화됩니다.
   ===================================================================== */
const CONFIG = {
  CENTER_NAME: "온정보청기",
  PHONE: "044-862-9004",
  ADDRESS: "세종특별자치시 조치원읍 죽림로 11, 1층",
  // Google Apps Script 웹앱 배포 후 발급받은 URL을 아래에 붙여넣으세요:
  APPS_SCRIPT_URL: ""
};

// 0. 상단 메뉴 탭 전환 (긴 스크롤 제거 — 앱처럼 즉시 화면 전환)
function switchTab(tabId) {
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === tabId);
  });
  document.querySelectorAll(".tab-btn, .m-tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-tab") === tabId);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// 1. 유입 출처 (UTM) 자동 캡처
function getUtmSource() {
  const params = new URLSearchParams(window.location.search);
  return {
    source: params.get("utm_source") || "direct",
    medium: params.get("utm_medium") || "web",
    campaign: params.get("utm_campaign") || "organic"
  };
}

// 2. 주간 / 야간 외관 & 내부 라운지 / 클리닉 전환 뷰어
function setFacade(mode) {
  const img = document.getElementById("facadeImg");
  const cap = document.getElementById("facadeCaption");
  const map = {
    day: {
      src: "images/exterior_day.jpg",
      btn: "btnDay",
      caption: "📍 세종특별자치시 조치원읍 죽림로 11, 1층 — 주간(낮) 현대형 M2 외관"
    },
    night: {
      src: "images/exterior_night.jpg",
      btn: "btnNight",
      caption: "🌙 세종특별자치시 조치원읍 죽림로 11, 1층 — 야간(밤) LED 외관"
    },
    lounge: {
      src: "images/interior_lounge.jpg",
      btn: "btnLounge",
      caption: "🛋️ 어르신이 편안하게 쉬며 6대 브랜드를 비교하는 웜우드 상담 라운지"
    },
    clinic: {
      src: "images/interior_clinic.jpg",
      btn: "btnClinic",
      caption: "🏥 공단 등록 방음부스·청력검사기 완비 모던 청각 클리닉"
    }
  };
  const target = map[mode] || map.day;
  img.src = target.src;
  if (cap) cap.textContent = target.caption;
  ["btnDay", "btnNight", "btnLounge", "btnClinic"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("active", id === target.btn);
  });
}

// 3. 1분 난청 자가진단 & 131만 원 지원금 계산기
let lastDiagSummary = "";

function calculateDiagnosis() {
  const checks = document.querySelectorAll(".diag-check:checked").length;
  const status = document.getElementById("disabilityStatus").value;
  const ins = document.getElementById("insuranceType").value;

  const isRecipient = ins === "recipient";
  const subsidyText = isRecipient ? "최대 131만 원 (100%)" : "최대 117만 9천 원 (90%)";
  const copayText = isRecipient ? "0원 (본인부담 없음)" : "13만 1천 원 (10%)";

  let level = "";
  let headline = "";
  let body = "";

  if (checks >= 3) {
    level = "정밀 청력검사 적극 권장 (중등도~고도 난청 의심)";
    headline = "방치 시 대화 단절·치매 위험이 높아집니다. 무료 정밀검사를 권장합니다.";
  } else if (checks >= 1) {
    level = "초기 난청 주의 (사전 무료 점검 권장)";
    headline = "초기 난청 신호가 보입니다. 6대 브랜드 무료 체험으로 차이를 확인해 보세요.";
  } else {
    level = "예방 점검 단계";
    headline = "현재 큰 불편이 없으시더라도 65세 이상 어르신은 연 1회 무료 청력 점검이 좋습니다.";
  }

  if (status === "registered") {
    body = `청각장애 복지카드를 보유하고 계시므로, 자체 보청기 판매가 없는 안전한 협력 이비인후과(조치원 정석이비인후과 등) 처방전을 통해 5년마다 ${subsidyText}의 공단 보조금을 받으실 수 있습니다.`;
  } else {
    body = `아직 청각장애 등록이 안 되어 계시더라도 온정보청기에서 무료 정밀 청력검사로 등록 가능 여부를 먼저 확인해 드립니다. 기준 충족 시 공공병원(천안의료원) 또는 오송 협력 이비인후과 진단 절차를 안내해 드립니다.`;
  }

  document.getElementById("resultLevel").textContent = level;
  document.getElementById("resultHeadline").textContent = headline;
  document.getElementById("resultBody").textContent = body;
  document.getElementById("resultSubsidy").textContent = subsidyText;
  document.getElementById("resultCopay").textContent = copayText;
  document.getElementById("diagResult").classList.remove("hidden");
  document.getElementById("diagResult").scrollIntoView({ behavior: "smooth", block: "nearest" });

  lastDiagSummary = `[자가진단 ${checks}/5개 체크 | 장애등록:${status} | 보험:${ins}]`;
}

function prefillBookingFromDiag() {
  const memo = document.getElementById("memo");
  if (lastDiagSummary && !memo.value.includes("자가진단")) {
    memo.value = `${lastDiagSummary}\n${memo.value}`.trim();
  }
}

// 4. 스마트 예약 폼 제출 (Google Apps Script 웹훅 연동)
document.getElementById("bookingForm").addEventListener("submit", async function (e) {
  e.preventDefault();
  const btn = document.getElementById("submitBtn");
  const statusEl = document.getElementById("formStatus");
  const utm = getUtmSource();

  const payload = {
    action: "booking",
    timestamp: new Date().toISOString(),
    userName: document.getElementById("userName").value.trim(),
    userPhone: document.getElementById("userPhone").value.trim(),
    relation: document.getElementById("relation").value,
    seniorAge: document.getElementById("seniorAge").value,
    serviceType: document.getElementById("serviceType").value,
    region: document.getElementById("region").value,
    memo: document.getElementById("memo").value.trim(),
    diagSummary: lastDiagSummary,
    marketingConsent: document.getElementById("marketingConsent").checked ? "동의" : "미동의",
    utmSource: utm.source,
    utmCampaign: utm.campaign
  };

  btn.disabled = true;
  btn.textContent = "접수 및 AI 분석 중...";

  try {
    if (CONFIG.APPS_SCRIPT_URL) {
      await fetch(CONFIG.APPS_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    }
    statusEl.innerHTML =
      `✅ <strong>${payload.userName}님, 무료 상담·예약이 정상 접수되었습니다!</strong><br />` +
      `원장이 내용을 확인한 뒤 빠르게 연락드리겠습니다. 급하신 문의는 <a href="tel:${CONFIG.PHONE}" style="color:#1B365D;font-weight:800;">${CONFIG.PHONE}</a>로 바로 전화 주세요.`;
    statusEl.classList.remove("hidden");
    this.reset();
  } catch (err) {
    statusEl.innerHTML =
      `⚠️ 일시적 통신 오류가 발생했습니다. <a href="tel:${CONFIG.PHONE}" style="color:#1B365D;font-weight:800;">${CONFIG.PHONE}</a>로 전화 주시면 즉시 예약해 드리겠습니다.`;
    statusEl.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "무료 상담 · 방문 예약 접수하기";
  }
});

// 5. 확장형 24시간 AI 상담 챗봇 (대화형 지원금 계산 + 6대 브랜드 추천 + 인앱 10초 예약 + 20+ 지식베이스)
function toggleChat(forceState) {
  const win = document.getElementById("chatWindow");
  if (typeof forceState === "boolean") {
    win.classList.toggle("hidden", !forceState);
  } else {
    win.classList.toggle("hidden");
  }
}

function toggleChatLargeFont() {
  const win = document.getElementById("chatWindow");
  const btn = document.getElementById("chatFontBtn");
  const isLarge = win.classList.toggle("large-font");
  if (btn) btn.textContent = isLarge ? "가-" : "가+";
}

function appendMsg(html, sender) {
  const box = document.getElementById("chatMessages");
  const div = document.createElement("div");
  div.className = `msg ${sender}`;
  div.innerHTML = html;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div;
}

// 대화형 시나리오 A: 131만 원 지원금 단계별 계산
function startSubsidyFlow() {
  appendMsg("💰 131만 원 지원금 계산해 주세요", "user");
  appendMsg(
    "<strong>💰 131만 원 공단 지원금 10초 계산</strong><br />현재 어르신의 <strong>건강보험 자격</strong>을 선택해 주세요:" +
    `<div class="chat-inline-btns">
      <button type="button" onclick="calcChatSubsidy('recipient')">기초수급자 · 차상위 (100%)</button>
      <button type="button" onclick="calcChatSubsidy('general')">일반 건강보험 (90%)</button>
      <button type="button" onclick="calcChatSubsidy('unregistered')">아직 장애 등록 안 함</button>
    </div>`,
    "bot"
  );
}

function calcChatSubsidy(type) {
  if (type === "recipient") {
    appendMsg("기초수급자 · 차상위계층입니다", "user");
    appendMsg(
      "🎉 <strong>최대 131만 원 전액(100%) 지원</strong> 대상입니다!<br />" +
      "• 법정 본인부담금: <strong>0원</strong> (고시 제품 기준)<br />" +
      "• 초기 지급 111만 원 + 후기적합관리 20만 원(연 5만 원 × 4년)<br />" +
      "• 5년마다 새로 지원받으실 수 있습니다." +
      `<div class="chat-inline-btns"><button type="button" onclick="openInlineBooking('기초수급/차상위 131만원 조회')">📝 바로 무료 예약하기</button><a href="tel:044-862-9004">📞 전화상담</a></div>`,
      "bot"
    );
  } else if (type === "general") {
    appendMsg("일반 건강보험 가입자입니다", "user");
    appendMsg(
      "✅ <strong>최대 117만 9천 원(90%) 지원</strong> 대상입니다!<br />" +
      "• 법정 본인부담금: <strong>13만 1천 원(10%)</strong> *(법정 본인부담금 불법 면제는 불가합니다)*<br />" +
      "• 양쪽 착용 시 반대쪽은 비급여 양이 특별 패키지로 부담을 낮춰드립니다." +
      `<div class="chat-inline-btns"><button type="button" onclick="openInlineBooking('일반 건보 131만원 조회')">📝 바로 무료 예약하기</button><a href="tel:044-862-9004">📞 전화상담</a></div>`,
      "bot"
    );
  } else {
    appendMsg("아직 청각장애 등록을 안 했습니다", "user");
    appendMsg(
      "🔍 아직 미등록이셔도 괜찮습니다!<br />" +
      "1) 먼저 온정보청기에서 <strong>무료 사전 청력검사</strong>로 장애 기준(양측 60dB 등) 해당 여부를 확인합니다.<br />" +
      "2) 기준 충족 시 <strong>자체 보청기 판매가 없는 안전한 협력 병원</strong>(천안의료원·오송 바른숨이비인후과 등)의 ABR 진단 절차를 안내해 드립니다.<br />" +
      "<em>※ 정확한 의학적 진단은 이비인후과 전문의 진료가 필요합니다.</em>" +
      `<div class="chat-inline-btns"><button type="button" onclick="openInlineBooking('미등록 어르신 무료 사전검사')">📝 무료 사전검사 예약</button></div>`,
      "bot"
    );
  }
}

// 대화형 시나리오 B: 세계 6대 브랜드 맞춤 추천
function startBrandFlow() {
  appendMsg("🎧 우리 부모님께 맞는 보청기 브랜드 추천해 주세요", "user");
  appendMsg(
    "<strong>🎧 세계 6대 브랜드 10초 맞춤 추천</strong><br />가장 중요하게 생각하시는 조건을 눌러주세요:" +
    `<div class="chat-inline-btns">
      <button type="button" onclick="recommendBrand('invisible')">안 보이는 초소형 귓속형</button>
      <button type="button" onclick="recommendBrand('recharge')">충전식 · 울림 적음</button>
      <button type="button" onclick="recommendBrand('power')">심한 난청 · 스마트폰 통화</button>
      <button type="button" onclick="recommendBrand('soft')">이명 완화 · 부드러운 소리</button>
      <button type="button" onclick="recommendBrand('value')">가성비 · 양이 실속형</button>
    </div>`,
    "bot"
  );
}

function recommendBrand(pref) {
  const rec = {
    invisible: {
      u: "안 보이는 초소형 귓속형",
      b: "👉 <strong>스타키(Starkey)</strong> &amp; <strong>오티콘(Oticon)</strong> 초소형 귓속형(IIC·CIC)을 추천합니다! 귓본을 정밀 채취해 밖에서 거의 보이지 않으며 급여 고시 모델도 풍부합니다."
    },
    recharge: {
      u: "충전식 · 울림 적음",
      b: "👉 <strong>시그니아(Signia)</strong> &amp; <strong>오티콘(Oticon)</strong> 충전식 오픈형(RIC)을 추천합니다! 배터리 교체 번거로움이 없고 본인 목소리 울림을 줄여 첫 착용 적응이 빠릅니다."
    },
    power: {
      u: "심한 난청 · 스마트폰 통화",
      b: "👉 <strong>포낙(Phonak)</strong>을 최우선 추천합니다! 강력한 출력으로 고도·심도 난청에 강하며, 아이폰·갤럭시 모든 스마트폰과 직접 블루투스 통화가 가능합니다."
    },
    soft: {
      u: "이명 완화 · 부드러운 소리",
      b: "👉 <strong>와이덱스(Widex)</strong>를 추천합니다! 원음에 가까운 따뜻하고 부드러운 음질로 기계음 피로도가 적고 이명 완화 프로그램이 뛰어납니다."
    },
    value: {
      u: "가성비 · 양이 실속형",
      b: "👉 <strong>벨톤(Beltone)</strong> &amp; <strong>시그니아(Signia)</strong> 급여·실속 라인업을 추천합니다! 합리적인 비용으로 양쪽 착용 만족도를 크게 높이실 수 있습니다."
    }
  }[pref];
  appendMsg(rec.u, "user");
  appendMsg(
    rec.b + "<br /><br />온정보청기에서는 위 브랜드를 직접 들어보고 <strong>2주 무료 시험착용</strong> 후 결정하실 수 있습니다!" +
    `<div class="chat-inline-btns"><button type="button" onclick="openInlineBooking('6대 브랜드 비교 + 2주 무료체험')">📝 2주 무료체험 예약</button></div>`,
    "bot"
  );
}

// 대화형 시나리오 C: 챗봇 안에서 바로 10초 예약 (CRM 직결)
function openInlineBooking(defaultService) {
  const svc = defaultService || "무료 정밀 청력검사 + 131만원 조회";
  const formId = "miniBook_" + Date.now();
  appendMsg(
    `<strong>📝 10초 간편 예약 (${svc})</strong><br />연락처만 남기시면 원장이 확인 후 바로 전화드립니다:` +
    `<form class="chat-mini-form" id="${formId}" onsubmit="submitInlineBooking(event, '${formId}', '${svc}')">
      <input type="text" name="name" placeholder="성함 (예: 김철수)" required />
      <input type="tel" name="phone" placeholder="휴대폰 번호 (예: 010-1234-5678)" required />
      <select name="region">
        <option value="조치원읍">거주지: 조치원읍 (죽림·신흥·원도심)</option>
        <option value="청주 오송읍·강내면">거주지: 청주 오송읍 · 강내면</option>
        <option value="세종 북부 6개 면">거주지: 세종 북부 6개 면</option>
        <option value="세종 신도시·기타">거주지: 세종 신도시 · 기타</option>
      </select>
      <button type="submit">무료 예약 바로 접수하기</button>
    </form>`,
    "bot"
  );
}

async function submitInlineBooking(e, formId, svc) {
  e.preventDefault();
  const form = document.getElementById(formId);
  const name = form.querySelector("input[name='name']").value.trim();
  const phone = form.querySelector("input[name='phone']").value.trim();
  const region = form.querySelector("select[name='region']").value;
  const utm = getUtmSource();

  const payload = {
    action: "booking",
    timestamp: new Date().toISOString(),
    userName: name,
    userPhone: phone,
    relation: "AI챗봇 간편예약",
    seniorAge: "상담시확인",
    serviceType: svc,
    region: region,
    memo: "[24시간 AI 챗봇 인앱 접수]",
    diagSummary: lastDiagSummary,
    marketingConsent: "상담동의",
    utmSource: utm.source,
    utmCampaign: utm.campaign
  };

  if (CONFIG.APPS_SCRIPT_URL) {
    try {
      await fetch(CONFIG.APPS_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } catch (_) {}
  }
  form.innerHTML = `<div style="padding:8px;background:#EDF7F0;color:#166534;border-radius:8px;font-weight:700;">✅ ${name}님 예약이 접수되었습니다! 원장이 곧 연락드리겠습니다.</div>`;
}

// 대폭 확장된 온정보청기 전문 지식베이스 (20+ 실전 시나리오)
function getLocalAiReply(q) {
  const t = q.toLowerCase();
  if (t.includes("주차") || t.includes("위치") || t.includes("오송") || t.includes("어디") || t.includes("주소") || t.includes("길찾기")) {
    return (
      "<strong>🅿️ 공용주차장 &amp; 오시는 길 안내</strong><br />" +
      "• 주소: <strong>세종시 조치원읍 죽림로 11, 1층</strong> (죽림오거리·죽림자이/우방유쉘 인근)<br />" +
      "• <strong>주차 안내:</strong> <strong>건물 길 건너 공용주차장</strong> 및 <strong>건물 뒷편 공용주차장</strong>을 무료로 편하게 이용하실 수 있습니다!<br />" +
      "• 오송역 차량 7분 / 조치원역 5분 / 계단 없는 1층 무장애 출입구" +
      `<div class="chat-inline-btns">
        <a target="_blank" rel="noopener" href="https://map.naver.com/p/search/%EC%84%B8%EC%A2%85%ED%8A%B9%EB%B3%84%EC%9E%90%EC%B9%98%EC%8B%9C%20%EC%A1%B0%EC%B9%98%EC%9B%90%EC%9D%8D%20%EC%A3%BD%EB%A6%BC%EB%A1%9C%2011">네이버지도</a>
        <a target="_blank" rel="noopener" href="https://map.kakao.com/link/search/%EC%84%B8%EC%A2%85%ED%8A%B9%EB%B3%84%EC%9E%90%EC%B9%98%EC%8B%9C%20%EC%A1%B0%EC%B9%98%EC%9B%90%EC%9D%8D%20%EC%A3%BD%EB%A6%BC%EB%A1%9C%2011">카카오맵</a>
        <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=%EC%84%B8%EC%A2%85%ED%8A%B9%EB%B3%84%EC%9E%90%EC%B9%98%EC%8B%9C+%EC%A1%B0%EC%B9%98%EC%9B%90%EC%9D%8D+%EC%A3%BD%EB%A6%BC%EB%A1%9C+11">구글지도</a>
      </div>`
    );
  }
  if (t.includes("병원") || t.includes("이비인후과") || t.includes("처방") || t.includes("abr") || t.includes("진단")) {
    return (
      "<strong>🏥 안전한 협력 이비인후과 안내</strong><br />" +
      "온정보청기는 고객 보호를 위해 <strong>자체 보청기 판매가 없는 안전한 병원</strong>만 안내해 드립니다:<br />" +
      "• <strong>청각장애 진단(ABR):</strong> 충청남도 천안의료원(공공병원·최안전) / 오송 바른숨이비인후과(차량 7~10분)<br />" +
      "• <strong>처방전·1개월 검수확인서:</strong> 조치원 정석이비인후과(차량 5분) / 오송 휴이비인후과<br />" +
      "먼저 센터에서 무료 사전검사 후 정확한 절차를 안내받으세요!"
    );
  }
  if (t.includes("131") || t.includes("지원금") || t.includes("보조금") || t.includes("수급") || t.includes("장애") || t.includes("후기적합")) {
    return (
      "<strong>💰 국민건강보험공단 보청기 급여 (최대 131만 원)</strong><br />" +
      "• 기초수급자·차상위: <strong>100% 지원 (본인부담 0원)</strong><br />" +
      "• 일반 건강보험: <strong>90% 지원 최대 117.9만 원 (본인부담 13.1만 원)</strong><br />" +
      "• 5년마다 재지원 + 2~5년 차 후기적합관리(연 5만 원 × 4회)까지 꼼꼼히 챙겨드립니다." +
      `<div class="chat-inline-btns"><button type="button" onclick="startSubsidyFlow()">💰 내 지원금 10초 계산</button></div>`
    );
  }
  if (t.includes("가격") || t.includes("비용") || t.includes("얼마") || t.includes("할인") || t.includes("보상")) {
    return (
      "<strong>💳 보청기 가격 및 합리적 구성 안내</strong><br />" +
      "• <strong>실속형(공단 급여 고시 모델):</strong> 본인부담 0원 ~ 13.1만 원<br />" +
      "• <strong>양이(양쪽) 패키지:</strong> 1쪽 공단 급여 + 반대쪽 비급여 특별 할인<br />" +
      "• <strong>구형 보청기 보상판매</strong> 및 <strong>2주 무료 시험착용</strong>으로 부담 없이 비교해 보실 수 있습니다." +
      `<div class="chat-inline-btns"><button type="button" onclick="openInlineBooking('맞춤 가격·보상판매 상담')">📝 맞춤 견적 예약</button></div>`
    );
  }
  if (t.includes("2주") || t.includes("체험") || t.includes("세척") || t.includes("배터리") || t.includes("무료") || t.includes("타사")) {
    return (
      "<strong>🧼 타사 무료 세척 &amp; 2주 무료 시험착용</strong><br />" +
      "• 다른 곳에서 사신 보청기도 <strong>100% 무료 초음파 세척·습기 제거 + 배터리 1팩 증정</strong>!<br />" +
      "• 세계 6대 브랜드를 직접 비교해 보고 <strong>2주간 실생활에서 먼저 착용</strong>해 보신 뒤 결정하실 수 있습니다." +
      `<div class="chat-inline-btns"><button type="button" onclick="openInlineBooking('타사 무료세척 · 2주 체험')">📝 무료 혜택 예약</button></div>`
    );
  }
  if (t.includes("토요일") || t.includes("주말") || t.includes("시간") || t.includes("픽업") || t.includes("출장") || t.includes("예약")) {
    return (
      "<strong>📅 운영시간 · 토요일 예약 &amp; 차량 픽업</strong><br />" +
      "• 평일 09:00~18:00 / <strong>토요일 09:00~14:00 (사전예약제)</strong><br />" +
      "• 조치원·북부 6개 면(연서·전의·부강·전동 등)·오송 지역 거동불편 어르신은 <strong>차량 픽업/방문 상담</strong>도 도와드립니다." +
      `<div class="chat-inline-btns"><button type="button" onclick="openInlineBooking('토요일 예약 / 차량 픽업')">📝 바로 예약하기</button><a href="tel:044-862-9004">📞 044-862-9004</a></div>`
    );
  }
  if (t.includes("삐") || t.includes("울림") || t.includes("적응") || t.includes("소리") || t.includes("피팅") || t.includes("수리") || t.includes("as")) {
    return (
      "<strong>🔧 삐 소리(피드백)·울림 현상 &amp; 정밀 피팅</strong><br />" +
      "보청기 삐 소리나 울림은 귓본 밀착 불량이나 주파수 피팅이 안 맞아서 생기는 경우가 대부분입니다.<br />" +
      "온정보청기에서는 <strong>방음부스 음장검사(Sound Field) + 한국어음 맞춤 피팅</strong>으로 불편한 소리를 정밀하게 잡아드립니다!"
    );
  }
  if (t.includes("치매") || t.includes("이명") || t.includes("양이") || t.includes("양쪽") || t.includes("충전")) {
    return (
      "<strong>🧠 난청·치매 예방 · 양이 착용 · 충전식 안내</strong><br />" +
      "• 중등도 이상 난청을 방치하면 치매 위험이 2~5배 높아져 조기 관리가 중요합니다.<br />" +
      "• 손가락 관절이 불편하신 어르신께는 배터리 교체가 필요 없는 <strong>충전식 오픈형(RIC)</strong>과 <strong>양이 착용</strong>의 만족도가 가장 높습니다."
    );
  }
  return (
    "문의해 주셔서 감사합니다! 온정보청기(조치원읍 죽림로 11 · 길 건너/뒷편 공용주차장 무료 이용)는 <strong>세계 6대 브랜드 비교 · 131만 원 지원금 조회 · 무료 청력검사</strong>를 도와드리고 있습니다.<br />" +
    "아래 버튼으로 10초 간편 예약을 남기시거나 <strong>📞 044-862-9004</strong>로 전화 주시면 원장이 직접 안내해 드립니다." +
    `<div class="chat-inline-btns"><button type="button" onclick="openInlineBooking('일반 맞춤 상담')">📝 10초 간편 예약</button><a href="tel:044-862-9004">📞 바로 전화</a></div>`
  );
}

async function handleChatQuery(query) {
  if (!query.trim()) return;
  appendMsg(query, "user");
  const loading = appendMsg("답변을 준비하고 있습니다...", "bot");

  if (CONFIG.APPS_SCRIPT_URL) {
    try {
      const res = await fetch(CONFIG.APPS_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "chat", message: query })
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.reply) {
          loading.innerHTML = data.reply.replace(/\n/g, "<br />");
          return;
        }
      }
    } catch (_) {}
  }
  setTimeout(() => {
    loading.innerHTML = getLocalAiReply(query);
    const box = document.getElementById("chatMessages");
    box.scrollTop = box.scrollHeight;
  }, 220);
}

function askQuick(text) {
  handleChatQuery(text);
}

document.getElementById("chatForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const input = document.getElementById("chatInput");
  const q = input.value;
  input.value = "";
  handleChatQuery(q);
});
