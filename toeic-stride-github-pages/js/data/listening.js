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
    title: 'Part 1 照片描述：商務簡報與地圖講解情境',
    photoUrl: './assets/part1/p1-core-map-presentation.jpg',
    photoRemoteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Presentation_at_U.S._Embassy_Jerusalem.jpg/960px-Presentation_at_U.S._Embassy_Jerusalem.jpg',
    photoAlt: '簡報室內一名講者站立於投影幕旁，正伸手指向螢幕上的區域地圖向座位區聽眾說明',
    photoCredit: 'Wikimedia Commons · U.S. Embassy Jerusalem (CC BY-SA 2.0)',
    photoSourceUrl: 'https://commons.wikimedia.org/wiki/File:Presentation_at_U.S._Embassy_Jerusalem.jpg',
    sceneSvg: `
      <svg viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="簡報室中一位演講者正指著投影幕上的圖表，聽眾坐在座位區聆聽">
        <rect width="640" height="360" fill="#f3efe8"/>
        <rect x="240" y="26" width="340" height="186" rx="4" fill="#ffffff" stroke="#2c3e55" stroke-width="5"/>
        <rect x="230" y="18" width="360" height="12" rx="4" fill="#2c3e55"/>
        <circle cx="238" cy="142" r="20" fill="#334155"/>
        <path d="M210 170 Q238 164 262 172 L268 265 L208 265 Z" fill="#1b3b6f"/>
        <path d="M256 180 L316 142" stroke="#1b3b6f" stroke-width="12" stroke-linecap="round"/>
      </svg>
    `,
    audioLines: [
      { speaker: 'Narrator', text: 'Look at the picture marked number 1.', zh: '請看標示為第 1 題的照片。' },
      { speaker: 'Speaker A', text: '(A) A presenter is pointing at a map on the screen.', zh: '(A) 一名簡報者正指著螢幕上的地圖。' },
      { speaker: 'Speaker A', text: '(B) Workers are hanging curtains over the window.', zh: '(B) 工作人員正在窗戶上掛窗簾。' },
      { speaker: 'Speaker A', text: '(C) All of the chairs have been stacked against the wall.', zh: '(C) 所有的椅子都已經靠牆堆疊起來。' },
      { speaker: 'Speaker A', text: '(D) The projection screen is being rolled up.', zh: '(D) 投影幕正在被捲起來。' }
    ],
    questions: [
      {
        id: 'l-p1-01',
        part: 'part1',
        level: 'foundation',
        theme: 'office',
        blindOptions: true,
        numberLabel: '1',
        stem: 'Question #1: Listen to the four statements and select the one that best describes the photograph (商務簡報與地圖講解情境).',
        stemZh: '請聽四個敘述，選出最能適切描述照片內容的選項（商務簡報與地圖講解情境）。',
        options: [
          '(A) A presenter is pointing at a map on the screen.',
          '(B) Workers are hanging curtains over the window.',
          '(C) All of the chairs have been stacked against the wall.',
          '(D) The projection screen is being rolled up.'
        ],
        optionsZh: [
          '一名簡報者正指著螢幕上的地圖。',
          '工作人員正在窗戶上掛窗簾。',
          '所有的椅子都已經靠牆堆疊起來。',
          '投影幕正在被捲起來。'
        ],
        answer: 0,
        explanation: '照片右側站立的講者正伸手指向投影幕上的地圖（pointing at a map on the screen），座位區坐滿聽眾，故 (A) 正確。注意 (D) is being rolled up（正在被捲起）是多益 Part 1 針對靜態物品最常見的「現在進行被動式」陷阱。',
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
    title: 'Part 1 照片描述：倉儲物流與多層貨架（英式發音陷阱題）',
    photoUrl: './assets/part1/p1-warehouse-b.jpg',
    photoRemoteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Shelves_stocked_with_boxes_and_carts_in_a_spacious_warehouse_environment_during_daylight_hours.jpg/960px-Shelves_stocked_with_boxes_and_carts_in_a_spacious_warehouse_environment_during_daylight_hours.jpg',
    photoAlt: '寬敞倉庫內多層金屬貨架整齊擺滿紙箱貨物，前方走道停放著一排空手推車',
    photoCredit: 'Wikimedia Commons · Shixart1985 (CC BY 2.0)',
    photoSourceUrl: 'https://commons.wikimedia.org/wiki/File:Shelves_stocked_with_boxes_and_carts_in_a_spacious_warehouse_environment_during_daylight_hours.jpg',
    sceneSvg: `
      <svg viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="倉庫中整齊排列的多層貨架擺滿紙箱，走道旁停放著空推車">
        <rect width="640" height="360" fill="#eef1f4"/>
        <rect x="48" y="38" width="12" height="255" fill="#334155"/>
        <rect x="220" y="38" width="12" height="255" fill="#334155"/>
        <rect x="48" y="105" width="356" height="10" fill="#475569"/>
        <rect x="48" y="185" width="356" height="10" fill="#475569"/>
        <rect x="72" y="55" width="58" height="50" rx="3" fill="#d6a86c"/>
      </svg>
    `,
    audioLines: [
      { speaker: 'Narrator', text: 'Look at the picture marked number 2.', zh: '請看標示為第 2 題的照片。' },
      { speaker: 'Speaker B', text: '(A) A worker is pushing a loaded cart down the aisle.', zh: '(A) 一名工作人員正推著裝滿貨物的推車穿過走道。' },
      { speaker: 'Speaker B', text: '(B) Merchandise has been arranged on multi-tiered shelves.', zh: '(B) 貨品已經整齊排列在多層貨架上。' },
      { speaker: 'Speaker B', text: '(C) Safety helmets are hanging from hooks near the exit.', zh: '(C) 安全帽掛在出口附近的掛鉤上。' },
      { speaker: 'Speaker B', text: '(D) Cardboard boxes are being taped shut on the floor.', zh: '(D) 地板上的紙箱正在被膠帶封口。' }
    ],
    questions: [
      {
        id: 'l-p1-02',
        part: 'part1',
        level: 'gold',
        theme: 'manufacturing',
        blindOptions: true,
        numberLabel: '2',
        stem: 'Question #2: Listen to the four statements and select the one that best describes the photograph (倉儲物流與多層貨架).',
        stemZh: '請聽四個敘述，選出最能適切描述照片內容的選項（倉儲物流與多層貨架）。',
        options: [
          '(A) A worker is pushing a loaded cart down the aisle.',
          '(B) Merchandise has been arranged on multi-tiered shelves.',
          '(C) Safety helmets are hanging from hooks near the exit.',
          '(D) Cardboard boxes are being taped shut on the floor.'
        ],
        optionsZh: [
          '一名工作人員正推著裝滿貨物的推車穿過走道。',
          '貨品已經整齊排列在多層貨架上。',
          '安全帽掛在出口附近的掛鉤上。',
          '地板上的紙箱正在被膠帶封口。'
        ],
        answer: 1,
        explanation: '金色證書高頻句型「現在完成被動式（has been arranged）」用來描述物品已經擺放好的靜態結果：貨品已排列在多層貨架（multi-tiered shelves）上，故選 (B)。(A) 照片前景的推車全是空的且停放一排，並非有人正在推動。',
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
      { speaker: 'Speaker A', text: 'Where will the budget review take place this afternoon?', zh: '今天下午的預算審查會議將在哪裡舉行？' },
      { speaker: 'Speaker B', text: '(A) It has been moved to Room 304.', zh: '(A) 已經改到 304 室了。' },
      { speaker: 'Speaker B', text: '(B) Yes, I reviewed the figures yesterday.', zh: '(B) 是的，我昨天已經審閱過那些數據了。' },
      { speaker: 'Speaker B', text: '(C) About forty-five minutes long.', zh: '(C) 大約四十五分鐘長。' }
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
        translation: '今天下午的預算審查會議將在哪裡舉行？',
        stemZh: '今天下午的預算審查會議將在哪裡舉行？',
        options: [
          '(A) It has been moved to Room 304.',
          '(B) Yes, I reviewed the figures yesterday.',
          '(C) About forty-five minutes long.'
        ],
        optionsZh: [
          '已經改到 304 室了。',
          '是的，我昨天已經審閱過那些數據了。',
          '大約四十五分鐘長。'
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
      { speaker: 'Speaker A', text: 'Didn’t the supplier send us the revised cost estimate yet?', zh: '供應商還沒把修訂版成本估價單寄給我們嗎？' },
      { speaker: 'Speaker B', text: '(A) We estimate around two hundred guests.', zh: '(A) 我們預估大約有兩百位賓客。' },
      { speaker: 'Speaker B', text: '(B) Let me check my spam folder just in case.', zh: '(B) 我來檢查一下垃圾郵件匣以防萬一。' },
      { speaker: 'Speaker B', text: '(C) No, the factory tour starts at ten.', zh: '(C) 不，工廠導覽十點開始。' }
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
        translation: '供應商還沒把修訂版成本估價單寄給我們嗎？',
        stemZh: '供應商還沒把修訂版成本估價單寄給我們嗎？',
        options: [
          '(A) We estimate around two hundred guests.',
          '(B) Let me check my spam folder just in case.',
          '(C) No, the factory tour starts at ten.'
        ],
        optionsZh: [
          '我們預估大約有兩百位賓客。',
          '我來檢查一下垃圾郵件匣以防萬一。',
          '不，工廠導覽十點開始。'
        ],
        answer: 1,
        explanation: '否定疑問句「供應商還沒把修訂版估價單寄給我們嗎？」在多益後半段高分題中，標準答案往往不直接說 Yes/No，而是回應「我來查看看／我去問某人」：(B)「我來檢查一下垃圾郵件匣以防萬一」。(A) 故意重複 estimate 製造同音異義誘答。',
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
      {
        speaker: 'Woman',
        text: 'Hi Marcus, I just unpacked the crates for our booth at the Seattle Tech Expo tomorrow, and I couldn’t find the product brochures anywhere.',
        zh: '嗨 Marcus，我剛拆開明天西雅圖科技展攤位要用的貨箱，但到處都找不到產品宣傳摺頁。'
      },
      {
        speaker: 'Man',
        text: 'Oh no! Let me check the shipping log on my tablet... Ah, it looks like the third box containing the brochures is still sitting at our main office in Portland.',
        zh: '糟糕！讓我用平板查一下出貨紀錄……啊，裝有宣傳摺頁的第三個箱子似乎還留在我們波特蘭總公司。'
      },
      {
        speaker: 'Woman',
        text: 'Overnight courier won’t make it here before the exhibition floor opens at nine tomorrow morning.',
        zh: '隔夜快遞來不及在明早九點展場開放前送到這裡。'
      },
      {
        speaker: 'Man',
        text: 'Don’t worry. I have the high-resolution print files saved in our cloud drive. There’s a twenty-four-hour print shop right across from the convention center—I’ll call them now and place a rush order.',
        zh: '別擔心，我們的雲端硬碟裡存有高解析度印刷檔。會展中心正對面就有一家二十四小時印刷店——我現在打電話給他們下急件訂單。'
      }
    ],
    questions: [
      {
        id: 'l-p3-32',
        part: 'part3',
        level: 'foundation',
        theme: 'marketing',
        numberLabel: '32',
        stem: 'What problem does the woman mention?',
        stemZh: '這位女士提到什麼問題？',
        options: [
          '(A) The exhibition booth space is smaller than expected.',
          '(B) Some promotional booklets are missing from a shipment.',
          '(C) The convention center Wi-Fi network is not working.',
          '(D) Her flight to Seattle has been canceled.'
        ],
        optionsZh: [
          '展覽攤位的空間比預期還小。',
          '貨件中缺少了一些宣傳手冊。',
          '會展中心的無線網路無法連線。',
          '她飛往西雅圖的班機被取消了。'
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
        stemZh: '女士為何排除使用隔夜快遞？',
        options: [
          '(A) It exceeds the department’s marketing budget.',
          '(B) The Portland office is already closed for a holiday.',
          '(C) The package would not arrive before the event begins.',
          '(D) Fragile display monitors might get damaged in transit.'
        ],
        optionsZh: [
          '費用超出部門的行銷預算。',
          '波特蘭辦公室已因假日休館。',
          '包裹無法在活動開始前送達。',
          '易碎的展示螢幕可能會在運送途中受損。'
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
        stemZh: '這位男士接下來最可能做什麼？',
        options: [
          '(A) Drive back to Portland to pick up the box',
          '(B) Contact a nearby printing business for urgent service',
          '(C) Postpone the product demonstration until noon',
          '(D) Redesign the company logo on his tablet'
        ],
        optionsZh: [
          '開車回波特蘭取箱子',
          '聯繫附近的印刷店辦理急件服務',
          '將產品示範延後到中午',
          '在平板電腦上重新設計公司標誌'
        ],
        answer: 1,
        explanation: '「下一步行動題」鎖定對話結尾：男子說會展中心對面有一家 24 小時印刷店，「I’ll call them now and place a rush order.（我現在打電話給他們下急件訂單）」，place a rush order 即對應 (B) urgent service。',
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
      {
        speaker: 'Announcer',
        text: 'May I have your attention, please. Express Train 408 to Edinburgh, originally scheduled to depart from Platform 3 at 4:15, will now be boarding from Platform 9 at 4:40 due to a signal inspection along the northern track.',
        zh: '各位旅客請注意。原定 4 點 15 分自第 3 月台發車前往愛丁堡的 408 次特快列車，因北向軌道進行號誌檢查，將改於 4 點 40 分在第 9 月台登車。'
      },
      {
        speaker: 'Announcer',
        text: 'Platform 9 is accessible via the central pedestrian overpass near the ticket hall. Passengers traveling with heavy luggage or strollers are encouraged to use the glass elevators next to Café Aroma.',
        zh: '旅客可由售票大廳旁的中央行人天橋前往第 9 月台。攜帶大型行李或嬰兒推車的旅客，建議搭乘 Café Aroma 咖啡廳旁的透明電梯。'
      },
      {
        speaker: 'Announcer',
        text: 'Because of this twenty-five-minute delay, complimentary hot beverage vouchers are being distributed by station staff wearing blue vests on Platform 9. Simply show your digital or paper rail ticket to claim yours. Thank you for your patience.',
        zh: '由於本次延誤二十五分鐘，身穿藍色背心的站務人員正在第 9 月台發放免費熱飲兌換券。只需出示您的電子或紙本火車票即可領取，感謝您的耐心等候。'
      }
    ],
    questions: [
      {
        id: 'l-p4-71',
        part: 'part4',
        level: 'gold',
        theme: 'travel',
        numberLabel: '71',
        stem: 'What is causing the delay of Express Train 408?',
        stemZh: '是什麼原因導致 408 次特快列車延誤？',
        options: [
          '(A) Heavy snowfall near Edinburgh',
          '(B) A shortage of train conductors',
          '(C) A technical check on railway signaling equipment',
          '(D) Construction on the central pedestrian overpass'
        ],
        optionsZh: [
          '愛丁堡附近下大雪',
          '列車長人手不足',
          '鐵路號誌設備的技術檢查',
          '中央行人天橋正在施工'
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
        stemZh: '廣播建議哪些人搭乘 Café Aroma 旁的電梯？',
        options: [
          '(A) Station maintenance technicians',
          '(B) Passengers carrying bulky bags',
          '(C) First-class season ticket holders only',
          '(D) Delivery drivers unloading supplies'
        ],
        optionsZh: [
          '車站維修技術人員',
          '攜帶大型笨重行李的旅客',
          '僅限頭等艙定期票持有者',
          '正在卸貨的送貨司機'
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
        stemZh: '旅客如何領取免費飲品兌換券？',
        options: [
          '(A) By filling out a delay feedback form online',
          '(B) By presenting their train ticket to staff in blue vests',
          '(C) By upgrading to a quiet-coach seat at the ticket hall',
          '(D) By downloading the Café Aroma mobile app'
        ],
        optionsZh: [
          '在線上填寫誤點意見回饋表',
          '向身穿藍色背心的站務人員出示火車票',
          '在售票大廳升等至寧靜車廂座位',
          '下載 Café Aroma 手機應用程式'
        ],
        answer: 1,
        explanation: '末段說明穿著藍色背心的站務人員正在第 9 月台發放免費熱飲兌換券：「Simply show your digital or paper rail ticket to claim yours.」對應 (B)。',
        keyVocab: ['complimentary 免費贈送的', 'voucher 兌換券', 'claim 領取；申請']
      }
    ]
  }
];
export const LISTENING_SETS = [...CORE_LISTENING_SETS, ...EXTRA_LISTENING_SETS];
