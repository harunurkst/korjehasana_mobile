import type { Member, Team } from '@/types/api';

const TEAM_DEFS: ReadonlyArray<{ name: string; size: number; loanRate: number }> = [
  { name: 'জবা', size: 22, loanRate: 0.4 },
  { name: 'গোলাপ', size: 17, loanRate: 0.35 },
  { name: 'শাপলা', size: 19, loanRate: 0.45 },
  { name: 'রজনীগন্ধা', size: 20, loanRate: 0.3 },
  { name: 'জুঁই', size: 18, loanRate: 0.5 },
  { name: 'গন্ধরাজ', size: 25, loanRate: 0.4 },
  { name: 'বেলি', size: 24, loanRate: 0.38 },
  { name: 'কৃষ্ণচূড়া', size: 13, loanRate: 0.5 },
  { name: 'হাসনাহেনা', size: 13, loanRate: 0.4 },
  { name: 'সূর্যমুখী', size: 0, loanRate: 0 },
];

const NAMES_M = [
  'মোঃ কাইয়ুম শেখ', 'মোঃ আবুল কাশেম', 'মোঃ রঞ্জু হোসেন', 'মোঃ ইয়াকুব আলী',
  'মোঃ সাইফুল ইসলাম', 'মোঃ আবদুল হালিম', 'মোঃ আনিসুর রহমান', 'মোঃ ফারুক আহমেদ',
  'মোঃ মিজানুর রহমান', 'মোঃ শাহজাহান মিয়া', 'মোঃ আবদুল করিম', 'মোঃ মাহমুদুল হাসান',
  'মোঃ রফিকুল ইসলাম', 'মোঃ ইব্রাহিম খলিল', 'মোঃ রবিউল ইসলাম', 'মোঃ আবদুল মালেক',
  'মোঃ জসিম উদ্দিন', 'মোঃ নজরুল ইসলাম', 'মোঃ আবু বকর', 'মোঃ হাবিবুর রহমান',
  'মোঃ আবু সাঈদ', 'মোঃ লুৎফর রহমান', 'মোঃ আফজাল হোসেন', 'মোঃ মোশারফ হোসেন',
  'মোঃ আজিজুল হক', 'মোঃ ইউনুস আলী', 'মোঃ আবদুল বাতেন', 'মোঃ মোস্তফা কামাল',
];

const NAMES_F = [
  'মোছাঃ রহিমা বেগম', 'মোছাঃ ফাতেমা বেগম', 'মোছাঃ আমেনা খাতুন', 'মোছাঃ সালমা বেগম',
  'মোছাঃ জরিনা বেগম', 'মোছাঃ মাহমুদা খাতুন', 'মোছাঃ রোকেয়া বেগম', 'মোছাঃ নাসিমা আক্তার',
  'মোছাঃ হাসিনা বেগম', 'মোছাঃ সুফিয়া বেগম', 'মোছাঃ আনোয়ারা বেগম', 'মোছাঃ লতিফা বেগম',
  'মোছাঃ মাজেদা বেগম', 'মোছাঃ শিরিনা আক্তার', 'মোছাঃ পারভীন বেগম',
];

const GUARDIANS = [
  'মোঃ আলতাফ শেখ', 'মোঃ ইব্রাহিম মিয়া', 'মোঃ জলিল খান', 'মোঃ মোবারক হোসেন',
  'মোঃ আবদুর রহিম', 'মোঃ আব্দুল গফুর', 'মোঃ আকবর হোসেন', 'মোঃ ইসমাইল হক',
  'মোঃ শওকত আলী', 'মোঃ আবদুর রউফ', 'মোঃ ইদ্রিস আলী', 'মোঃ মতিউর রহমান',
  'মোঃ ইয়াসিন মোল্লা', 'মোঃ আবদুর সাত্তার', 'মোঃ ফজলুল হক',
];

// Deterministic pseudo-random (seedable, no Math.random)
let seed = 1;
function rand(): number {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
}
function pick<T>(arr: ReadonlyArray<T>): T {
  return arr[Math.floor(rand() * arr.length)] as T;
}
function range(min: number, max: number): number {
  return Math.floor(min + rand() * (max - min + 1));
}

export interface SeedResult {
  teams: Team[];
  members: Member[];
}

export function buildSeed(): SeedResult {
  seed = 1; // reset for deterministic data
  const teams: Team[] = [];
  const members: Member[] = [];
  let memberId = 1;
  let loanId = 100;

  TEAM_DEFS.forEach((def, ti) => {
    const team: Team = { id: ti + 1, name: def.name, member_count: def.size };
    teams.push(team);

    for (let s = 1; s <= def.size; s++) {
      const isMale = rand() > 0.45;
      const name = pick(isMale ? NAMES_M : NAMES_F);
      const guardian = pick(GUARDIANS);
      const savings = range(500, 25_000);
      const hasLoan = rand() < def.loanRate;

      let active_loan: Member['active_loan'] = null;
      if (hasLoan) {
        const totalInstallment = pick([12, 18, 24, 36]);
        const amount = range(10, 50) * 1000;
        const monthly = Math.round(amount / totalInstallment);
        const paid = range(1, totalInstallment - 1);
        active_loan = {
          id: loanId++,
          amount,
          total_due: amount - paid * monthly,
          total_installment: totalInstallment,
          installment_paid: paid,
          monthly_installment: monthly,
        };
      }

      members.push({
        id: memberId++,
        serial_number: s,
        name,
        guardian_name: guardian,
        mobile: '01' + range(700_000_000, 999_999_999).toString(),
        team: { id: team.id, name: team.name },
        savings_balance: savings,
        active_loan,
      });
    }
  });

  return { teams, members };
}
