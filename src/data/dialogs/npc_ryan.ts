import { DialogTree } from '@/types/dialog';

// ─── Ryan Chen — Dialog Trees ─────────────────────────────────────────────────
// Ryan is analytical + loyal. Full-stack specialist, comfortable wealth.
// His dialog arc: starts formal → becomes a partner figure if treated well →
//   turns adversarial if consistently dismissed.

export const ryanDialogTrees: DialogTree[] = [

  // ── Tree 1: First Day After Being Hired ───────────────────────────────────
  {
    id: 'ryan_hired_first_day',
    npcId: 'npc_ryan',
    title: 'Ryan — First Day (Hired)',
    oneTimeOnly: true,
    trigger: {
      type: 'auto',
      probabilityPerDay: 1.0, // fires next day guaranteed
      conditions: [
        { type: 'isHired', op: '==', value: true },
      ],
    },
    entryNodeId: 'r1_01',
    nodes: {
      r1_01: {
        id: 'r1_01',
        speaker: 'npc',
        emotion: 'nervous',
        text: 'Hei {playerName}... hari pertama nih. Honestly, agak nervous juga. Harapan kamu tinggi, dan saya tidak mau mengecewakan.',
        choices: [
          {
            id: 'r1_01_a',
            text: 'Santai aja, kamu pasti bisa. Saya percaya sama kamu.',
            next: 'r1_02a',
            consequences: [
              { type: 'modifyRelationship', delta: 5 },
              { type: 'setMood', value: 'happy' },
            ],
          },
          {
            id: 'r1_01_b',
            text: 'Ekspektasi saya memang tinggi. Tapi itu karena saya yakin kamu kompeten.',
            next: 'r1_02b',
            consequences: [
              { type: 'modifyRelationship', delta: 2 },
              { type: 'modifyNpcStress', delta: 5 },
            ],
          },
          {
            id: 'r1_01_c',
            text: 'Kalau kamu tidak perform, kamu bisa saya ganti kapan saja.',
            next: 'r1_02c',
            consequences: [
              { type: 'modifyRelationship', delta: -8 },
              { type: 'setMood', value: 'stressed' },
              { type: 'setMemoryFlag', flag: 'ryan_intimidated_by_player', value: true },
            ],
          },
        ],
      },

      r1_02a: {
        id: 'r1_02a',
        speaker: 'npc',
        emotion: 'happy',
        text: 'Terima kasih. Itu yang saya butuh denger. Semalam saya sudah review seluruh codebase dan punya beberapa ide untuk improve-nya kalau boleh.',
        next: 'r1_03',
      },

      r1_02b: {
        id: 'r1_02b',
        speaker: 'npc',
        emotion: 'hopeful',
        text: 'Fair enough. Saya akan kasih yang terbaik. Oh ya, semalam saya review codebase dan ada beberapa hal menarik yang mau saya share.',
        next: 'r1_03',
      },

      r1_02c: {
        id: 'r1_02c',
        speaker: 'npc',
        emotion: 'sad',
        text: '...oke. Saya paham. Saya akan fokus kerja.',
        isEnd: true,
      },

      r1_03: {
        id: 'r1_03',
        speaker: 'npc',
        emotion: 'curious',
        text: 'Boleh saya tanya sesuatu yang sedikit personal? Apa sebenarnya visi kamu buat project ini? Saya ingin pastikan kita aligned sebelum saya all-in.',
        choices: [
          {
            id: 'r1_03_a',
            text: 'Kita bangun produk yang benar-benar memberi dampak ke user. Uang itu konsekuensi, bukan tujuan.',
            next: 'r1_04a',
            consequences: [
              { type: 'modifyRelationship', delta: 10 },
              { type: 'gainSkillXp', skillId: 'sk_leadership', delta: 8 },
              { type: 'setMemoryFlag', flag: 'ryan_knows_vision_impact', value: true },
            ],
          },
          {
            id: 'r1_03_b',
            text: 'Yang penting scale cepat dan profitable. Impact bisa nyusul.',
            next: 'r1_04b',
            consequences: [
              { type: 'modifyRelationship', delta: 2 },
              { type: 'setMemoryFlag', flag: 'ryan_knows_vision_profit', value: true },
            ],
          },
          {
            id: 'r1_03_c',
            text: 'Kita cari titik temu antara impact dan profitability. Keduanya bisa berjalan beriringan.',
            subtext: '[Butuh Leadership ≥ 2]',
            condition: { type: 'playerSkill', skillId: 'sk_leadership', op: '>=', value: 2 },
            showIfFailed: true,
            next: 'r1_04c',
            consequences: [
              { type: 'modifyRelationship', delta: 15 },
              { type: 'gainSkillXp', skillId: 'sk_leadership', delta: 15 },
              { type: 'setMood', value: 'excited' },
              { type: 'setMemoryFlag', flag: 'ryan_knows_vision_balanced', value: true },
            ],
          },
        ],
      },

      r1_04a: {
        id: 'r1_04a',
        speaker: 'npc',
        emotion: 'excited',
        text: 'Itu yang ingin saya dengar. Kalau begitu, anggap saya partner, bukan sekadar employee. Saya akan proteksi codebase ini seperti milik saya sendiri.',
        next: 'r1_05_end',
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: 20 },
          { type: 'setMemoryFlag', flag: 'ryan_considers_self_partner', value: true },
        ],
      },

      r1_04b: {
        id: 'r1_04b',
        speaker: 'npc',
        emotion: 'neutral',
        text: 'Oke, realistis. Saya respect itu. Semoga nanti ada ruang buat kasih dampak yang lebih dari sekadar angka. Tapi saya akan kerja keras apapun visinya.',
        next: 'r1_05_end',
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: 5 },
        ],
      },

      r1_04c: {
        id: 'r1_04c',
        speaker: 'npc',
        emotion: 'excited',
        text: 'Luar biasa. Kamu pertama yang bilang itu dengan cara yang masuk akal. Biasanya orang pilih salah satu. Ini akan jadi project yang berbeda.',
        next: 'r1_05_end',
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: 25 },
          { type: 'modifyNpcOpenness', delta: 15 },
          { type: 'setMemoryFlag', flag: 'ryan_deeply_impressed', value: true },
        ],
      },

      r1_05_end: {
        id: 'r1_05_end',
        speaker: 'narrator',
        emotion: 'neutral',
        text: 'Ryan kembali ke workstation-nya dengan langkah lebih ringan dari sebelumnya.',
        isEnd: true,
      },
    },
  },

  // ── Tree 2: Unit Testing Concern ──────────────────────────────────────────
  {
    id: 'ryan_unit_testing_concern',
    npcId: 'npc_ryan',
    title: 'Ryan — Mengangkat Masalah Unit Testing',
    oneTimeOnly: true,
    trigger: {
      type: 'auto',
      probabilityPerDay: 0.18,
      conditions: [
        { type: 'isHired', op: '==', value: true },
        { type: 'relationship', op: '>=', value: 20 },
      ],
    },
    entryNodeId: 'r2_01',
    nodes: {
      r2_01: {
        id: 'r2_01',
        speaker: 'npc',
        emotion: 'neutral',
        text: 'Hey {playerName}, ada hal yang mau saya angkat soal project kita. Punya beberapa menit?',
        next: 'r2_02',
      },

      r2_02: {
        id: 'r2_02',
        speaker: 'npc',
        emotion: 'stressed',
        text: 'Jadi saya review codebase kita lagi tadi malam. Kita basically zero unit test coverage. Di early stage ini mungkin oke, tapi kalau kita terus scale tanpa ini... technical debt-nya bisa ngahancurin kita di Phase berikutnya. Ini bukan sekadar preferensi coding-nya saya — ini risiko bisnis nyata.',
        choices: [
          {
            id: 'r2_02_a',
            text: 'Good catch, Ryan. Ayo setup testing framework sekarang.',
            next: 'r2_03a',
            consequences: [
              { type: 'modifyRelationship', delta: 10 },
              { type: 'gainSkillXp', skillId: 'sk_technical', delta: 20 },
              { type: 'unlockSecret', secretId: 'ryan_s2' },
              { type: 'setMood', value: 'excited' },
              { type: 'setMemoryFlag', flag: 'ryan_unit_test_approved', value: true },
            ],
          },
          {
            id: 'r2_02_b',
            text: 'Nanti dulu, sekarang fokus deliver fitur. Testing bisa belakangan.',
            next: 'r2_03b',
            consequences: [
              { type: 'modifyRelationship', delta: -5 },
              { type: 'modifyNpcStress', delta: 12 },
              { type: 'setMood', value: 'disappointed' },
              { type: 'setMemoryFlag', flag: 'ryan_test_concern_deferred', value: true },
              { type: 'scheduleDialog', dialogId: 'ryan_test_followup_warning', daysFromNow: 7 },
            ],
          },
          {
            id: 'r2_02_c',
            text: 'Saya setuju itu risiko. Tapi apa kamu sudah punya plan testing yang konkret?',
            subtext: '[Butuh Technical ≥ 3]',
            condition: { type: 'playerSkill', skillId: 'sk_technical', op: '>=', value: 3 },
            showIfFailed: true,
            next: 'r2_03c',
            consequences: [
              { type: 'modifyRelationship', delta: 8 },
              { type: 'gainSkillXp', skillId: 'sk_technical', delta: 12 },
            ],
          },
        ],
      },

      r2_03a: {
        id: 'r2_03a',
        speaker: 'npc',
        emotion: 'excited',
        text: 'Serius? Makasih! Saya akan mulai setup Jest dan Cypress minggu ini. Ini salah satu alasan kenapa saya senang kerja sama kamu — kamu dengerin sebelum terlambat.',
        next: 'r2_04a_end',
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: 10 },
        ],
      },

      r2_03b: {
        id: 'r2_03b',
        speaker: 'npc',
        emotion: 'disappointed',
        text: '...oke. Saya catat. Semoga kita tidak nyesel nanti kalau ada bug production yang harusnya bisa dicegah. Saya akan tetap kerja.',
        isEnd: true,
      },

      r2_03c: {
        id: 'r2_03c',
        speaker: 'npc',
        emotion: 'impressed',
        text: 'Oh, kamu familiar sama testing? Bagus. Jadi plan saya: Jest untuk unit test, Cypress untuk E2E, dan Sentry untuk error monitoring production. Tapi kita perlu dedicate 2-3 sprint buat ini. Kamu rela sacrifice velocity short-term?',
        choices: [
          {
            id: 'r2_03c_a',
            text: 'Yes, quality over speed. Kita lakukan dengan benar dari awal.',
            next: 'r2_04c_yes',
            consequences: [
              { type: 'modifyRelationship', delta: 12 },
              { type: 'gainSkillXp', skillId: 'sk_technical', delta: 25 },
              { type: 'setMood', value: 'excited' },
              { type: 'modifyNpcLoyalty', delta: 15 },
              { type: 'setMemoryFlag', flag: 'ryan_unit_test_approved', value: true },
              { type: 'unlockSecret', secretId: 'ryan_s2' },
            ],
          },
          {
            id: 'r2_03c_b',
            text: 'Kita parallel aja — testing sambil develop fitur baru.',
            next: 'r2_04c_parallel',
            consequences: [
              { type: 'modifyRelationship', delta: 5 },
              { type: 'gainSkillXp', skillId: 'sk_technical', delta: 15 },
              { type: 'setMood', value: 'hopeful' },
              { type: 'setMemoryFlag', flag: 'ryan_unit_test_approved', value: true },
            ],
          },
        ],
      },

      r2_04a_end: {
        id: 'r2_04a_end',
        speaker: 'narrator',
        emotion: 'neutral',
        text: 'Ryan segera membuka laptop dan mulai research testing framework. Ada semangat baru di matanya.',
        isEnd: true,
      },

      r2_04c_yes: {
        id: 'r2_04c_yes',
        speaker: 'npc',
        emotion: 'excited',
        text: 'Perfect. Ini keputusan yang tepat. Saya akan mulai sprint testing mulai hari ini. Percayakan sama saya.',
        isEnd: true,
      },

      r2_04c_parallel: {
        id: 'r2_04c_parallel',
        speaker: 'npc',
        emotion: 'hopeful',
        text: 'Bisa dicoba, tapi jujur agak tricky. Kalau kualitas testing-nya turun karena dibagi, lebih baik fokus penuh. Tapi oke, kita coba dulu cara kamu.',
        isEnd: true,
      },
    },
  },

  // ── Tree 3a: Raise Request ────────────────────────────────────────────────
  {
    id: 'npc_ryan_raise_request',
    npcId: 'npc_ryan',
    title: 'Ryan — Minta Kenaikan Gaji',
    oneTimeOnly: false,
    trigger: {
      type: 'auto', // triggered by processNpcAutonomousEvents via scheduleDialog
      probabilityPerDay: 1.0,
      conditions: [
        { type: 'isHired', op: '==', value: true },
      ],
    },
    entryNodeId: 'rr_01',
    nodes: {
      rr_01: {
        id: 'rr_01',
        speaker: 'npc',
        emotion: 'nervous',
        text: 'Hei {playerName}... ada sesuatu yang mau saya bicarakan. Sudah cukup lama saya bekerja di sini, dan saya rasa kontribusi saya sudah berkembang signifikan. Saya berharap kita bisa diskusi soal salary saya.',
        choices: [
          {
            id: 'rr_01_a',
            text: 'Oke, apa yang kamu minta?',
            next: 'rr_02',
          },
          {
            id: 'rr_01_b',
            text: 'Sekarang bukan waktu yang tepat untuk diskusi ini.',
            next: 'rr_denied_soft',
            consequences: [
              { type: 'modifyRelationship', delta: -3 },
              { type: 'modifyNpcStress', delta: 8 },
            ],
          },
          {
            id: 'rr_01_c',
            text: 'Salary kamu sudah cukup. Saya tidak berencana naik.',
            next: 'rr_denied_hard',
            consequences: [
              { type: 'modifyRelationship', delta: -10 },
              { type: 'modifyNpcStress', delta: 15 },
              { type: 'setMood', value: 'angry' },
            ],
          },
        ],
      },

      rr_02: {
        id: 'rr_02',
        speaker: 'npc',
        emotion: 'hopeful',
        text: 'Jujur, saya sekarang dapat tawaran dari tempat lain. Tapi saya lebih suka tetap di sini. Kalau kita bisa sepakati angka yang wajar, saya tidak akan kemana-mana. Saya minta kenaikan sesuai kontribusi yang sudah saya kasih selama ini.',
        choices: [
          {
            id: 'rr_02_a',
            text: 'Setuju. Kamu layak mendapatkannya.',
            next: 'rr_accepted',
            consequences: [
              { type: 'modifyRelationship', delta: 15 },
              { type: 'setMood', value: 'excited' },
              { type: 'setMemoryFlag', flag: 'ryan_raise_accepted', value: true },
              { type: 'npcGrantRaise', npcId: 'npc_ryan' },
            ],
          },
          {
            id: 'rr_02_b',
            text: 'Bisa kita negotiate? Saya mau kasih naik, tapi tidak sebanyak yang kamu minta.',
            next: 'rr_negotiate',
            consequences: [
              { type: 'modifyRelationship', delta: 5 },
            ],
          },
          {
            id: 'rr_02_c',
            text: 'Saya tidak bisa sekarang. Budget lagi ketat.',
            next: 'rr_denied_budget',
            consequences: [
              { type: 'modifyRelationship', delta: -5 },
              { type: 'modifyNpcStress', delta: 10 },
            ],
          },
        ],
      },

      rr_negotiate: {
        id: 'rr_negotiate',
        speaker: 'npc',
        emotion: 'neutral',
        text: 'Hmm... oke. Saya appreciate kejujurannya. Berapa yang bisa kamu kasih sekarang?',
        choices: [
          {
            id: 'rr_neg_a',
            text: '10% naik dari sekarang, dan kita review lagi 30 hari ke depan.',
            next: 'rr_negotiate_ok',
            consequences: [
              { type: 'modifyRelationship', delta: 8 },
              { type: 'setMood', value: 'hopeful' },
              { type: 'setMemoryFlag', flag: 'ryan_raise_negotiated', value: true },
              { type: 'npcGrantRaise', npcId: 'npc_ryan', partial: 0.5 },
            ],
          },
          {
            id: 'rr_neg_b',
            text: 'Saya bisa kasih equity kecil sebagai kompensasi.',
            subtext: '[Butuh Leadership ≥ 4]',
            condition: { type: 'playerSkill', skillId: 'sk_leadership', op: '>=', value: 4 },
            showIfFailed: true,
            next: 'rr_equity_offer',
            consequences: [
              { type: 'modifyRelationship', delta: 12 },
              { type: 'setMood', value: 'excited' },
              { type: 'setMemoryFlag', flag: 'ryan_has_equity', value: true },
              { type: 'modifyNpcLoyalty', delta: 20 },
              { type: 'setMemoryFlag', flag: 'ryan_raise_negotiated', value: true },
            ],
          },
        ],
      },

      rr_negotiate_ok: {
        id: 'rr_negotiate_ok',
        speaker: 'npc',
        emotion: 'hopeful',
        text: 'Oke, fair. Saya pegang janji itu. Kalau 30 hari ke depan kamu tidak lupa, kita good. Saya tetap di sini.',
        isEnd: true,
      },

      rr_equity_offer: {
        id: 'rr_equity_offer',
        speaker: 'npc',
        emotion: 'excited',
        text: 'Equity? Serius? Saya tidak pernah expect itu. Kalau begitu kita sudah jauh melewati relasi employer-employee. Saya all-in.',
        isEnd: true,
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: 15 },
        ],
      },

      rr_accepted: {
        id: 'rr_accepted',
        speaker: 'npc',
        emotion: 'happy',
        text: 'Makasih, {playerName}. Ini yang saya butuhkan. Saya tidak akan pergi kemana-mana — ini bukan hanya soal angka, tapi tentang rasa dihargai.',
        isEnd: true,
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: 15 },
        ],
      },

      rr_denied_soft: {
        id: 'rr_denied_soft',
        speaker: 'npc',
        emotion: 'disappointed',
        text: '...oke. Saya mengerti. Tapi saya harap kita bisa bahas ini lagi nanti. Ini penting buat saya.',
        isEnd: true,
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: -5 },
        ],
      },

      rr_denied_hard: {
        id: 'rr_denied_hard',
        speaker: 'npc',
        emotion: 'angry',
        text: 'Baiklah. Saya catat itu. Jangan salahkan saya kalau suatu saat saya tidak ada lagi di sini.',
        isEnd: true,
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: -25 },
        ],
      },

      rr_denied_budget: {
        id: 'rr_denied_budget',
        speaker: 'npc',
        emotion: 'sad',
        text: 'Saya mengerti kalau memang kondisi keuangan tidak memungkinkan. Tapi saya juga punya kebutuhan. Kalau dalam 30 hari ke depan tidak ada perubahan... saya mungkin harus mempertimbangkan opsi lain.',
        isEnd: true,
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: -10 },
        ],
      },
    },
  },

  // ── Tree 3b: Quit Warning ─────────────────────────────────────────────────
  {
    id: 'npc_ryan_quit_warning',
    npcId: 'npc_ryan',
    title: 'Ryan — Mau Resign',
    oneTimeOnly: false,
    trigger: {
      type: 'auto',
      probabilityPerDay: 1.0,
      conditions: [
        { type: 'isHired', op: '==', value: true },
      ],
    },
    entryNodeId: 'rq_01',
    nodes: {
      rq_01: {
        id: 'rq_01',
        speaker: 'npc',
        emotion: 'sad',
        text: '{playerName}... ini bukan percakapan yang mudah. Saya harus jujur — saya sudah mulai mencari kesempatan lain. Situasi di sini terasa tidak sustainble untuk saya sekarang.',
        choices: [
          {
            id: 'rq_01_a',
            text: 'Tunggu. Apa yang bisa saya lakukan? Ceritakan dulu masalahnya.',
            next: 'rq_listen',
            consequences: [
              { type: 'modifyRelationship', delta: 5 },
            ],
          },
          {
            id: 'rq_01_b',
            text: 'Saya tidak mau kehilangan kamu. Apa yang kamu butuhkan?',
            next: 'rq_open',
            consequences: [
              { type: 'modifyRelationship', delta: 8 },
              { type: 'setMood', value: 'hopeful' },
            ],
          },
          {
            id: 'rq_01_c',
            text: 'Kalau sudah keputusan kamu, saya menghormati itu.',
            next: 'rq_accepted_quit',
            consequences: [
              { type: 'modifyRelationship', delta: 3 },
              { type: 'setMemoryFlag', flag: 'ryan_player_let_go', value: true },
            ],
          },
        ],
      },

      rq_listen: {
        id: 'rq_listen',
        speaker: 'npc',
        emotion: 'stressed',
        text: 'Jujur? Saya merasa terlalu banyak tekanan dan penghargaannya tidak sebanding. Bukan hanya soal uang — tapi soal arah. Saya mau pastikan saya masih percaya sama visi project ini sebelum memutuskan.',
        choices: [
          {
            id: 'rq_listen_a',
            text: 'Saya dengar kamu. Kita akan sesuaikan kondisi kerja dan salary kamu.',
            next: 'rq_convinced',
            consequences: [
              { type: 'modifyRelationship', delta: 12 },
              { type: 'npcGrantRaise', npcId: 'npc_ryan' },
              { type: 'npcClearQuit', npcId: 'npc_ryan' },
              { type: 'setMood', value: 'relieved' },
            ],
          },
          {
            id: 'rq_listen_b',
            text: 'Saya minta maaf kalau kamu merasa tidak dihargai. Ini tidak akan terulang.',
            subtext: '[Butuh Relationship ≥ 40]',
            condition: { type: 'relationship', op: '>=', value: 40 },
            showIfFailed: true,
            next: 'rq_convinced_appeal',
            consequences: [
              { type: 'modifyRelationship', delta: 15 },
              { type: 'npcClearQuit', npcId: 'npc_ryan' },
              { type: 'setMood', value: 'hopeful' },
              { type: 'modifyNpcLoyalty', delta: 10 },
            ],
          },
          {
            id: 'rq_listen_c',
            text: 'Saya tidak bisa janji apapun sekarang.',
            next: 'rq_might_leave',
            consequences: [
              { type: 'modifyNpcStress', delta: 10 },
              { type: 'modifyNpcLoyalty', delta: -10 },
            ],
          },
        ],
      },

      rq_open: {
        id: 'rq_open',
        speaker: 'npc',
        emotion: 'hopeful',
        text: 'Yang paling penting adalah saya merasa visi kita masih aligned. Dan... sedikit acknowledgement bahwa saya berkontribusi nyata di sini. Apakah kamu masih melihat masa depan saya di project ini?',
        choices: [
          {
            id: 'rq_open_a',
            text: 'Absolutely. Kamu adalah tulang punggung tim ini. Saya akan pastikan kompensasi mencerminkan itu.',
            next: 'rq_convinced',
            consequences: [
              { type: 'modifyRelationship', delta: 18 },
              { type: 'npcGrantRaise', npcId: 'npc_ryan' },
              { type: 'npcClearQuit', npcId: 'npc_ryan' },
              { type: 'setMood', value: 'excited' },
              { type: 'setMemoryFlag', flag: 'ryan_feels_valued', value: true },
            ],
          },
          {
            id: 'rq_open_b',
            text: 'Saya melihat masa depanmu di sini, tapi saya tidak bisa janji soal salary sekarang.',
            next: 'rq_maybe',
            consequences: [
              { type: 'modifyRelationship', delta: 5 },
              { type: 'modifyNpcLoyalty', delta: -5 },
            ],
          },
        ],
      },

      rq_convinced: {
        id: 'rq_convinced',
        speaker: 'npc',
        emotion: 'relieved',
        text: 'Oke. Itu yang ingin saya dengar. Saya akan tetap di sini. Terima kasih sudah tidak langsung melepas saya pergi — itu berarti banyak.',
        isEnd: true,
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: 10 },
        ],
      },

      rq_convinced_appeal: {
        id: 'rq_convinced_appeal',
        speaker: 'npc',
        emotion: 'moved',
        text: 'Kamu bilang itu... dan saya percaya kamu. Oke. Saya mau kasih kesempatan lagi. Tapi tolong jaga kata-kata itu ya.',
        isEnd: true,
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: 15 },
        ],
      },

      rq_might_leave: {
        id: 'rq_might_leave',
        speaker: 'npc',
        emotion: 'sad',
        text: 'Saya mengerti. Saya akan pikir ulang semuanya. Tapi kali ini saya serius — kalau tidak ada perubahan, saya akan pergi.',
        isEnd: true,
      },

      rq_maybe: {
        id: 'rq_maybe',
        speaker: 'npc',
        emotion: 'unsure',
        text: '...saya butuh lebih dari kata-kata sekarang. Beri saya waktu untuk memikirkannya. Saya masih di sini untuk sekarang.',
        isEnd: true,
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: -8 },
        ],
      },

      rq_accepted_quit: {
        id: 'rq_accepted_quit',
        speaker: 'npc',
        emotion: 'sad',
        text: 'Terima kasih karena menghormati keputusan saya. Saya akan selesaikan semua task yang sedang berjalan sebelum pergi. Semoga projectnya sukses, {playerName}.',
        isEnd: true,
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: 5 },
          { type: 'npcClearQuit', npcId: 'npc_ryan' },
        ],
      },
    },
  },

  // ── Tree 4: Follow-up Warning (Scheduled — triggered if testing was deferred) ─
  {
    id: 'ryan_test_followup_warning',
    npcId: 'npc_ryan',
    title: 'Ryan — Testing Warning Follow-up',
    oneTimeOnly: true,
    trigger: {
      type: 'auto',
      probabilityPerDay: 1.0,
      conditions: [
        { type: 'isHired', op: '==', value: true },
        { type: 'memoryFlag', flag: 'ryan_test_concern_deferred', op: '==', value: true },
      ],
    },
    entryNodeId: 'rf_01',
    nodes: {
      rf_01: {
        id: 'rf_01',
        speaker: 'npc',
        emotion: 'stressed',
        text: 'Eh {playerName}... masih ingat soal unit testing minggu lalu? Tadi ada edge case yang lolos ke production. Belum critical, tapi... ini yang saya khawatirkan.',
        choices: [
          {
            id: 'rf_01_a',
            text: 'Oke oke, kamu benar. Mulai sekarang kita setup testing.',
            next: 'rf_02_late_yes',
            consequences: [
              { type: 'modifyRelationship', delta: 5 },
              { type: 'gainSkillXp', skillId: 'sk_technical', delta: 15 },
              { type: 'setMood', value: 'hopeful' },
              { type: 'setMemoryFlag', flag: 'ryan_unit_test_approved', value: true },
            ],
          },
          {
            id: 'rf_01_b',
            text: 'Satu bug bukan alasan panik. Tetap fokus fitur.',
            next: 'rf_02_ignored',
            consequences: [
              { type: 'modifyRelationship', delta: -10 },
              { type: 'modifyNpcStress', delta: 20 },
              { type: 'setMood', value: 'angry' },
              { type: 'setMemoryFlag', flag: 'ryan_player_ignores_technical_concerns', value: true },
            ],
          },
        ],
      },

      rf_02_late_yes: {
        id: 'rf_02_late_yes',
        speaker: 'npc',
        emotion: 'relieved',
        text: 'Akhirnya. Terlambat tapi masih lebih baik daripada tidak sama sekali. Saya mulai setup hari ini.',
        isEnd: true,
      },

      rf_02_ignored: {
        id: 'rf_02_ignored',
        speaker: 'npc',
        emotion: 'betrayed',
        text: 'Oke. Saya sudah bilang. Ketika nanti ada masalah besar, saya harap kamu ingat percakapan ini.',
        isEnd: true,
        onShowConsequences: [
          { type: 'modifyNpcLoyalty', delta: -15 },
        ],
      },
    },
  },
];
