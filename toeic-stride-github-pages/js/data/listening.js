import { EXTRA_LISTENING_SETS } from './question-bank-1500.js';

// Authentic TOEIC Listening Simulation Bank (Part 1 - Part 4)
// Supports US (en-US), British (en-GB), and Australian (en-AU) accents via Web Speech API.

const CORE_LISTENING_SETS = [
  // === PART 1: Photographs ===
  {
    id: 'l-p1-set1',
    part: 'part1',
    level: 'foundation',
    theme: 'office',
    accentHint: 'en-US',
    title: 'Part 1 照片描述：商務會議室簡報情境',
    sceneSvg: `
      <svg viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="會議室中一位演講者正指著投影幕上的長條圖，兩名同事坐在會議桌前做筆記">
        <rect width="640" height="360" fill="#f3efe8"/>
        <!-- Wall & Window -->
        <rect x="36" y="28" width="160" height="170" rx="6" fill="#dce8f2" stroke="#9ab0c4" stroke-width="4"/>
        <line x1="116" y1="28" x2="116" y2="198" stroke="#9ab0c4" stroke-width="3"/>
        <line x1="36" y1="113" x2="196" y2="113" stroke="#9ab0c4" stroke-width="3"/>
        <!-- Projection Screen with Bar Chart -->
        <rect x="240" y="26" width="340" height="186" rx="4" fill="#ffffff" stroke="#2c3e55" stroke-width="5"/>
        <rect x="230" y="18" width="360" height="12" rx="4" fill="#2c3e55"/>
        <line x1="280" y1="180" x2="540" y2="180" stroke="#64748b" stroke-width="3"/>
        <line x1="280" y1="62" x2="280" y2="180" stroke="#64748b" stroke-width="3"/>
        <rect x="308" y="126" width="36" height="54" rx="3" fill="#93b4d8"/>
        <rect x="368" y="98" width="36" height="82" rx="3" fill="#4f7cac"/>
        <rect x="428" y="68" width="36" height="112" rx="3" fill="#1b3b6f"/>
        <rect x="488" y="84" width="36" height="96" rx="3" fill="#d49b35"/>
        <!-- Standing Presenter pointing at chart -->
        <circle cx="238" cy="142" r="20" fill="#334155"/>
        <path d="M210 170 Q238 164 262 172 L268 265 L208 265 Z" fill="#1b3b6f"/>
        <!-- Arm pointing to chart -->
        <path d="M256 180 L316 142" stroke="#1b3b6f" stroke-width="12" stroke-linecap="round"/>
        <line x1="316" y1="142" x2="365" y2="112" stroke="#b45309" stroke-width="4" stroke-linecap="round"/>
        <!-- Conference Table -->
        <polygon points="90,262 560,262 605,336 45,336" fill="#c8a97e" stroke="#8c6d46" stroke-width="4"/>
        <!-- Laptop & Notebooks on table -->
        <polygon points="210,278 272,278 282,298 200,298" fill="#475569"/>
        <rect x="215" y="250" width="54" height="30" rx="3" fill="#e2e8f0" stroke="#334155" stroke-width="3"/>
        <rect x="395" y="280" width="48" height="28" rx="2" fill="#ffffff" stroke="#64748b" stroke-width="2"/>
        <!-- Seated Attendees -->
        <circle cx="155" cy="222" r="18" fill="#475569"/>
        <path d="M126 246 Q155 240 184 246 L190 292 L120 292 Z" fill="#3d6b58"/>
        <circle cx="470" cy="222" r="18" fill="#475569"/>
        <path d="M440 246 Q470 240 500 246 L506 292 L434 292 Z" fill="#526071"/>
      </svg>
    `,
    audioLines: [
      { speaker: 'Narrator', text: 'Look at the picture marked number 1.' },
      { speaker: 'Speaker A', text: '(A) A presenter is pointing at a chart on the screen.' },
      { speaker: 'Speaker A', text: '(B) Workers are hanging curtains over the window.' },
      { speaker: 'Speaker A', text: '(C) All of the chairs have been stacked against the wall.' },
      { speaker: 'Speaker A', text: '(D) The projection screen is being rolled up.' }
    ],
    questions: [
      {
        id: 'l-p1-01',
        part: 'part1',
        level: 'foundation',
        theme: 'office',
        blindOptions: true,
        numberLabel: '1',
        stem: 'Listen to the four statements and select the one that best describes the photograph.',
        options: [
          '(A) A presenter is pointing at a chart on the screen.',
          '(B) Workers are hanging curtains over the window.',
          '(C) All of the chairs have been stacked against the wall.',
          '(D) The projection screen is being rolled up.'
        ],
        answer: 0,
        explanation: '畫面中站立的簡報者手持指示棒指向投影幕上的長條圖，故 (A) 正確。注意 (D) is being rolled up（正在被捲起）是多益 Part 1 針對無人動作物品最常見的「現在進行被動式」陷阱！',
        keyVocab: ['point at 指向…', 'stack 堆疊', 'roll up 捲起來']
      }
    ]
  },
  {
    id: 'l-p1-set2',
    part: 'part1',
    level: 'gold',
    theme: 'manufacturing',
    accentHint: 'en-GB',
    title: 'Part 1 照片描述：倉儲物流與貨架盤點（英式發音陷阱題）',
    sceneSvg: `
      <svg viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="倉庫中整齊排列的多層貨架擺滿紙箱，一名戴安全帽的人員手持平板清點庫存，右側有一台停放的推車">
        <rect width="640" height="360" fill="#eef1f4"/>
        <rect x="0" y="285" width="640" height="75" fill="#cbd5e1"/>
        <!-- Shelving Rack Left & Center -->
        <rect x="48" y="38" width="12" height="255" fill="#334155"/>
        <rect x="220" y="38" width="12" height="255" fill="#334155"/>
        <rect x="392" y="38" width="12" height="255" fill="#334155"/>
        <rect x="48" y="105" width="356" height="10" fill="#475569"/>
        <rect x="48" y="185" width="356" height="10" fill="#475569"/>
        <rect x="48" y="265" width="356" height="10" fill="#475569"/>
        <!-- Boxes on shelves -->
        <rect x="72" y="55" width="58" height="50" rx="3" fill="#d6a86c" stroke="#9a6e38" stroke-width="2"/>
        <rect x="142" y="63" width="58" height="42" rx="3" fill="#d6a86c" stroke="#9a6e38" stroke-width="2"/>
        <rect x="248" y="52" width="64" height="53" rx="3" fill="#cfa063" stroke="#9a6e38" stroke-width="2"/>
        <rect x="72" y="132" width="62" height="53" rx="3" fill="#cfa063" stroke="#9a6e38" stroke-width="2"/>
        <rect x="246" y="135" width="55" height="50" rx="3" fill="#d6a86c" stroke="#9a6e38" stroke-width="2"/>
        <rect x="312" y="135" width="60" height="50" rx="3" fill="#d6a86c" stroke="#9a6e38" stroke-width="2"/>
        <rect x="78" y="212" width="70" height="53" rx="3" fill="#c79555" stroke="#9a6e38" stroke-width="2"/>
        <!-- Inspector with hard hat & clipboard/tablet -->
        <circle cx="458" cy="146" r="19" fill="#475569"/>
        <path d="M435 142 Q458 116 481 142 Z" fill="#eab308" stroke="#a16207" stroke-width="2"/>
        <path d="M432 172 Q458 166 484 172 L488 288 L428 288 Z" fill="#1e3a8a"/>
        <polygon points="438,172 478,172 482,235 434,235" fill="#facc15" opacity="0.85"/>
        <rect x="406" y="196" width="32" height="24" rx="3" fill="#1e293b" transform="rotate(-15 406 196)"/>
        <!-- Empty Hand Truck / Cart parked on right -->
        <line x1="542" y1="158" x2="542" y2="296" stroke="#334155" stroke-width="7" stroke-linecap="round"/>
        <line x1="542" y1="296" x2="604" y2="296" stroke="#334155" stroke-width="7" stroke-linecap="round"/>
        <circle cx="546" cy="304" r="14" fill="#1e293b"/>
      </svg>
    `,
    audioLines: [
      { speaker: 'Narrator', text: 'Look at the picture marked number 2.' },
      { speaker: 'Speaker B', text: '(A) A worker is pushing a loaded cart down the aisle.' },
      { speaker: 'Speaker B', text: '(B) Merchandise has been arranged on multi-tiered shelves.' },
      { speaker: 'Speaker B', text: '(C) Safety helmets are hanging from hooks near the exit.' },
      { speaker: 'Speaker B', text: '(D) Cardboard boxes are being taped shut on the floor.' }
    ],
    questions: [
      {
        id: 'l-p1-02',
        part: 'part1',
        level: 'gold',
        theme: 'manufacturing',
        blindOptions: true,
        numberLabel: '2',
        stem: 'Listen to the four statements and select the one that best describes the photograph.',
        options: [
          '(A) A worker is pushing a loaded cart down the aisle.',
          '(B) Merchandise has been arranged on multi-tiered shelves.',
          '(C) Safety helmets are hanging from hooks near the exit.',
          '(D) Cardboard boxes are being taped shut on the floor.'
        ],
        answer: 1,
        explanation: '金色證書高頻句型「現在完成被動式（has been arranged）」用來描述物品已經擺放好的靜態結果：貨品已排列在多層貨架（multi-tiered shelves）上，故選 (B)。(A) 推車是空的且停放一旁，並非正在推動。',
        keyVocab: ['multi-tiered 多層的', 'aisle 走道', 'tape shut 用膠帶封箱']
      }
    ]
  },

  // === PART 2: Question-Response ===
  {
    id: 'l-p2-set1',
    part: 'part2',
    level: 'foundation',
    theme: 'office',
    accentHint: 'en-US',
    title: 'Part 2 應答問題：會議地點變更（Where 疑問句間接回答）',
    audioLines: [
      { speaker: 'Speaker A', text: 'Where will the budget review take place this afternoon?' },
      { speaker: 'Speaker B', text: '(A) It has been moved to Room 304.' },
      { speaker: 'Speaker B', text: '(B) Yes, I reviewed the figures yesterday.' },
      { speaker: 'Speaker B', text: '(C) About forty-five minutes long.' }
    ],
    questions: [
      {
        id: 'l-p2-01',
        part: 'part2',
        level: 'foundation',
        theme: 'office',
        blindOptions: true,
        numberLabel: '7',
        stem: 'Question: [Spoken Audio Only — Click Play above]',
        spokenPrompt: 'Where will the budget review take place this afternoon?',
        options: [
          '(A) It has been moved to Room 304.',
          '(B) Yes, I reviewed the figures yesterday.',
          '(C) About forty-five minutes long.'
        ],
        answer: 0,
        explanation: '題目以 Where 詢問今天下午預算審查會在哪裡舉行（take place）。Wh- 疑問句絕對不能用 Yes / No 開頭回答，直接排除 (B)（且出現相似音字 review 陷阱）；(C) 回答的是時間長度（How long），故選 (A) 已改到 304 室。',
        keyVocab: ['take place 舉行', 'figures 數字；財務數據']
      }
    ]
  },
  {
    id: 'l-p2-set2',
    part: 'part2',
    level: 'gold',
    theme: 'finance',
    accentHint: 'en-AU',
    title: 'Part 2 應答問題：澳洲口音與「反問／轉介第三人」標準高分題型',
    audioLines: [
      { speaker: 'Speaker A', text: 'Didn’t the supplier send us the revised cost estimate yet?' },
      { speaker: 'Speaker B', text: '(A) We estimate around two hundred guests.' },
      { speaker: 'Speaker B', text: '(B) Let me check my spam folder just in case.' },
      { speaker: 'Speaker B', text: '(C) No, the factory tour starts at ten.' }
    ],
    questions: [
      {
        id: 'l-p2-02',
        part: 'part2',
        level: 'gold',
        theme: 'finance',
        blindOptions: true,
        numberLabel: '24',
        stem: 'Question: [Spoken Audio Only — Click Play above]',
        spokenPrompt: 'Didn’t the supplier send us the revised cost estimate yet?',
        options: [
          '(A) We estimate around two hundred guests.',
          '(B) Let me check my spam folder just in case.',
          '(C) No, the factory tour starts at ten.'
        ],
        answer: 1,
        explanation: '否定疑問句「供應商還沒把修訂版估價單寄給我們嗎？」在多益後半段高分題中，標準答案往往不直接說 Yes/No，而是回應「我來查看看／我去問某人」：(B)「我來檢查一下垃圾郵件匣以防萬一」。(A) 故意重複 estimate 製造同音異義誘答！',
        keyVocab: ['revised cost estimate 修訂版估價單', 'spam folder 垃圾郵件匣', 'just in case 以防萬一']
      }
    ]
  },

  // === PART 3: Conversations ===
  {
    id: 'l-p3-set1',
    part: 'part3',
    level: 'foundation',
    theme: 'marketing',
    accentHint: 'en-US',
    title: 'Part 3 簡短對話：商展攤位印刷品漏寄緊急處理',
    audioLines: [
      { speaker: 'Woman', text: 'Hi Marcus, I just unpacked the crates for our booth at the Seattle Tech Expo tomorrow, and I couldn’t find the product brochures anywhere.' },
      { speaker: 'Man', text: 'Oh no! Let me check the shipping log on my tablet... Ah, it looks like the third box containing the brochures is still sitting at our main office in Portland.' },
      { speaker: 'Woman', text: 'Overnight courier won’t make it here before the exhibition floor opens at nine tomorrow morning.' },
      { speaker: 'Man', text: 'Don’t worry. I have the high-resolution print files saved in our cloud drive. There’s a twenty-four-hour print shop right across from the convention center—I’ll call them now and place a rush order.' }
    ],
    questions: [
      {
        id: 'l-p3-32',
        part: 'part3',
        level: 'foundation',
        theme: 'marketing',
        numberLabel: '32',
        stem: 'What problem does the woman mention?',
        options: [
          '(A) The exhibition booth space is smaller than expected.',
          '(B) Some promotional booklets are missing from a shipment.',
          '(C) The convention center Wi-Fi network is not working.',
          '(D) Her flight to Seattle has been canceled.'
        ],
        answer: 1,
        explanation: '女子一開頭提到拆開商展貨箱時找不到產品宣傳冊（couldn’t find the product brochures anywhere），product brochures 同義替換為選項 (B) promotional booklets。',
        keyVocab: ['unpack 拆箱', 'brochure / booklet 宣傳摺頁／手冊', 'shipping log 出貨紀錄']
      },
      {
        id: 'l-p3-33',
        part: 'part3',
        level: 'foundation',
        theme: 'marketing',
        numberLabel: '33',
        stem: 'Why does the woman reject using an overnight courier?',
        options: [
          '(A) It exceeds the department’s marketing budget.',
          '(B) The Portland office is already closed for a holiday.',
          '(C) The package would not arrive before the event begins.',
          '(D) Fragile display monitors might get damaged in transit.'
        ],
        answer: 2,
        explanation: '女子說：「Overnight courier won’t make it here before the exhibition floor opens at nine tomorrow morning.」（隔夜快遞趕不上明早九點開展前送達），對應 (C)。',
        keyVocab: ['overnight courier 隔夜快遞', 'make it 及時趕上']
      },
      {
        id: 'l-p3-34',
        part: 'part3',
        level: 'foundation',
        theme: 'marketing',
        numberLabel: '34',
        stem: 'What will the man most likely do next?',
        options: [
          '(A) Drive back to Portland to pick up the box',
          '(B) Contact a nearby printing business for urgent service',
          '(C) Postpone the product demonstration until noon',
          '(D) Redesign the company logo on his tablet'
        ],
        answer: 1,
        explanation: '「下一步行動題」鎖定對話結尾！男子說會展中心對面有一家 24 小時印刷店，「I’ll call them now and place a rush order.（我現在打電話給他們下急件訂單）」，place a rush order 即對應 (B) urgent service。',
        keyVocab: ['high-resolution 高解析度的', 'place a rush order 下急件訂單']
      }
    ]
  },

  // === PART 4: Talks ===
  {
    id: 'l-p4-set1',
    part: 'part4',
    level: 'gold',
    theme: 'travel',
    accentHint: 'en-GB',
    title: 'Part 4 簡短獨白：鐵路車站月台變更與補償廣播（口語意圖題）',
    audioLines: [
      { speaker: 'Announcer', text: 'May I have your attention, please. Express Train 408 to Edinburgh, originally scheduled to depart from Platform 3 at 4:15, will now be boarding from Platform 9 at 4:40 due to a signal inspection along the northern track.' },
      { speaker: 'Announcer', text: 'Platform 9 is accessible via the central pedestrian overpass near the ticket hall. Passengers traveling with heavy luggage or strollers are encouraged to use the glass elevators next to Café Aroma.' },
      { speaker: 'Announcer', text: 'Because of this twenty-five-minute delay, complimentary hot beverage vouchers are being distributed by station staff wearing blue vests on Platform 9. Simply show your digital or paper rail ticket to claim yours. Thank you for your patience.' }
    ],
    questions: [
      {
        id: 'l-p4-71',
        part: 'part4',
        level: 'gold',
        theme: 'travel',
        numberLabel: '71',
        stem: 'What is causing the delay of Express Train 408?',
        options: [
          '(A) Heavy snowfall near Edinburgh',
          '(B) A shortage of train conductors',
          '(C) A technical check on railway signaling equipment',
          '(D) Construction on the central pedestrian overpass'
        ],
        answer: 2,
        explanation: '第一句廣播說明延誤原因為 due to a signal inspection along the northern track（北向軌道號誌檢查），signal inspection 同義替換為 (C) technical check on railway signaling equipment。',
        keyVocab: ['signal inspection 號誌檢查', 'pedestrian overpass 行人天橋']
      },
      {
        id: 'l-p4-72',
        part: 'part4',
        level: 'gold',
        theme: 'travel',
        numberLabel: '72',
        stem: 'Who is advised to use the elevators near Café Aroma?',
        options: [
          '(A) Station maintenance technicians',
          '(B) Passengers carrying bulky bags',
          '(C) First-class season ticket holders only',
          '(D) Delivery drivers unloading supplies'
        ],
        answer: 1,
        explanation: '第二段提到：「Passengers traveling with heavy luggage or strollers are encouraged to use the glass elevators next to Café Aroma.」heavy luggage 對應 (B) bulky bags。',
        keyVocab: ['stroller 嬰兒推車', 'bulky 大型笨重的']
      },
      {
        id: 'l-p4-73',
        part: 'part4',
        level: 'gold',
        theme: 'travel',
        numberLabel: '73',
        stem: 'How can passengers receive a free drink voucher?',
        options: [
          '(A) By filling out a delay feedback form online',
          '(B) By presenting their train ticket to staff in blue vests',
          '(C) By upgrading to a quiet-coach seat at the ticket hall',
          '(D) By downloading the Café Aroma mobile app'
        ],
        answer: 1,
        explanation: '末段說明穿著藍色背心的站務人員正在第 9 月台發放免費熱飲兌換券：「Simply show your digital or paper rail ticket to claim yours.」對應 (B)。',
        keyVocab: ['complimentary 免費贈送的', 'voucher 兌換券', 'claim 領取；申請']
      }
    ]
  }
];
export const LISTENING_SETS = [...CORE_LISTENING_SETS, ...EXTRA_LISTENING_SETS];
