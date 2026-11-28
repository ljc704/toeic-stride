import { EXTRA_PART5_QUESTIONS, EXTRA_PART6_PASSAGES, EXTRA_PART7_PASSAGES } from './question-bank-1500.js';

// Authentic TOEIC Reading Question Bank (Part 5, Part 6, Part 7)
// Structured so every sub-question has a globally unique id for Mistake Notebook & Bookmarks.

const CORE_PART5_QUESTIONS = [
  {
    id: 'r-p5-01',
    part: 'part5',
    level: 'foundation',
    theme: 'office',
    category: '詞性辨析（副詞修飾動詞）',
    targetSeconds: 20,
    stem: 'All visitors must sign in at the reception desk and wear their guest badges ------- while inside the building.',
    options: [
      '(A) visible',
      '(B) visibly',
      '(C) visibility',
      '(D) envision'
    ],
    answer: 1,
    translation: '所有訪客皆須於接待櫃檯登記，並在大樓內全程將訪客證配戴於明顯可見處。',
    explanation: '空格前已有完整主詞動詞與受詞（wear their guest badges），句子結構完整，因此需填入副詞 (B) visibly（明顯可見地）來修飾動詞 wear。(A) 為形容詞，(C) 為名詞，(D) 為動詞。',
    keyVocab: ['reception desk 接待處', 'visibly 明顯地', 'guest badge 訪客識別證']
  },
  {
    id: 'r-p5-02',
    part: 'part5',
    level: 'foundation',
    theme: 'hr',
    category: '連接詞 vs. 介系詞',
    targetSeconds: 25,
    stem: '------- Ms. Chen joined the marketing division last spring, online engagement has increased by nearly 35 percent.',
    options: [
      '(A) During',
      '(B) Because of',
      '(C) Since',
      '(D) Despite'
    ],
    answer: 2,
    translation: '自從陳女士去年春天加入行銷部門以來，線上互動率已成長近 35%。',
    explanation: '空格後方為完整子句（Ms. Chen joined...，過去簡單式），主要子句為現在完成式（has increased），這是多益經典時態配對：「Since + 過去簡單式, 主要子句用現在完成式」，故選 (C) Since。(A)(B)(D) 皆為介系詞，後面只能接名詞或動名詞。',
    keyVocab: ['division 部門', 'engagement 互動率；參與度', 'nearly 將近']
  },
  {
    id: 'r-p5-03',
    part: 'part5',
    level: 'foundation',
    theme: 'finance',
    category: '代名詞格位',
    targetSeconds: 20,
    stem: 'Employees who wish to have ------- travel expenses reimbursed must submit original receipts by the fifth of each month.',
    options: [
      '(A) they',
      '(B) them',
      '(C) their',
      '(D) theirs'
    ],
    answer: 2,
    translation: '希望核銷差旅費的員工，必須在每月五日前繳交收據正本。',
    explanation: '空格後接名詞片語 travel expenses（差旅費），名詞前方需使用所有格形容詞修飾，故選 (C) their。(D) theirs 為所有格代名詞，後面不可再接名詞。',
    keyVocab: ['reimburse 核銷；報支', 'original receipt 收據正本']
  },
  {
    id: 'r-p5-04',
    part: 'part5',
    level: 'foundation',
    theme: 'travel',
    category: '商務字彙辨析',
    targetSeconds: 25,
    stem: 'Passengers are reminded to keep their personal belongings with them at all times and report any ------- baggage immediately.',
    options: [
      '(A) unattended',
      '(B) undecided',
      '(C) unaccustomed',
      '(D) unavailable'
    ],
    answer: 0,
    translation: '提醒旅客隨時隨身攜帶個人物品，若發現任何無人看管的行李請立即通報。',
    explanation: '機場與車站安全廣播固定搭配詞為 unattended baggage / luggage（無人看管的行李），故選 (A)。(B) 未決定的，(C) 不習慣的，(D) 無法取得的。',
    keyVocab: ['personal belongings 個人隨身物品', 'unattended 無人看管的', 'at all times 隨時']
  },
  {
    id: 'r-p5-05',
    part: 'part5',
    level: 'foundation',
    theme: 'manufacturing',
    category: '被動語態與時態',
    targetSeconds: 25,
    stem: 'Every forklift in the distribution center ------- by a certified mechanic once every six months.',
    options: [
      '(A) inspects',
      '(B) is inspected',
      '(C) inspecting',
      '(D) has inspected'
    ],
    answer: 1,
    translation: '物流中心內的每台堆高機每六個月都會由合格技師進行檢查。',
    explanation: '主詞 Every forklift（單數，且是「被檢查」的對象）搭配後方 by a certified mechanic 與頻率副詞 once every six months（表常態事實，用現在簡單式），因此選單數現在式被動語態 (B) is inspected。',
    keyVocab: ['distribution center 物流配送中心', 'certified 經認證合格的']
  },
  {
    id: 'r-p5-06',
    part: 'part5',
    level: 'foundation',
    theme: 'marketing',
    category: '介系詞搭配',
    targetSeconds: 20,
    stem: 'For customers dissatisfied ------- their purchase, Aura Home Goods offers a full refund within 30 days.',
    options: [
      '(A) at',
      '(B) with',
      '(C) from',
      '(D) among'
    ],
    answer: 1,
    translation: '對於對所購商品不滿意的顧客，Aura 家居用品提供 30 天內全額退費。',
    explanation: '固定介系詞搭配：be satisfied / dissatisfied with + 事物（對…感到滿意／不滿意），此處為形容詞片語後位修飾 customers，故選 (B) with。',
    keyVocab: ['dissatisfied with 對…不滿意', 'full refund 全額退費']
  },
  {
    id: 'r-p5-07',
    part: 'part5',
    level: 'gold',
    theme: 'office',
    category: '要求／建議動詞之假設語氣（原形動詞）',
    targetSeconds: 25,
    stem: 'The building management committee recommended that the lobby security system ------- upgraded before the end of the fiscal year.',
    options: [
      '(A) is',
      '(B) was',
      '(C) be',
      '(D) been'
    ],
    answer: 2,
    translation: '大樓管理委員會建議，大廳保全系統應於本會計年度結束前完成升級。',
    explanation: '金色證書必考文法！表示「建議、要求、命令、堅持」（recommend, suggest, request, require, insist, mandate）的動詞後接 that 子句時，子句動詞須省略 should 並使用「原形動詞」。此處為被動 (should) be upgraded，故選 (C) be！',
    keyVocab: ['recommend 建議', 'fiscal year 會計年度']
  },
  {
    id: 'r-p5-08',
    part: 'part5',
    level: 'gold',
    theme: 'finance',
    category: '高階連接詞與讓步子句',
    targetSeconds: 25,
    stem: '------- raw material costs rose sharply in the third quarter, Apex Ceramics managed to maintain its profit margins through automation.',
    options: [
      '(A) Notwithstanding',
      '(B) Even though',
      '(C) Provided that',
      '(D) Regardless of'
    ],
    answer: 1,
    translation: '儘管第三季原物料成本大幅上漲，Apex 陶瓷仍透過自動化成功維持了獲利率。',
    explanation: '空格後為完整子句（raw material costs rose sharply...），語意為「儘管…仍然…」，需選對等／從屬讓步連接詞 (B) Even though。(A) Notwithstanding 與 (D) Regardless of 為介系詞，後接名詞；(C) Provided that 意為「只要、假如」，語意不符。',
    keyVocab: ['sharply 大幅地', 'profit margin 利潤率', 'notwithstanding (prep.) 儘管']
  },
  {
    id: 'r-p5-09',
    part: 'part5',
    level: 'gold',
    theme: 'hr',
    category: '進階商務形容詞辨析',
    targetSeconds: 30,
    stem: 'Applicants for the chief compliance officer role will receive a salary ------- with their regulatory experience and professional credentials.',
    options: [
      '(A) commensurate',
      '(B) consecutive',
      '(C) confidential',
      '(D) complimentary'
    ],
    answer: 0,
    translation: '應徵法遵長一職的求職者，將獲得與其法規經驗及專業資歷相稱的薪資。',
    explanation: '多益 860+ 經典黃金片語：commensurate with...（與…相稱、成比例的），極常修飾 salary / remuneration。(B) 連續不斷的，(C) 機密的，(D) 免費贈送的。',
    keyVocab: ['compliance 法規遵循', 'commensurate with 與…相稱', 'consecutive 連續的']
  },
  {
    id: 'r-p5-10',
    part: 'part5',
    level: 'gold',
    theme: 'manufacturing',
    category: '分詞構句（主動 vs. 被動）',
    targetSeconds: 30,
    stem: '------- with heat-resistant polymer coatings, the new industrial valves can withstand temperatures exceeding 300 degrees Celsius.',
    options: [
      '(A) Treat',
      '(B) Treating',
      '(C) Treated',
      '(D) To treat'
    ],
    answer: 2,
    translation: '經過耐熱聚合物塗層處理後，這款新型工業閥門可承受超過攝氏 300 度的高溫。',
    explanation: '逗號後方主詞為 the new industrial valves（工業閥門），閥門是「被塗層處理（be treated with...）」，省略連接詞與主詞後形成過去分詞構句，故選 (C) Treated。',
    keyVocab: ['heat-resistant 耐熱的', 'withstand 承受；抵擋', 'exceed 超過']
  },
  {
    id: 'r-p5-11',
    part: 'part5',
    level: 'gold',
    theme: 'marketing',
    category: '否定副詞倒裝／強調副詞搭配',
    targetSeconds: 25,
    stem: 'Seldom ------- such an enthusiastic response to a beta test as we saw with our AI scheduling assistant last week.',
    options: [
      '(A) we have witnessed',
      '(B) have we witnessed',
      '(C) witnessed we',
      '(D) we witnessing'
    ],
    answer: 1,
    translation: '我們鮮少見證過像上週 AI 排程助理封測那樣熱烈的迴響。',
    explanation: '否定頻率副詞（Seldom, Rarely, Never, Hardly）置於句首強調時，後方主詞與助動詞必須「倒裝」（助動詞 + 主詞 + 動詞），現在完成式倒裝即為 (B) have we witnessed！',
    keyVocab: ['seldom 鮮少；難得', 'enthusiastic 熱烈的', 'witness 見證']
  },
  {
    id: 'r-p5-12',
    part: 'part5',
    level: 'gold',
    theme: 'travel',
    category: '介系詞片語辨析',
    targetSeconds: 25,
    stem: '------- municipal aviation regulations, all passengers must switch portable electronic devices to airplane mode prior to takeoff.',
    options: [
      '(A) In accordance with',
      '(B) On behalf of',
      '(C) In addition to',
      '(D) With exception of'
    ],
    answer: 0,
    translation: '依據民航法規，所有旅客皆須於起飛前將攜帶式電子裝置切換為飛航模式。',
    explanation: '後方接 regulations（法規、規定），表示「依照、符合…規定」的固定片語為 (A) In accordance with。(B) 代表某人，(C) 除了…之外還有，(D) 缺少冠詞 the 且語意相反。',
    keyVocab: ['in accordance with 依照；符合', 'on behalf of 代表…', 'prior to 在…之前']
  }
];

export const PART5_QUESTIONS = [...CORE_PART5_QUESTIONS, ...EXTRA_PART5_QUESTIONS];

const CORE_PART6_PASSAGES = [
  {
    id: 'r-p6-set1',
    part: 'part6',
    level: 'foundation',
    theme: 'hr',
    title: 'Part 6 內部公告：員工健康補助計畫升級',
    docType: 'MEMORANDUM',
    targetSeconds: 120,
    header: 'To: All Full-Time Staff\nFrom: Clara Jensen, Human Resources Director\nDate: October 14\nSubject: Updated Annual Wellness Subsidy',
    passageHtml: `
      <p>Starting November 1, Horizon Logistics will expand its employee wellness program to better support healthy lifestyles across all regional offices. Under the revised policy, full-time staff are <span class="blank-tag">[131]</span> to receive up to $400 per calendar year toward gym memberships, fitness classes, or ergonomic home-office equipment.</p>
      <p><span class="blank-tag">[132]</span>. Previously, employees had to mail paper forms to headquarters and wait up to six weeks for check processing.</p>
      <p>To claim your subsidy, simply upload a photo of your itemized receipt through the HR Self-Service Portal within 60 days of purchase. Approved claims <span class="blank-tag">[133]</span> directly to your next biweekly paycheck. Please contact the benefits team at ext. 402 if you need <span class="blank-tag">[134]</span> navigating the new portal.</p>
    `,
    questions: [
      {
        id: 'r-p6-131',
        part: 'part6',
        level: 'foundation',
        theme: 'hr',
        numberLabel: '131',
        stem: 'Select the best word for blank [131].',
        options: [
          '(A) eligible',
          '(B) probable',
          '(C) capable',
          '(D) optional'
        ],
        answer: 0,
        explanation: 'be eligible to + V（符合資格得以…），說明全職員工有資格每年領取最高 400 美元補助。(C) capable 後須接 of + V-ing。',
        keyVocab: ['wellness subsidy 健康津貼／補助', 'ergonomic 人體工學的']
      },
      {
        id: 'r-p6-132',
        part: 'part6',
        level: 'foundation',
        theme: 'hr',
        numberLabel: '132',
        stem: 'Select the best sentence for blank [132].',
        options: [
          '(A) Fitness classes will be held in the main cafeteria every Thursday.',
          '(B) In addition, the reimbursement process has been moved entirely online.',
          '(C) Temporary contractors should return their parking passes by Friday.',
          '(D) However, gym memberships are no longer covered under the plan.'
        ],
        answer: 1,
        explanation: '句子插入題看前後文線索！後一句提到「Previously（以前），員工必須郵寄紙本表格…」，下一段則說明「透過線上入口網站上傳收據照片即可」，因此 [132] 應填入承先啟後的 (B)「此外，核銷流程已全面改為線上辦理」。',
        keyVocab: ['reimbursement process 報帳核銷流程', 'entirely 完全地']
      },
      {
        id: 'r-p6-133',
        part: 'part6',
        level: 'foundation',
        theme: 'hr',
        numberLabel: '133',
        stem: 'Select the best verb form for blank [133].',
        options: [
          '(A) added',
          '(B) were adding',
          '(C) will be added',
          '(D) have added'
        ],
        answer: 2,
        explanation: '新制度自 11 月 1 日生效，且主詞 Approved claims（經核准的申請款項）是「被加進」下一次雙週薪資單中，應使用未來式被動語態 (C) will be added。',
        keyVocab: ['itemized receipt 列有明細的收據', 'biweekly paycheck 雙週薪資單']
      },
      {
        id: 'r-p6-134',
        part: 'part6',
        level: 'foundation',
        theme: 'hr',
        numberLabel: '134',
        stem: 'Select the best word for blank [134].',
        options: [
          '(A) assist',
          '(B) assisted',
          '(C) assistant',
          '(D) assistance'
        ],
        answer: 3,
        explanation: '動詞 need 後方需接名詞作受詞；need assistance (in) V-ing（在操作新網站上需要協助），選不可數名詞 (D) assistance（協助）。(C) assistant 為可數名詞「助理（人）」，單數前須有冠詞 an。',
        keyVocab: ['navigate 瀏覽；操作（網站）', 'assistance 協助']
      }
    ]
  },
  {
    id: 'r-p6-set2',
    part: 'part6',
    level: 'gold',
    theme: 'manufacturing',
    title: 'Part 6 供應商通知：精密零件交期調整與補償方案',
    docType: 'BUSINESS E-MAIL',
    targetSeconds: 135,
    header: 'To: k.takahashi@kestrelrobotics.jp\nFrom: m.lindqvist@nordicsensor.se\nDate: March 22\nSubject: Order #NS-8841 Shipment Update',
    passageHtml: `
      <p>Dear Mr. Takahashi,</p>
      <p>Thank you for your continued partnership with Nordic Sensor AB. I am writing regarding your recent order for 1,200 optical proximity sensors scheduled for dispatch on March 28. During our final quality-assurance testing this morning, our engineers detected a slight calibration variance in one batch of microchips. <span class="blank-tag">[135]</span> our stringent reliability standards, we have elected to replace the affected components rather than ship units that might underperform.</p>
      <p>Consequently, dispatch of your complete order will be delayed by four business days, with the new delivery date set for April 4. <span class="blank-tag">[136]</span>.</p>
      <p>To <span class="blank-tag">[137]</span> any inconvenience this brief delay may cause your assembly line, we are upgrading your shipment to express air freight at no additional charge and applying a 10% credit toward your next invoice. We value your trust and remain committed to <span class="blank-tag">[138]</span> components of the highest caliber.</p>
      <p>Sincerely,<br>Maja Lindqvist, Operations Manager</p>
    `,
    questions: [
      {
        id: 'r-p6-135',
        part: 'part6',
        level: 'gold',
        theme: 'manufacturing',
        numberLabel: '135',
        stem: 'Select the best phrase for blank [135].',
        options: [
          '(A) In keeping with',
          '(B) By means of',
          '(C) On the verge of',
          '(D) At the expense of'
        ],
        answer: 0,
        explanation: 'In keeping with...（為了符合／秉持著…一貫標準），語意為「秉持我們嚴格的可靠度標準，我們決定更換受影響零件」。(B) 藉由…手段，(C) 瀕臨…邊緣，(D) 犧牲…為代價。',
        keyVocab: ['in keeping with 符合；秉持', 'stringent 嚴格的', 'calibration 校準']
      },
      {
        id: 'r-p6-136',
        part: 'part6',
        level: 'gold',
        theme: 'manufacturing',
        numberLabel: '136',
        stem: 'Select the best sentence for blank [136].',
        options: [
          '(A) Please remit the overdue balance within five business days to avoid penalties.',
          '(B) However, if you require a partial shipment immediately, 750 verified units can leave our warehouse tomorrow.',
          '(C) Our Stockholm facility was founded over thirty years ago by local engineers.',
          '(D) Therefore, we have decided to discontinue the optical sensor product line permanently.'
        ],
        answer: 1,
        explanation: '前一句剛說明「整批訂單將延後四個工作天至 4 月 4 日送達」，緊接著提供彈性應變方案 (B)「然而，若貴司急需部分到貨，750 個已檢驗合格的零件明天即可出貨」，完美銜接商用客服邏輯。',
        keyVocab: ['partial shipment 分批／部分出貨', 'dispatch 發貨；派遣']
      },
      {
        id: 'r-p6-137',
        part: 'part6',
        level: 'gold',
        theme: 'manufacturing',
        numberLabel: '137',
        stem: 'Select the best verb for blank [137].',
        options: [
          '(A) offset',
          '(B) enforce',
          '(C) provoke',
          '(D) exaggerate'
        ],
        answer: 0,
        explanation: 'offset（抵銷、彌補），常見於「To offset any inconvenience / additional cost...（為彌補此延誤對貴產線可能造成的不便）」，後方接著免運升級空運與九折折抵方案。(B) 執法，(C) 引發，(D) 誇大。',
        keyVocab: ['offset 抵銷；彌補', 'air freight 空運貨運']
      },
      {
        id: 'r-p6-138',
        part: 'part6',
        level: 'gold',
        theme: 'manufacturing',
        numberLabel: '138',
        stem: 'Select the best form for blank [138].',
        options: [
          '(A) supply',
          '(B) supplied',
          '(C) supplying',
          '(D) supplier'
        ],
        answer: 2,
        explanation: '多益超級常考陷阱！be committed to / be dedicated to / look forward to 當中的 to 是「介系詞」而非不定詞！後面必須接名詞或動名詞 (V-ing)，加上後方有受詞 components，故選動名詞 (C) supplying！',
        keyVocab: ['be committed to + V-ing 致力於…', 'of the highest caliber 最高品質水準的']
      }
    ]
  }
];

export const PART6_PASSAGES = [...CORE_PART6_PASSAGES, ...EXTRA_PART6_PASSAGES];

const CORE_PART7_PASSAGES = [
  {
    id: 'r-p7-set1',
    part: 'part7',
    level: 'foundation',
    theme: 'travel',
    title: 'Part 7 單篇閱讀：商務研討會飯店訂房與接駁須知',
    docType: 'CONFERENCE NOTICE',
    targetSeconds: 180,
    documents: [
      {
        label: 'Notice — Pacific FinTech Forum Accommodations',
        contentHtml: `
          <h4>Pacific FinTech Forum • November 12–14</h4>
          <p><strong>Official Venue &amp; Partner Hotel:</strong> Harborview Grand Hotel, 480 Marina Boulevard</p>
          <p>Forum organizers have reserved a block of standard and deluxe rooms at a discounted corporate rate of <strong>$165 per night</strong> (regularly $220) for registered attendees. To secure this rate, reservations must be made using promotional code <strong>PFF26</strong> on the hotel’s website no later than <strong>October 25</strong>. Bookings made after this cutoff date will be subject to standard room rates and availability.</p>
          <p><strong>Included Perks:</strong> The group rate includes high-speed Wi-Fi, complimentary buffet breakfast in the Atrium Café from 6:30 A.M. to 9:30 A.M., and access to the 24-hour business lounge.</p>
          <p><strong>Airport Shuttle Service:</strong> A complimentary shuttle runs every 30 minutes between Terminal 2 (Curbside Zone C) and the Harborview Grand Hotel from 7:00 A.M. to 10:00 P.M. Attendees arriving outside these hours are advised to take the Metro Blue Line to Marina Station, located just two blocks west of the hotel.</p>
        `
      }
    ],
    questions: [
      {
        id: 'r-p7-147',
        part: 'part7',
        level: 'foundation',
        theme: 'travel',
        numberLabel: '147',
        stem: 'How can forum attendees obtain the discounted hotel rate?',
        options: [
          '(A) By paying the full hotel balance in cash upon arrival',
          '(B) By booking online with a specific code by October 25',
          '(C) By registering for at least four nights at the hotel',
          '(D) By calling the airport shuttle dispatcher in advance'
        ],
        answer: 1,
        explanation: '第一段明確指出：「To secure this rate, reservations must be made using promotional code PFF26 on the hotel’s website no later than October 25.」對應 (B) 在 10 月 25 日前使用指定代碼線上訂房。',
        keyVocab: ['corporate rate 企業優惠價', 'no later than 最遲不超過…', 'cutoff date 截止日期']
      },
      {
        id: 'r-p7-148',
        part: 'part7',
        level: 'foundation',
        theme: 'travel',
        numberLabel: '148',
        stem: 'What is NOT mentioned as being included in the group room rate?',
        options: [
          '(A) Morning meals at the Atrium Café',
          '(B) Wireless Internet service',
          '(C) Entry to the business lounge',
          '(D) Valet parking in the hotel garage'
        ],
        answer: 3,
        explanation: '第二段 Included Perks 列出包含高速 Wi-Fi (B)、Atrium Café 免費自助早餐 (A) 以及 24 小時商務休息室使用權 (C)，並未提及代客泊車（Valet parking），故選 (D)。',
        keyVocab: ['perk 額外福利／禮遇', 'complimentary 免費招待的', 'valet parking 代客泊車']
      },
      {
        id: 'r-p7-149',
        part: 'part7',
        level: 'foundation',
        theme: 'travel',
        numberLabel: '149',
        stem: 'What is suggested for an attendee whose flight lands at 11:15 P.M.?',
        options: [
          '(A) Waiting at Curbside Zone C for the midnight shuttle',
          '(B) Taking public rail transit to Marina Station',
          '(C) Requesting a reimbursement voucher from forum organizers',
          '(D) Checking into an airport hotel for the first night'
        ],
        answer: 1,
        explanation: '推論與細節對照題：免費機場接駁車營運時間為 7:00 A.M. 至 10:00 P.M.；11:15 P.M. 抵達已超過營運時段（outside these hours），末句建議改搭 Metro Blue Line 至 Marina Station，對應 (B) 搭乘大眾軌道運輸工具。',
        keyVocab: ['curbside 航廈路緣乘車處', 'be advised to 建議…']
      }
    ]
  },
  {
    id: 'r-p7-set2',
    part: 'part7',
    level: 'gold',
    theme: 'finance',
    title: 'Part 7 雙篇閱讀：企業採購請款單與帳務差異回報信（交叉比對題組）',
    docType: 'DOUBLE PASSAGE • INVOICE & E-MAIL',
    targetSeconds: 240,
    documents: [
      {
        label: 'Document 1 — Commercial Invoice #INV-3092',
        contentHtml: `
          <h4>Crestline Office Furnishings • Invoice #INV-3092</h4>
          <p><strong>Billed To:</strong> Veridian Architecture Group, 900 Elm Street, Suite 600<br>
          <strong>Invoice Date:</strong> August 6 &nbsp;|&nbsp; <strong>Payment Terms:</strong> Net 30</p>
          <table class="doc-table">
            <thead>
              <tr><th>Item Code</th><th>Description</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr>
            </thead>
            <tbody>
              <tr><td>CH-410</td><td>AeroMesh Ergonomic Task Chair (Slate Gray)</td><td>20</td><td>$250</td><td>$5,000</td></tr>
              <tr><td>DK-205</td><td>Motorized Standing Desk (Walnut, 160 cm)</td><td>10</td><td>$480</td><td>$4,800</td></tr>
              <tr><td>AC-112</td><td>Dual Monitor Arm Clamp</td><td>10</td><td>$70</td><td>$700</td></tr>
              <tr><td colspan="4"><strong>White-Glove Assembly &amp; Delivery Fee</strong> (Waived on orders over $10,000 before tax)</td><td><strong>$350</strong></td></tr>
              <tr><td colspan="4"><strong>Total Amount Due</strong></td><td><strong>$10,850</strong></td></tr>
            </tbody>
          </table>
          <p class="doc-footnote">*Note: Loyalty Tier-2 clients automatically receive a 10% volume discount when ordering 15 or more seating items.</p>
        `
      },
      {
        label: 'Document 2 — E-mail from Accounts Payable',
        contentHtml: `
          <p><strong>To:</strong> billing@crestlinefurnishings.com<br>
          <strong>From:</strong> d.kovacs@veridianarch.com<br>
          <strong>Date:</strong> August 8<br>
          <strong>Subject:</strong> Discrepancy on Invoice #INV-3092</p>
          <p>Dear Crestline Billing Team,</p>
          <p>All furniture items from our August 4 delivery arrived in pristine condition, and our architects are delighted with the walnut desks. However, while reviewing Invoice #INV-3092 for approval, I noticed two billing discrepancies.</p>
          <p>First, our order subtotal for merchandise alone exceeds your threshold for free delivery and on-site assembly, yet the $350 fee still appears on the statement. Second, Veridian Architecture Group has been a Loyalty Tier-2 client since last January, and the applicable volume discount was not applied to the task chairs.</p>
          <p>Could you please issue an amended invoice reflecting both adjustments? As soon as we receive the revised statement, we will schedule an electronic funds transfer well ahead of the due date.</p>
          <p>Best regards,<br>Daniel Kovacs, Accounts Payable Specialist</p>
        `
      }
    ],
    questions: [
      {
        id: 'r-p7-186',
        part: 'part7',
        level: 'gold',
        theme: 'finance',
        numberLabel: '186',
        stem: 'Why does Mr. Kovacs believe the $350 fee should be removed?',
        options: [
          '(A) Veridian’s own maintenance staff assembled the furniture.',
          '(B) Two of the motorized standing desks arrived with surface scratches.',
          '(C) The pre-tax merchandise total was more than $10,000.',
          '(D) Loyalty Tier-2 members receive free shipping on all orders regardless of size.'
        ],
        answer: 2,
        explanation: '交叉比對題！請款單註明訂單稅前滿 $10,000 免收 $350 組裝運送費（Waived on orders over $10,000），而三項商品小計為 $5,000 + $4,800 + $700 = $10,500（超過 $10,000），Kovacs 先生於信中第二段指出商品小計已超過免運門檻（exceeds your threshold），故選 (C)。',
        keyVocab: ['waive 免除（費用或規定）', 'threshold 門檻', 'discrepancy 帳目出入']
      },
      {
        id: 'r-p7-187',
        part: 'part7',
        level: 'gold',
        theme: 'finance',
        numberLabel: '187',
        stem: 'Which item on the invoice qualifies for the Loyalty Tier-2 discount?',
        options: [
          '(A) CH-410',
          '(B) DK-205',
          '(C) AC-112',
          '(D) None of the items'
        ],
        answer: 0,
        explanation: '雙篇細節推理：Document 1 底部註腳寫道「訂購 15 張以上座椅類商品（seating items）享 9 折優惠」，Document 2 提到折扣未套用在 task chairs（辦公椅，訂購數量 20 張 ≥ 15），對照表格辦公椅品項代碼即為 (A) CH-410！',
        keyVocab: ['volume discount 大量採購折扣', 'seating items 座椅類商品']
      },
      {
        id: 'r-p7-188',
        part: 'part7',
        level: 'gold',
        theme: 'finance',
        numberLabel: '188',
        stem: 'In Document 2, paragraph 3, line 1, the word "amended" is closest in meaning to',
        options: [
          '(A) confidential',
          '(B) corrected',
          '(C) estimated',
          '(D) itemized'
        ],
        answer: 1,
        explanation: '同義字彙題：an amended invoice 與下一句的 the revised statement 呼應，意指「修正後的請款單」，故與 (B) corrected 最接近。',
        keyVocab: ['amend 修訂；更正', 'electronic funds transfer 電子資金轉帳']
      },
      {
        id: 'r-p7-189',
        part: 'part7',
        level: 'gold',
        theme: 'finance',
        numberLabel: '189',
        stem: 'By what date was the original invoice payment due?',
        options: [
          '(A) August 8',
          '(B) August 20',
          '(C) September 5',
          '(D) September 30'
        ],
        answer: 2,
        explanation: '商業條款計算：Invoice Date 為 August 6（8 月 6 日），Payment Terms 為 Net 30（開票日起 30 天內付清）。8 月有 31 天，8 月 6 日往後推算 30 天即為 9 月 5 日 (C) September 5！',
        keyVocab: ['Net 30 開票後 30 天內付款', 'well ahead of 遠早於…']
      }
    ]
  }
];

export const PART7_PASSAGES = [...CORE_PART7_PASSAGES, ...EXTRA_PART7_PASSAGES];
