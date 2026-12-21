// Emberwing Courier — tuning, missions and bilingual strings.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const MISSIONS = [
  {
    id: 'dawn', rings: 6, ringRadius: 46, spacing: 900, wind: 0.12, fuel: 100,
    sky: ['#1d2a5e', '#7a4a7e', '#ff9a5c', '#ffd9a0'], sun: '#fff3c4', dusk: 0.25,
    name: { en: 'Mission 1 · Dawn Courier', zh: '任务一 · 黎明信使' },
    brief: { en: 'Thread 6 ember rings, then land on the home runway.', zh: '穿过 6 个余烬环，然后在主场跑道降落。' },
  },
  {
    id: 'canyon', rings: 8, ringRadius: 38, spacing: 820, wind: 0.45, fuel: 92,
    sky: ['#123a6d', '#2e6ea8', '#8fc7e8', '#e8f4ff'], sun: '#ffffff', dusk: 0,
    name: { en: 'Mission 2 · Canyon Mail Run', zh: '任务二 · 峡谷邮路' },
    brief: { en: 'Tighter rings and crosswinds over the canyon river.', zh: '更小的环、更强的横风，沿峡谷河流飞行。' },
  },
  {
    id: 'night', rings: 8, ringRadius: 40, spacing: 860, wind: 0.3, fuel: 88,
    sky: ['#05081f', '#14204d', '#3c2a63', '#b0526b'], sun: '#ffd9ec', dusk: 0.85,
    name: { en: 'Mission 3 · Lantern Landing', zh: '任务三 · 灯火夜降' },
    brief: { en: 'Follow the lantern rings home and land by runway lights.', zh: '跟随灯笼环返航，借跑道灯光降落。' },
  },
];

export const STR = {
  en: {
    title: 'EMBERWING COURIER', subtitle: '余烬信使 · dawn mail over the valley',
    start: 'Press ENTER or click to take off', controls: '←→ / A D bank · ↑↓ pitch · Shift/Ctrl throttle · B brake · P pause · M mute · L 中文',
    mouse: 'Mouse / touch drag also steers. Fly through every ring, mind fuel & hull, then land slow and centred.',
    paused: 'PAUSED — P to resume', ring: 'RING', score: 'SCORE', fuel: 'FUEL', hull: 'HULL',
    alt: 'ALT', spd: 'SPD', hdg: 'HDG', thr: 'THR', stall: 'STALL — nose down / add throttle',
    terrain: 'TERRAIN — pull up!', lowFuel: 'LOW FUEL', wind: 'WIND',
    landNow: 'RUNWAY AHEAD — align, slow to 90–150, descend gently',
    goAround: 'Too fast / off centre — climb and circle back',
    landed: 'DELIVERED! Smooth landing, courier.', crashed: 'CRASHED — the mail gets wet, but you walk away.',
    outFuel: 'OUT OF FUEL — gliding…', next: 'ENTER: next mission', retry: 'ENTER: fly again',
    perfect: 'PERFECT +250', good: 'THROUGH +150', missed: 'MISSED — ring lost',
    time: 'TIME', best: 'BEST', missionDone: 'MISSION COMPLETE',
  },
  zh: {
    title: '余烬信使', subtitle: 'EMBERWING COURIER · 黎明山谷邮路',
    start: '按回车或点击起飞', controls: '←→ / A D 压坡 · ↑↓ 俯仰 · Shift/Ctrl 油门 · B 刹车 · P 暂停 · M 静音 · L English',
    mouse: '鼠标/触摸拖动也能操纵。穿过所有环，看好燃油与机体，最后低速居中降落。',
    paused: '已暂停 — 按 P 继续', ring: '环', score: '分数', fuel: '燃油', hull: '机体',
    alt: '高度', spd: '速度', hdg: '航向', thr: '油门', stall: '失速 — 低头 / 加油门',
    terrain: '地形警告 — 拉起！', lowFuel: '燃油不足', wind: '风',
    landNow: '跑道在前 — 对准跑道，减速到 90–150，轻柔下降',
    goAround: '太快或偏离中心 — 爬升绕回来',
    landed: '送达！降落漂亮，信使。', crashed: '坠机了 — 信件湿了，人没事。',
    outFuel: '没油了 — 滑翔中…', next: '回车：下一任务', retry: '回车：再飞一次',
    perfect: '完美 +250', good: '穿环 +150', missed: '错过了 — 这个环没了',
    time: '时间', best: '最佳', missionDone: '任务完成',
  },
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
