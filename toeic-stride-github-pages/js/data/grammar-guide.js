// Comprehensive 24-Unit TOEIC High-Frequency Grammar Formulas & Exam Trap Guide

export const GRAMMAR_CATEGORIES = [
  { id: 'all', label: '全部考點 (24)' },
  { id: 'pos', label: '詞性與結構秒殺' },
  { id: 'verb', label: '時態・語態與主謂一致' },
  { id: 'clause', label: '連接詞・介系詞與子句' },
  { id: 'usage', label: '動名詞・不定詞與比較' },
  { id: 'trap', label: '聽讀實戰秒殺錦囊' }
];

export const GRAMMAR_UNITS = [
  // === 1. 詞性與結構秒殺 (pos) ===
  {
    id: 'g-01',
    cat: 'pos',
    freq: '每回必考 4–6 題',
    title: '01. 副詞位置四大黃金秒殺公式',
    formula: '① be + [adv.] + Vpp/adj.  ② 助動詞/have + [adv.] + V/Vpp  ③ S + Vi + [adv.]  ④ S + Vt + O + [adv.]',
    signals: ['-ly 字尾', 'thoroughly 徹底地', 'promptly 立即地', 'substantially 大幅地', 'visibly 明顯地', 'exclusively 專屬於'],
    summary: '當拿掉空格後，句子的「主詞＋動詞（＋受詞／補語）」已經完全完整時，空格 95% 必選 -ly 副詞來修飾動詞、分詞或形容詞。注意 friendly / costly / timely / likely 為形容詞而非副詞！',
    goodExample: 'All reimbursement claims submitted after Friday noon are [promptly] reviewed on Monday morning.',
    translation: '週五中午後送出的所有報帳申請，皆會於週一上午立即審核。',
    trapNote: '誤選陷阱：看到空格在 are 後面就誤選形容詞 prompt，忽略了後面還有過去分詞 reviewed（被審核），修飾過去分詞必須用副詞 promptly。',
    drillFilter: { part: 'part5', keyword: '副詞' }
  },
  {
    id: 'g-02',
    cat: 'pos',
    freq: '每回必考 3–5 題',
    title: '02. 名詞位置、複合名詞與「人 vs. 抽象名詞」陷阱',
    formula: '冠詞 (a/an/the) / 所有格 (their/its) / 形容詞 / 及物動詞後 ＋ [名詞 N]',
    signals: ['-tion / -sion / -ment / -ance / -ence / -ity / -sis（抽象或事物名詞）', '-er / -or / -ant / -ent / -ee / -ist（人稱可數名詞）'],
    summary: '多益最愛在選項同時放「人稱可數名詞（如 applicant / representative / assistant）」與「不可數抽象名詞（如 application / representation / assistance）」。若空格前「沒有」a / an / the / 所有格，且為單數型態，絕對不能選單數可數的「人」，必選不可數抽象名詞！',
    goodExample: 'Employees who need [assistance] navigating the new portal may contact the IT desk.',
    translation: '在操作新入口網站時需要協助的員工，可聯繫資訊服務台。',
    trapNote: '誤選陷阱：(C) assistant（助理）是單數可數名詞，不能單獨裸奔不加冠詞 an；正確答案為不可數名詞 assistance（協助）。另熟記複合名詞：safety regulations（安全規範）、customer satisfaction（客戶滿意度）。',
    drillFilter: { part: 'part5', keyword: '名詞' }
  },
  {
    id: 'g-03',
    cat: 'pos',
    freq: '每回必考 3–4 題',
    title: '03. 形容詞位置與連綴／不完全及物動詞補語',
    formula: '① 冠詞/所有格 + [adj.] + N  ② remain / become / prove / stay / feel + [adj.]  ③ keep / find / make + O + [adj.]',
    signals: ['-able / -ible / -ive / -ous / -al / -ic / -ful / -ent', 'remain competitive 保持競爭力', 'find the manual useful 覺得手冊實用'],
    summary: '除了放在名詞前修飾名詞外，多益極常考連綴動詞（remain, become, prove, appear, feel）後接形容詞作主詞補語，以及 keep / find / make / deem + 受詞 + 形容詞（受詞補語），切勿誤選副詞！',
    goodExample: 'Live Q&A sessions will be hosted so everyone feels [comfortable] using the new interface.',
    translation: '每週將舉辦線上問答，讓每位同仁都能自在地操作新介面。',
    trapNote: '誤選陷阱：看到中文翻譯「自在地」就選 comfortably，忘記 feel 是連綴動詞，後方必須接形容詞 comfortable 說明主詞狀態！',
    drillFilter: { part: 'part6', keyword: '' }
  },
  {
    id: 'g-04',
    cat: 'pos',
    freq: '每回必考 2–3 題',
    title: '04. 情緒分詞 V-ing vs. V-ed 與必背「例外形容詞」',
    formula: '事物「令人…」用 V-ing（encouraging results） ／ 人「感到…」用 V-ed（satisfied clients）',
    signals: ['例外純形容詞：experienced 經驗豐富的', 'qualified 合格的', 'dedicated 投入的', 'detailed 詳細的', 'proposed 擬議中的', 'revised 修訂後的', 'attached 隨信附上的'],
    summary: '一般情緒動詞修飾事物用 V-ing、修飾人用 V-ed；但多益有七大高頻「非情緒分詞形容詞」專門打破直覺：experienced technician（經驗豐富的技師）、detailed report（詳細報告）、revised schedule（修訂版時程）、designated area（指定區域）！',
    goodExample: 'Please review the [attached] invoice and remit payment within thirty days.',
    translation: '請審閱隨信附上的發票，並於三十天內匯款。',
    trapNote: '誤選陷阱：發票是「被附上」的，故用過去分詞 attached 修飾 invoice，不可選 attaching。',
    drillFilter: { part: 'part5', keyword: '分詞' }
  },
  {
    id: 'g-05',
    cat: 'pos',
    freq: '每回必考 2–3 題',
    title: '05. 代名詞格位、所有格代名詞與反身代名詞',
    formula: '主格 (they) + V ／ V/prep. + 受格 (them) ／ 所有格 (their) + N ／ 所有格代名詞 (theirs = their + N) 單獨使用',
    signals: ['by oneself = on one’s own 獨自憑自己', 'themselves 強調主詞親自', 'those who... 凡是…的人們'],
    summary: '先看空格後面「有沒有緊接名詞」：有名詞必選所有格（their / its / our）；沒有名詞但指「某人的東西」選所有格代名詞（theirs / ours / hers）。若句中主詞動詞受詞已完整，句尾放反身代名詞（herself / themselves）表「親自」。',
    goodExample: 'Ms. Tanaka decided to inspect the overseas assembly plant [herself] before signing the contract.',
    translation: '田中女士決定在簽約前親自視察海外組裝廠。',
    trapNote: '誤選陷阱：inspect the plant 已具備完整受詞，不可再填受格 her 或主格 she，應填反身代名詞 herself 作同位強調「親自」。',
    drillFilter: { part: 'part5', keyword: '代名詞' }
  },

  // === 2. 時態・語態與主謂一致 (verb) ===
  {
    id: 'g-06',
    cat: 'verb',
    freq: '每回必考 3–4 題',
    title: '06. 主詞與動詞單複數一致（介系詞片語干擾排除法）',
    formula: '真正主詞 N1 + [介系詞片語 of / in / with / along with + N2] + 動詞（單複數永遠看 N1！）',
    signals: ['Each / Every / Either / Neither + of + 複數N → 單數動詞', 'The number of N（…的數量）→ 單數動詞', 'A number of N（許多…）→ 複數動詞'],
    summary: '多益最愛在單數主詞後面塞一長串複數名詞片語（如 Each of the branch managers... 或 The quality of our electronic products...）騙你選複數動詞 are / have！解題時先把介系詞片語括號刪掉，抓出真正核心主詞 N1。',
    goodExample: 'Each of the twenty regional managers [is] required to submit an annual budget forecast.',
    translation: '二十位區域經理中的每一位，都必須提交年度預算預測。',
    trapNote: '誤選陷阱：看到 managers 就秒選 are，忽略真正主詞是單數的 Each（每一位），動詞必用單數 is！',
    drillFilter: { part: 'part5', keyword: '一致' }
  },
  {
    id: 'g-07',
    cat: 'verb',
    freq: '每回必考 3–4 題',
    title: '07. 多益時態秒殺時間軸（完成式＆時間副詞子句代未來）',
    formula: '① Since + 過去簡單式, S + have/has Vpp  ② By + 未來時間, S + will have Vpp  ③ When/Before/Once/As soon as + 現在式, 主句 will V',
    signals: ['over/for/in the past decade → have/has Vpp', 'by next Friday / by the time S + V → will have Vpp', 'prior to last month → had Vpp'],
    summary: '看到時間關鍵字直接秒殺時態！特別注意：在時間或條件副詞子句（when, before, after, once, as soon as, if, unless）裡面，就算指未來的事也「絕對不能用 will」，必須用「現在簡單式代替未來式」！',
    goodExample: '[Since] Ms. Chen joined the marketing division last spring, online sales have risen by 35%.',
    translation: '自從陳女士去年春天加入行銷部門以來，線上銷售額已成長 35%。',
    trapNote: '誤選陷阱：在 As soon as the shipment [arrives], we will notify you 中，不可選 will arrive！',
    drillFilter: { part: 'part5', keyword: '時態' }
  },
  {
    id: 'g-08',
    cat: 'verb',
    freq: '每回必考 3–4 題',
    title: '08. 主動語態 vs. 被動語態秒判法（含絕對無被動動詞）',
    formula: '及物動詞後「有受詞 N」→ 主動 ； 及物動詞後「無受詞（直接接 by / in / to / 句點）」→ 被動 be + Vpp',
    signals: ['絕對無被動的不及物動詞：occur 發生', 'take place 舉行', 'happen 發生', 'remain 保持', 'consist of 由…組成', 'expire 到期', 'arrive 抵達', 'rise 上升'],
    summary: '判斷主動或被動不只翻譯中文，更要看空格後方結構！但千萬小心八大不及物動詞（如 take place、expire、consist of、occur），它們在英文文法中「永遠不能寫成 be Vpp 被動語態」！',
    goodExample: 'The annual shareholders meeting will [take place] at the Harborview Hotel on May 18.',
    translation: '年度股東大會將於 5 月 18 日在港景飯店舉行。',
    trapNote: '誤選陷阱：中文常說「會議被舉行」而誤選 will be taken place，但 take place 是不及物片語，永遠用主動！',
    drillFilter: { part: 'part5', keyword: '被動' }
  },
  {
    id: 'g-09',
    cat: 'verb',
    freq: '金證必考 1–2 題',
    title: '09. 建議・要求・堅持・必要「that 子句省略 should 原形動詞」',
    formula: 'suggest / recommend / request / require / ask / insist / imperative / essential + that + S + (should) + [原形 V / be Vpp]',
    signals: ['recommend 建議', 'request 要求', 'insist 堅持', 'mandatory 強制性的', 'essential / vital / crucial 必要的', 'imperative 勢在必行的'],
    summary: '多益 800+ 分水嶺考題！當主要子句出現「建議、要求、命令、規定、重要必要」的動詞或形容詞時，後面 that 子句裡的助動詞 should 常被省略，導致第三人稱單數或過去式情境下，動詞竟然要填「原形動詞 V」（被動則填「原形 be + Vpp」）！',
    goodExample: 'The safety committee recommended that every visitor [wear] protective goggles in the lab.',
    translation: '安全委員會建議每位訪客在實驗室內皆須配戴護目鏡。',
    trapNote: '誤選陷阱：前面 recommended 是過去式，主詞 every visitor 又是單數，考生極易誤選 wore 或 wears，正解為省略 should 的原形 wear！',
    drillFilter: { part: 'part5', keyword: '假設' }
  },
  {
    id: 'g-10',
    cat: 'verb',
    freq: '每回常考 1–2 題',
    title: '10. 使役動詞與受詞補語句型（have / get / keep / leave）',
    formula: '① have / make / let + 人 + [原形 V]  ② have / get + 物 + [Vpp]（請人把某物處理好）  ③ allow / enable / require / advise + O + [to V]',
    signals: ['have the attorney review 請律師審閱', 'have travel expenses reimbursed 讓差旅費獲得核銷', 'enable users to track 讓使用者能夠追蹤'],
    summary: '區分「使役動詞（have/make/let + O + 原形V）」與「一般不完全及物動詞（allow/enable/encourage/require/remind/advise + O + to V）」！若受詞是「事物」且表被動完成，則用 have/get + 物 + Vpp。',
    goodExample: 'Ms. Lin had the corporate attorney [review] the lease termination clause.',
    translation: '林女士請公司法務律師審閱了租約提前解約條款。',
    trapNote: '誤選陷阱：把 had 當成一般動詞而誤選 to review，或沒看清 attorney 是主動審閱而誤選 reviewed。',
    drillFilter: { part: 'part5', keyword: '使役' }
  },

  // === 3. 連接詞・介系詞與子句 (clause) ===
  {
    id: 'g-11',
    cat: 'clause',
    freq: '每回必考 3–4 題',
    title: '11. 讓步轉折：連接詞 vs. 介系詞終極對照',
    formula: '[Although / Even though / Though / While / Whereas] + S + V  vs.  [Despite / In spite of / Notwithstanding] + N / V-ing',
    signals: ['Despite the fact that + S + V（加上 the fact that 後才可接子句！）', 'However / Nevertheless（副詞，後常接逗號，不可連接兩子句）'],
    summary: '第一步先看空格後面「有沒有動詞（是否為完整子句）」！有動詞選連接詞（Although / Even though）；只有名詞片語選介系詞（Despite / In spite of）。注意 However 是副詞而非連接詞，不能單靠逗號連接兩個句子！',
    goodExample: '[Despite] the severe thunderstorm near the hub airport, 92% of deliveries arrived on time.',
    translation: '儘管樞紐機場附近出現強烈雷雨，仍有 92% 的貨件準時送達。',
    trapNote: '誤選陷阱：the severe thunderstorm near the hub airport 看似很長，但裡面完全沒有動詞，只是名詞片語，故選介系詞 Despite 而非 Even though。',
    drillFilter: { part: 'part5', keyword: '連接詞' }
  },
  {
    id: 'g-12',
    cat: 'clause',
    freq: '每回必考 3–4 題',
    title: '12. 原因・期間・條件：連接詞 vs. 介系詞全表',
    formula: '原因：Because / Since / Now that / Given that + 子句  vs.  Because of / Due to / Owing to / Thanks to + N\n期間：While + 子句/V-ing  vs.  During + 特定名詞\n條件：Unless / Provided that / As long as / Once + 子句  vs.  Without / In case of + N',
    signals: ['Now that 既然', 'Provided (that) / Providing (that) 只要；倘若', 'In the event of + N / In the event that + S + V 萬一'],
    summary: '多益高分必背「長得像分詞但其實是連接詞／介系詞」的商用詞：Provided that / Providing that / Assuming that = If（連接詞，接子句）；Given that = Because（接子句），而單獨 Given + N 則是介系詞（考量到…）！',
    goodExample: '[Unless] the floor plan is approved by Wednesday, renovation work will be postponed.',
    translation: '除非平面圖在週三前獲得核准，否則裝修工程將會延後。',
    trapNote: '誤選陷阱：During 後面絕對不能接 V-ing（如 During staying X → 應改為 While staying），During 後只能接名詞（During the seminar）。',
    drillFilter: { part: 'part5', keyword: '連接詞' }
  },
  {
    id: 'g-13',
    cat: 'clause',
    freq: '每回必考 1–2 題',
    title: '13. 假設語氣三大句首倒裝秒殺公式（Should / Were / Had）',
    formula: '① [Should] + S + 原形 V (= If S should V)\n② [Were] + S + to V / N (= If S were...)\n③ [Had] + S + Vpp..., S + would have Vpp (= If S had Vpp)',
    signals: ['Should you have any questions 若您有任何問題', 'Should you encounter any discrepancy 若您遇到任何帳務出入', 'Had we known earlier 若我們早點知道'],
    summary: '多益商務書信結尾最愛考！當句首是空格，後面緊接「you + 原形動詞（無 s、無過去式）」且不是問句（句尾是句點）時，0.5 秒直接秒殺選 (A) Should！若後半句出現 would have Vpp，句首必選 Had！',
    goodExample: '[Should] you encounter any billing discrepancy on your statement, please contact us within 14 days.',
    translation: '若您在對帳單上發現任何帳務出入，請於 14 天內與我們聯繫。',
    trapNote: '誤選陷阱：若主詞是第三人稱單數（如 Should Mr. Carter [need] assistance），倒裝後動詞依然保持原形 need，不加 s！',
    drillFilter: { part: 'part5', keyword: '倒裝' }
  },
  {
    id: 'g-14',
    cat: 'clause',
    freq: '每回必考 2–3 題',
    title: '14. 關係代名詞（who / whom / whose / which）與關係副詞（where / when）',
    formula: '先行詞(人) + [who + V] / [whom + S + Vt]  ｜  先行詞(人/物) + [whose + 無冠詞名詞]\n先行詞(地點) + [where (= in/at which) + 完整子句]',
    signals: ['whose experience / whose headquarters', 'all of which / two of whom（注意有無連接詞 and！）'],
    summary: '看到空格後緊接一個「沒有 a / an / the 的名詞」且與前面先行詞有「所屬關係（某人的經驗、某公司的產品）」→ 秒選 whose！若先行詞是地點（hotel / office / hall），須檢查後面子句缺不缺受詞：缺受詞選 which，不缺受詞才選 where！',
    goodExample: 'Apex Logistics is recruiting technicians [whose] experience includes maintaining industrial 3D printers.',
    translation: '亞太物流正在招募具備工業 3D 列印機維護經驗的技術人員。',
    trapNote: '雙句陷阱：若兩句之間有 and（..., and two of [them] were hired），選代名詞 them；若無 and 僅有逗號（..., two of [whom] were hired），必選關代 whom！',
    drillFilter: { part: 'part5', keyword: '關係' }
  },
  {
    id: 'g-15',
    cat: 'clause',
    freq: '金證常考 1–2 題',
    title: '15. 名詞子句（what / that / whether）與複合關代（whoever / whichever）',
    formula: '[that] + 完整子句（無缺主受詞）  ｜  [what] (= the thing which) + 缺主詞或受詞的子句\n[whether] + 完整子句（是否…，可接 or not 或 to V，且可放介系詞後；if 不可放句首或介系詞後！）',
    signals: ['depend on whether...', 'regardless of whether...', 'whoever（後面緊接動詞作主詞） vs. whomever（後面緊接 S + Vt）'],
    summary: '區分 that 與 what：看後面的子句完不完整！完整用 that，缺主詞或受詞用 what。區分 whoever 與 whomever：看空格「後面」那個子句缺主詞還是受詞——空格後直接是動詞（如 [Whoever] registers first...），一律選主格 whoever！',
    goodExample: 'A complimentary travel mug will be given to [whoever] completes the feedback survey first.',
    translation: '凡是最先完成意見調查的人，皆可獲贈免費隨行杯一只。',
    trapNote: '誤選陷阱：看到介系詞 to 後面就誤選受格 whomever，忽略了後面緊接動詞 completes 缺的是主詞，故必選主格 whoever！',
    drillFilter: { part: 'part5', keyword: '代名詞' }
  },
  {
    id: 'g-16',
    cat: 'clause',
    freq: '每回必考 2–3 題',
    title: '16. 分詞構句與商務慣用分詞介系詞',
    formula: '[V-ing / Vpp ...], S + V  → 看逗號後面的「主詞 S」是主動做動作（選 V-ing）還是被動承受（選 Vpp）！',
    signals: ['慣用獨立介系詞（不看主詞）：Beginning / Starting + 日期（自…起）', 'Including 包含', 'Regarding / Concerning 關於', 'Following 在…之後'],
    summary: '句首沒有連接詞卻有逗號隔開兩部分時，考的是分詞構句：把逗號後面真正的主詞抓過來比對主動／被動（如 [Located] in downtown Seoul, the hotel offers... 飯店「位於／被座落於」用 Located）。另有 Beginning June 1 等固定商用分詞介系詞直接背誦！',
    goodExample: 'Attendees [enrolled] in the morning workshop should pick up their badges at Counter B.',
    translation: '已報名參加早場工作坊的與會者，請至 B 櫃檯領取名牌。',
    trapNote: '誤選陷阱：句中已有動詞 should pick up，不可再填動詞 enroll / enrolls，須用分詞片語 enrolled in... 後位修飾 Attendees。',
    drillFilter: { part: 'part5', keyword: '分詞' }
  },

  // === 4. 動名詞・不定詞與比較 (usage) ===
  {
    id: 'g-17',
    cat: 'usage',
    freq: '每回必考 2–3 題',
    title: '17. 超級陷阱：「介系詞 to + V-ing / 名詞」十大必背清單',
    formula: '以下片語中的 to 全部是「介系詞」，後面絕對不接原形動詞，必須接 [V-ing 動名詞] 或 [名詞]！',
    signals: [
      'look forward to 期待',
      'be committed to / be dedicated to / be devoted to 致力於',
      'contribute to 促成；貢獻於',
      'object to / be opposed to 反對',
      'be accustomed to / be used to 習慣於',
      'in addition to 除了…之外還',
      'prior to 在…之前',
      'lead to 導致',
      'when it comes to 談到…時'
    ],
    summary: '這是多益出題頻率最高、也最容易失分的陷阱！考生一看到 to 就反射選原形動詞（如 look forward to hear X），請務必將這九組「介系詞 to」刻進腦海，後面有受詞時一律選 V-ing（如 welcoming / supplying / managing）！',
    goodExample: 'We remain committed to [supplying] components of the highest caliber to our partners.',
    translation: '我們始終致力於為合作夥伴提供最高品質水準的零組件。',
    trapNote: '區分陷阱：be used to + V-ing（習慣於做某事） vs. used to + 原形 V（過去曾經做某事） vs. be used to + 原形 V（某物被用來做某事）！',
    drillFilter: { part: 'part5', keyword: '動名詞' }
  },
  {
    id: 'g-18',
    cat: 'usage',
    freq: '每回常考 2 題',
    title: '18. 商務動詞後接 V-ing vs. to V 必背分類表',
    formula: '只接 V-ing：postpone / delay / avoid / consider / suggest / recommend / finish / discontinue / mind + [V-ing]\n只接 to V：decide / plan / agree / offer / afford / fail / hesitate / manage / refuse + [to V]',
    signals: ['postpone holding 延後舉辦', 'consider relocating 考慮搬遷', 'hesitate to contact 猶豫聯繫', 'afford to upgrade 負擔得起升級'],
    summary: '多益特別偏愛考 postpone（延後）、consider（考慮）、suggest / recommend（建議，無受詞時接 V-ing！）與 discontinue（停止）後接動名詞 V-ing；而 fail（未能）、manage（設法做到）、afford（負擔得起）後接 to V。',
    goodExample: 'The board decided to postpone [opening] the flagship store until the subway line is completed.',
    translation: '董事會決定將旗艦店開幕延後至捷運線完工之後。',
    trapNote: '誤選陷阱：recommend 若直接接動作選 V-ing（recommend upgrading）；若接「人」則為 recommend + 人 + to V 或 recommend that S + (should) + 原形 V！',
    drillFilter: { part: 'part5', keyword: '字彙' }
  },
  {
    id: 'g-19',
    cat: 'usage',
    freq: '每回必考 1–2 題',
    title: '19. 對等相關連接詞配對與平行結構',
    formula: 'both A [and] B  ｜  either A [or] B  ｜  neither A [nor] B  ｜  not only A [but (also)] B  ｜  whether A [or] B',
    signals: ['A 與 B 詞性結構必須完全平行對稱（名詞對名詞、V-ing 對 V-ing、介系詞片語對介系詞片語）'],
    summary: '看到 Neither 秒找 nor；看到 Both 秒找 and（絕不選 as well as！）；看到 Either 秒找 or。同時注意平行對稱原則：例如 reducing costs and [improving] efficiency，and 前後必須同為 V-ing！',
    goodExample: 'Neither Mr. Carter [nor] the regional director was available to attend the briefing.',
    translation: '卡特先生與區域總監兩位皆無法出席簡報會。',
    trapNote: '動詞單複數補充：Both A and B 必接複數動詞；但 Either A or B / Neither A nor B / Not only A but also B 的動詞單複數「看靠近動詞的 B 決定」！',
    drillFilter: { part: 'part5', keyword: '對等' }
  },
  {
    id: 'g-20',
    cat: 'usage',
    freq: '每回常考 1–2 題',
    title: '20. 比較級修飾語（far / much / even）與數字時間介系詞',
    formula: '[much / far / even / still / a lot / significantly / substantially / considerably] + 比較級 (-er / more adj.)\n[注意] very / so / too / quite 只能修飾「原級」，絕對不能修飾比較級！',
    signals: ['no later than 最遲不超過（= by）', 'at least 至少', 'up to 多達…', 'as + 原級 + as（注意 as adj./adv. as 看動詞決定詞性）'],
    summary: '空格後面出現 more ... than 或 -er than 時，空格考的是「比較級加強修飾副詞」，必選 much / far / even / substantially / significantly，看到 very 直接刪掉！',
    goodExample: 'The upgraded assembly robots operate [far] more efficiently than the previous models.',
    translation: '升級後的組裝機器手臂運作效率遠高於舊款機型。',
    trapNote: '常考片語：no fewer than（不少於，修飾可數名詞） vs. no less than（不少於，修飾不可數／金額）；by Friday（在週五前截止） vs. until Friday（持續到週五為止）。',
    drillFilter: { part: 'part5', keyword: '副詞' }
  },

  // === 5. 聽讀實戰秒殺錦囊 (trap) ===
  {
    id: 'g-21',
    cat: 'trap',
    freq: 'Part 1 必殺技',
    title: '21. Part 1 照片題：「無人卻用 is/are being Vpp」必錯定律',
    formula: '畫面中「完全沒有人」或「人沒在碰該物品」時，選項聽到 [is / are being + Vpp（正在被…）] → 99% 直接刪除！\n靜態風景／物品擺設正解常為：[has / have been + Vpp（已經被擺好）] 或 [is / are + Vpp / prep.]',
    signals: ['is being rolled up 正在被捲起（陷阱）', 'are being loaded 正在被裝載（陷阱）', 'have been arranged 已經排好（狀態正解）', 'are parked / positioned 停放／置於（狀態正解）'],
    summary: 'Part 1 聽力最陰險的單字只有一個音節：being！只要照片裡的箱子沒人正在搬、窗簾沒人正在拉、螢幕沒人正在捲，聽到 being 就立刻畫叉淘汰！另外注意「整體 vs. 部分」陷阱（如 All of the chairs vs. Some chairs）。',
    goodExample: 'Merchandise [has been arranged] on multi-tiered shelves. (O 靜態完成狀態)',
    translation: '商品已整齊陳列於多層貨架上。',
    trapNote: '易混動詞：putting on（正在穿戴「動作」） vs. wearing（正穿著「狀態」）；照片中人已經戴著安全帽是 wearing a helmet，若唸 putting on a helmet 則為錯誤陷阱！',
    drillFilter: { part: 'part1', keyword: '' }
  },
  {
    id: 'g-22',
    cat: 'trap',
    freq: 'Part 2 必殺技',
    title: '22. Part 2 應答題：四大秒刪鐵則與高分「間接回答」套路',
    formula: '① Wh- 問句（Where/When/Who/Why/How）→ 聽到 Yes / No 開頭直接秒刪！\n② 選項出現與題目「一模一樣的單字或同音字（estimate / project / copy）」→ 85% 是誘答陷阱！\n③ 高分萬用正解：「我不知道／還沒確定／我去查一下／這要問某人」',
    signals: ['I’m not sure—let me check.', 'Actually, Ms. Park is handling that.', 'It depends on the budget.', 'Let me check my spam folder just in case.'],
    summary: 'Part 2 的關鍵在於「抓第一個字（疑問詞）＋刪去法」！尤其後半段第 20–31 題（包含否定疑問句 Didn’t...? 與直述句抱怨題），標準答案幾乎不正面回答，而是回答「我去確認一下／實際情況有變（Actually...）／提供下一步協助」。',
    goodExample: 'Q: The projector isn’t connecting to my laptop. → A: [I’ll call IT support at extension 310 right away.]',
    translation: '問：投影機連不上我的筆電。→ 答：我馬上撥分機 310 聯絡資訊支援人員。',
    trapNote: '聽見 projector，選項故意放 The project was completed under budget（相似音誘答），千萬別上當！',
    drillFilter: { part: 'part2', keyword: '' }
  },
  {
    id: 'g-23',
    cat: 'trap',
    freq: 'Part 6 必殺技',
    title: '23. Part 6 句子插入題：三大前後文破題線索',
    formula: '① 代名詞指涉（This / These / Such + N / They / Doing so）必指前一句剛提過的事物\n② 轉折與因果副詞（However / Consequently / Previously / In addition）鎖定邏輯轉向\n③ 時態與數字呼應（前句說延誤四天 → 插入句提緊急分批出貨方案）',
    signals: ['This initiative / Such measures', 'However, if you require...（彈性替代方案）', 'Previously, employees had to...（新舊制度對比）'],
    summary: 'Part 6 每篇必考 1 題「四選一完整句子插入題」。絕對不要只看空格前面，一定要讀「空格後面那一句」！同時刪除任何與整封信主題無關（如突然講公司創立歷史、天氣下雪、無關部門罰款）的選項。',
    goodExample: 'Previously, staff mailed paper forms. → 插入前句：[Moreover, the reimbursement process is now entirely digital.]',
    translation: '此外，核銷流程現已全面數位化。（完美銜接後句「以前員工必須郵寄紙本表格」的新舊對比！）',
    trapNote: '配速提醒：Part 6 每篇 4 題建議控制在 2 分鐘內完成，保留至少 52–55 分鐘給 Part 7 閱讀測驗！',
    drillFilter: { part: 'part6', keyword: '' }
  },
  {
    id: 'g-24',
    cat: 'trap',
    freq: 'Part 7 必殺技',
    title: '24. Part 7 閱讀測驗：同義字替換（Paraphrasing）與雙篇交叉定位',
    formula: '① 先讀題幹抓關鍵字（人名、日期、代碼、大寫專有名詞）再回原文掃讀，切勿從頭逐字默唸！\n② 正解 90% 會換字改寫（brochure → booklet、heavy luggage → bulky bags、complimentary → free of charge）\n③ NOT / TRUE 題先從最短的選項回推核對',
    signals: ['Net 30 = 開票後 30 天內付款', 'no later than = by 最遲在…之前', 'waive the fee = 免除費用', 'subject to availability = 視供應情況而定'],
    summary: '多益雙篇／三篇閱讀必考 1–2 題「跨篇交叉比對題」（例如：第一篇公告寫滿 $150 免運、第二篇訂單總額 $135 → 推論該客戶仍須付運費；或第一篇開票日 8/6 配 Net 30 → 推算到期日為 9/5）。善用「點字即查」累積同義替換敏感度！',
    goodExample: '原文：complimentary buffet breakfast → 正解選項改寫為：[Morning meals included at no extra cost]',
    translation: '原文「免費招待自助早餐」在正解選項中常同義改寫為「無須額外付費的早點」。',
    trapNote: '時間管理鐵律：Part 5 每題不超過 22 秒（30 題約 10 分鐘）、Part 6 四篇約 8 分鐘，把黃金 55 分鐘留給 Part 7！',
    drillFilter: { part: 'part7', keyword: '' }
  }
];
