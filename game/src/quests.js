// quests.js — Arus Rimba: the six-stage Festival Arus quest chain and its dialogue.
'use strict';

// Each stage: HUD text, where the golden marker points, and who to talk to.
AR.QUESTS = [
  {
    name: '1 · Sapaan Pasar Terapung',
    desc: 'Bicara dengan Nenek Sari di Pasar Terapung (tanda ❗).',
    target: () => ({ x: -74, z: 72 }), npc: 'sari',
  },
  {
    name: '2 · Lentera yang Hilang',
    desc: 'Kumpulkan 3 lentera festival yang tersebar di kepulauan.',
    target: (s) => {
      const next = AR.lanterns.find((l) => !l.userData.taken);
      return next ? { x: next.position.x, z: next.position.z } : { x: -74, z: 72 };
    },
    need: 3,
  },
  {
    name: '3 · Paket untuk Mercusuar',
    desc: 'Naik perahumu (E di dekat perahu) dan antar paket minyak lentera ke Pak Bimo di Mercusuar Tua, ikuti pelampung rute.',
    target: () => ({ x: 106, z: 88 }), npc: 'bimo',
  },
  {
    name: '4 · Nyalakan Mercusuar',
    desc: 'Tekan E di pintu Mercusuar Tua untuk menyalakan lampunya sebelum senja.',
    target: () => ({ x: 112, z: 96 }), interact: 'lighthouse',
  },
  {
    name: '5 · Buaya Hutan Bakau',
    desc: 'Laras terjebak buaya di Hutan Bakau! Usir 3 buaya dengan ayunan dayung (F / klik).',
    target: () => ({ x: -100, z: -64 }), need: 3,
  },
  {
    name: '6 · Festival Arus',
    desc: 'Bawa kabar baik ke Kepala Desa Darto di Desa Panggung dan mulai festivalnya!',
    target: () => ({ x: 68, z: -74 }), npc: 'darto',
  },
  {
    name: '🏆 Penjaga Arus',
    desc: 'Festival menyala! Jelajahi kepulauan, kumpulkan sisa lentera, dan nikmati senja.',
    target: () => ({ x: 72, z: -82 }),
  },
];

AR.DIALOGUE = {
  sari: [
    ['Nenek Sari', 'Nak, syukurlah kau datang! Besok malam Festival Arus, tapi lentera-lentera kami hanyut dan mercusuar padam.'],
    ['Nenek Sari', 'Tolong kumpulkan dulu 3 lentera yang tersebar di kepulauan. Ikuti cahaya emasnya, dan hati-hati buaya di bakau!'],
    ['Kamu', 'Siap, Nek! Perahuku sudah menunggu di dermaga.'],
  ],
  sariDone: [
    ['Nenek Sari', 'Bagus sekali! Ini paket minyak lentera. Antar ke Pak Bimo di Mercusuar Tua, ya — ikuti pelampung merah-putih.'],
  ],
  bimo: [
    ['Pak Bimo', 'Minyak lentera! Pas sekali, lampuku sudah tiga malam padam dan kapal-kapal mulai tersesat.'],
    ['Pak Bimo', 'Tolong nyalakan lampunya di pintu menara. Tanganku sudah tidak kuat memutar engkolnya.'],
  ],
  laras: [
    ['Laras', 'Terima kasih sudah mengusir buaya-buaya itu! Daun bakau untuk festival aman sekarang.'],
    ['Laras', 'Cepat ke Desa Panggung, Kepala Desa Darto menunggumu untuk membuka festival!'],
  ],
  darto: [
    ['Kepala Desa Darto', 'Mercusuar menyala, lentera terkumpul, bakau aman… Kau benar-benar Penjaga Arus!'],
    ['Kepala Desa Darto', 'Warga, nyalakan semua lentera — Festival Arus dimulai! 🎆'],
  ],
  wulan: [
    ['Wulan', 'Mangga, rambutan, durian! Pasar terapung paling ramai kalau festival. Kau sudah lihat mercusuar di timur?'],
  ],
  joko: [
    ['Joko', 'Ikan lagi banyak di dekat pelampung rute. Tapi waspada perahu bajak sungai yang berpatroli di utara bakau!'],
  ],
  bimoIdle: [
    ['Pak Bimo', 'Dari puncak mercusuar kau bisa melihat Gunung Arus. Indah sekali saat senja.'],
  ],
  sariIdle: [
    ['Nenek Sari', 'Festival Arus sudah dirayakan sejak nenek masih kecil. Sungai ini rumah kita, Nak.'],
  ],
};
