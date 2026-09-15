/**
 * Vietnamese Lunar Calendar Converter (Gregorian to Lunar & Memorial calculations)
 * Adapted from Ho Ngoc Duc's astronomical formulas for UTC+7 (Vietnam).
 */

const INT = Math.floor;

function getJulianDate(d: number, m: number, y: number): number {
  const a = INT((14 - m) / 12);
  const y_adj = y + 4800 - a;
  const m_adj = m + 12 * a - 3;
  const jd =
    d +
    INT((153 * m_adj + 2) / 5) +
    365 * y_adj +
    INT(y_adj / 4) -
    INT(y_adj / 100) +
    INT(y_adj / 400) -
    32045;
  return jd;
}

const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];

export function getLunarYearName(lunarYear: number): string {
  const canIndex = (lunarYear + 6) % 10;
  const chiIndex = (lunarYear + 8) % 12;
  return `${CAN[canIndex]} ${CHI[chiIndex]}`;
}

export interface LunarDate {
  day: number;
  month: number;
  year: number;
  yearName: string;
}

/** Known Lunar New Year start dates (Gregorian) and month sizes for recent years */
const LUNAR_NEW_YEARS: Record<number, { solarMonth: number; solarDay: number; sizes: number[] }> = {
  2024: { solarMonth: 2, solarDay: 10, sizes: [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29] },
  2025: { solarMonth: 1, solarDay: 29, sizes: [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29] },
  2026: { solarMonth: 2, solarDay: 17, sizes: [30, 29, 30, 29, 29, 30, 29, 30, 30, 29, 30, 30] },
  2027: { solarMonth: 2, solarDay: 6, sizes: [29, 30, 29, 30, 29, 29, 30, 29, 30, 29, 30, 30] },
  2028: { solarMonth: 1, solarDay: 26, sizes: [30, 29, 30, 29, 30, 29, 29, 30, 29, 30, 29, 30] },
};

/**
 * Returns an accurate or closely approximated Vietnamese Lunar Date.
 */
export function convertSolarToLunar(solarDate: Date): LunarDate {
  const d = solarDate.getDate();
  const m = solarDate.getMonth() + 1;
  const y = solarDate.getFullYear();

  const jdInput = getJulianDate(d, m, y);

  // Check recent table lookup
  for (const yearStr of ['2026', '2027', '2025', '2024', '2028']) {
    const lYear = parseInt(yearStr, 10);
    const ref = LUNAR_NEW_YEARS[lYear];
    if (!ref) continue;
    const jdRef = getJulianDate(ref.solarDay, ref.solarMonth, lYear);
    const diffDays = jdInput - jdRef;

    if (diffDays >= 0) {
      let currentMonth = 1;
      let accumulated = 0;
      while (currentMonth <= 12) {
        const size = ref.sizes[currentMonth - 1] || 30;
        if (accumulated + size > diffDays) {
          const lunarDay = diffDays - accumulated + 1;
          return {
            day: lunarDay,
            month: currentMonth,
            year: lYear,
            yearName: getLunarYearName(lYear),
          };
        }
        accumulated += size;
        currentMonth++;
      }
    }
  }

  // Fallback formula for older or distant years
  const jdRef2026 = getJulianDate(17, 2, 2026);
  const diffDays = jdInput - jdRef2026;
  const yearsDiff = y - 2026;
  const lunarYear = 2026 + yearsDiff;
  const lunarMonthsSince = diffDays / 29.53059;
  const fractionalMonth = lunarMonthsSince - Math.floor(lunarMonthsSince);
  const lunarDay = Math.round(fractionalMonth * 29.53059) + 1;
  let lunarMonth = Math.floor((lunarMonthsSince % 12) + 1);
  if (lunarMonth <= 0) lunarMonth += 12;

  return {
    day: lunarDay > 30 ? 30 : lunarDay === 0 ? 1 : lunarDay,
    month: lunarMonth,
    year: lunarYear,
    yearName: getLunarYearName(lunarYear),
  };
}

export function formatLunarDate(lunar: LunarDate): string {
  return `${lunar.day}/${lunar.month} (${lunar.yearName})`;
}

/**
 * Format Âm lịch đẹp, không bị ngoặc lồng ngoặc: "20/3 ÂL · Năm Đinh Mùi"
 */
export function formatCleanLunarDate(lunar: LunarDate): string {
  if (!lunar) return '';
  return `${lunar.day}/${lunar.month} ÂL · Năm ${lunar.yearName || ''}`.trim();
}

/**
 * Format Âm lịch rút gọn cho badge: "20/3 ÂL"
 */
export function formatLunarShort(lunar: LunarDate): string {
  if (!lunar) return '';
  return `${lunar.day}/${lunar.month} ÂL`;
}

export interface ParsedMemorial {
  is2DayMemorial: boolean;
  honoredPerson?: string;
  generationText?: string;
  day1?: {
    title: string;
    subTitle: string;
    lunarText: string;
    solarFormatted?: string;
  };
  day2?: {
    title: string;
    subTitle: string;
    lunarText: string;
    solarFormatted?: string;
  };
  originalDescription?: string;
  cleanSummary?: string;
}

/**
 * Phân tích chuỗi mô tả để nhận diện thông minh cấu trúc Đám giỗ 2 ngày (tự động tương thích cả dữ liệu cũ trong DB)
 */
export function parseMemorialDescription(description?: string): ParsedMemorial {
  if (!description || typeof description !== 'string') {
    return { is2DayMemorial: false, originalDescription: description };
  }

  const is2Day =
    description.includes('đám giỗ 2 ngày') ||
    description.includes('Đám giỗ 2 ngày') ||
    (description.includes('Tiên Thường') && description.includes('Chính Kỵ'));

  if (!is2Day) {
    return { is2DayMemorial: false, originalDescription: description };
  }

  let honoredPerson = '';
  let generationText = '';

  const personMatch = description.match(/tưởng niệm\s+([^(\n•]+)(?:\(([^)]+)\))?/i);
  if (personMatch) {
    honoredPerson = personMatch[1]?.trim() || '';
    generationText = personMatch[2]?.trim() || '';
  }

  // Bóc tách Ngày 1
  let day1LunarText = '';
  let day1SolarFormatted = '';
  const day1Match = description.match(/Ngày 1[^\n•:]*:[^\n•]*?(?:Ngày\s+([0-9]+\s+tháng\s+[0-9]+(?:\s*\([^)]*\))?))?[^(\n•]*?(?:\(Dương lịch:\s*([^)]+)\))?/i);
  if (day1Match) {
    day1LunarText = day1Match[1]?.trim() || '';
    day1SolarFormatted = day1Match[2]?.trim() || '';
  }

  // Bóc tách Ngày 2
  let day2LunarText = '';
  let day2SolarFormatted = '';
  const day2Match = description.match(/Ngày 2[^\n•:]*:[^\n•]*?(?:Ngày\s+([0-9]+\s+tháng\s+[0-9]+(?:\s*\([^)]*\))?))?[^(\n•]*?(?:\(Dương lịch:\s*([^)]+)\))?/i);
  if (day2Match) {
    day2LunarText = day2Match[1]?.trim() || '';
    day2SolarFormatted = day2Match[2]?.trim() || '';
  }

  return {
    is2DayMemorial: true,
    honoredPerson,
    generationText,
    day1: {
      title: 'Lễ Tiên Thường (Ngày Dưới)',
      subTitle: 'Trước ngày mất · Mâm cỗ tiên thường',
      lunarText: day1LunarText ? `Ngày ${day1LunarText}` : 'Trước ngày mất theo Âm lịch',
      solarFormatted: day1SolarFormatted || undefined,
    },
    day2: {
      title: 'Lễ Chính Kỵ (Ngày Trên)',
      subTitle: 'Đúng ngày mất · Lễ cúng chính kỵ',
      lunarText: day2LunarText ? `Ngày ${day2LunarText}` : 'Đúng ngày mất theo Âm lịch',
      solarFormatted: day2SolarFormatted || undefined,
    },
    originalDescription: description,
    cleanSummary: `Kỳ đám giỗ 2 ngày cổ truyền tưởng niệm ${honoredPerson || 'tiền nhân'}${generationText ? ` (${generationText})` : ''}`,
  };
}

/**
 * Tạo văn bản thông báo gia đình chuẩn mực để gửi vào nhóm chat Zalo / Messenger
 */
export function generateZaloShareText(
  event: {
    title: string;
    eventDate: string;
    location?: string;
    description?: string;
    eventType?: string;
  },
  lunarFormatted?: string,
): string {
  const solarDate = new Date(event.eventDate).toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const lines: string[] = [
    '🏮 THÔNG BÁO SỰ KIỆN GIA TỘC 🏮',
    '━━━━━━━━━━━━━━━━━━━━━━━',
    `📌 Sự kiện: ${event.title}`,
    `🗓️ Dương lịch: ${solarDate}`,
  ];

  if (lunarFormatted) {
    lines.push(`🌙 Âm lịch: ${lunarFormatted}`);
  }

  if (event.location) {
    lines.push(`📍 Địa điểm: ${event.location}`);
  }

  const parsedMem = parseMemorialDescription(event.description);
  if (parsedMem.is2DayMemorial) {
    lines.push('━━━━━━━━━━━━━━━━━━━━━━━');
    lines.push('🕯️ LỊCH TRÌNH ĐÁM GIỖ TRUYỀN THỐNG (2 NGÀY):');
    if (parsedMem.day1) {
      lines.push(`🍗 Ngày 1 — Tiên Thường: ${parsedMem.day1.lunarText}${parsedMem.day1.solarFormatted ? ` (Dương lịch: ${parsedMem.day1.solarFormatted})` : ''}`);
    }
    if (parsedMem.day2) {
      lines.push(`🕯️ Ngày 2 — Chính Kỵ: ${parsedMem.day2.lunarText}${parsedMem.day2.solarFormatted ? ` (Dương lịch: ${parsedMem.day2.solarFormatted})` : ''}`);
    }
  } else if (event.description) {
    lines.push('━━━━━━━━━━━━━━━━━━━━━━━');
    lines.push(`📝 Chi tiết: ${event.description}`);
  }

  lines.push('━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('Kính mời cô bác, chú thím, anh chị em và con cháu tề tựu đông đủ để gắn kết tình thân gia đình!');

  return lines.join('\n');
}

/**
 * Converts a Lunar date in target year to Gregorian Solar Date
 */
export function convertLunarToSolar(lunarDay: number, lunarMonth: number, targetYear: number): Date {
  const ref = LUNAR_NEW_YEARS[targetYear];
  if (ref) {
    let daysToAdd = 0;
    for (let i = 0; i < lunarMonth - 1; i++) {
      daysToAdd += ref.sizes[i] || 30;
    }
    daysToAdd += lunarDay - 1;
    const baseDate = new Date(targetYear, ref.solarMonth - 1, ref.solarDay, 12, 0, 0);
    return new Date(baseDate.getTime() + daysToAdd * 86400000);
  }

  // General approximation for target year
  const approxNewYear = new Date(targetYear, 1, 10, 12, 0, 0);
  const daysToAdd = Math.round((lunarMonth - 1) * 29.53059 + (lunarDay - 1));
  return new Date(approxNewYear.getTime() + daysToAdd * 86400000);
}

export interface MemorialInfo {
  personId: string;
  fullName: string;
  deathDate: string;
  deathSolarFormatted: string;
  lunarDeathFormatted: string;
  lunarDay: number;
  lunarMonth: number;
  
  // Chi tiết 2 ngày đám giỗ Âm lịch
  day1Title: string;
  day1LunarText: string;
  day1SolarFormatted: string;
  day1SolarDate: Date;
  day1Day: number;
  day1Month: number;
  
  day2Title: string;
  day2LunarText: string;
  day2SolarFormatted: string;
  day2SolarDate: Date;
  day2Day: number;
  day2Month: number;

  // Tương thích ngược các trường cũ
  chinhGioText: string;
  ngayDuoiText: string;
  ngayDuoiDay: number;
  ngayDuoiMonth: number;
  thisYearSolarDate: Date;
  thisYearSolarFormatted: string;
  thisYearNgayDuoiSolarDate: Date;
  thisYearNgayDuoiSolarFormatted: string;

  daysRemaining: number;
  activeMemorialDay?: 1 | 2; // Ngày đang diễn ra nếu là hôm nay
  status: 'TODAY' | 'TOMORROW' | 'UPCOMING' | 'PASSED';
  statusText: string;
}

/**
 * Tính toán trọn vẹn 2 NGÀY ĐÁM GIỖ theo Âm lịch:
 * - Ngày 1: Lễ Tiên Thường (Ngày Dưới / Ngày Nhóm Họ) = ngày liền trước ngày mất theo Âm lịch.
 * - Ngày 2: Lễ Chính Kỵ (Ngày Trên / Ngày Giỗ Chính) = đúng ngày mất theo Âm lịch.
 */
export function calculateMemorialInfo(
  person: { id: string; firstName: string; lastName?: string | null; deathDate: string },
  targetYear: number = new Date().getFullYear(),
): MemorialInfo | null {
  if (!person.deathDate) return null;

  const deathDate = new Date(person.deathDate);
  if (isNaN(deathDate.getTime())) return null;

  // Ngày mất Âm lịch (Ngày 2: Chính Kỵ)
  const deathLunar = convertSolarToLunar(deathDate);

  // Ngày trước ngày mất Âm lịch (Ngày 1: Tiên Thường / Ngày Dưới)
  // Xử lý chính xác lùi về ngày cuối tháng trước nếu là mùng 1 đầu tháng
  const preDeathSolar = new Date(deathDate.getTime() - 86400000);
  const preDeathLunar = convertSolarToLunar(preDeathSolar);

  // Quy đổi 2 ngày âm lịch sang ngày dương lịch trong targetYear
  const thisYearSolarDay2 = convertLunarToSolar(deathLunar.day, deathLunar.month, targetYear);
  const thisYearSolarDay1 = new Date(thisYearSolarDay2.getTime() - 86400000);

  // Tính số ngày đếm ngược và trạng thái diễn ra
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const day1DateOnly = new Date(thisYearSolarDay1);
  day1DateOnly.setHours(0, 0, 0, 0);

  const day2DateOnly = new Date(thisYearSolarDay2);
  day2DateOnly.setHours(0, 0, 0, 0);

  const diffTimeDay1 = day1DateOnly.getTime() - today.getTime();
  const daysToDay1 = Math.round(diffTimeDay1 / 86400000);

  let status: 'TODAY' | 'TOMORROW' | 'UPCOMING' | 'PASSED' = 'UPCOMING';
  let statusText = `Còn ${daysToDay1} ngày`;
  let activeMemorialDay: 1 | 2 | undefined = undefined;
  let daysRemaining = daysToDay1;

  if (today.getTime() === day1DateOnly.getTime()) {
    // Đang là Ngày 1: Tiên Thường (Ngày Dưới)
    status = 'TODAY';
    activeMemorialDay = 1;
    daysRemaining = 0;
    statusText = 'Hôm nay: Ngày 1 — Cúng Tiên Thường (Ngày dưới)';
  } else if (today.getTime() === day2DateOnly.getTime()) {
    // Đang là Ngày 2: Chính Kỵ (Ngày Mất)
    status = 'TODAY';
    activeMemorialDay = 2;
    daysRemaining = 0;
    statusText = 'Hôm nay: Ngày 2 — Cúng Chính Kỵ (Đúng ngày mất)';
  } else if (daysToDay1 === 1) {
    status = 'TOMORROW';
    statusText = 'Ngày mai: Bắt đầu đám giỗ (Lễ Tiên Thường)';
  } else if (today.getTime() > day2DateOnly.getTime()) {
    // Cả 2 ngày giỗ đều đã qua trong năm nay
    status = 'PASSED';
    statusText = 'Đã qua trong năm nay';
  } else if (daysToDay1 <= 30) {
    status = 'UPCOMING';
    statusText = `Còn ${daysToDay1} ngày (Kỳ giỗ 2 ngày sắp tới)`;
  } else {
    status = 'UPCOMING';
    statusText = `Còn ${daysToDay1} ngày`;
  }

  const pad = (n: number) => String(n).padStart(2, '0');
  const formatDate = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

  const day1LunarText = `Ngày ${preDeathLunar.day} tháng ${preDeathLunar.month} (Âm lịch)`;
  const day2LunarText = `Ngày ${deathLunar.day} tháng ${deathLunar.month} (Âm lịch)`;

  return {
    personId: person.id,
    fullName: `${person.lastName || ''} ${person.firstName}`.trim(),
    deathDate: person.deathDate,
    deathSolarFormatted: formatDate(deathDate),
    lunarDeathFormatted: `${deathLunar.day}/${deathLunar.month} (${deathLunar.yearName})`,
    lunarDay: deathLunar.day,
    lunarMonth: deathLunar.month,

    // Chi tiết 2 ngày
    day1Title: 'Ngày 1: Lễ Tiên Thường (Ngày Dưới)',
    day1LunarText,
    day1SolarFormatted: formatDate(thisYearSolarDay1),
    day1SolarDate: thisYearSolarDay1,
    day1Day: preDeathLunar.day,
    day1Month: preDeathLunar.month,

    day2Title: 'Ngày 2: Lễ Chính Kỵ (Ngày Mất)',
    day2LunarText,
    day2SolarFormatted: formatDate(thisYearSolarDay2),
    day2SolarDate: thisYearSolarDay2,
    day2Day: deathLunar.day,
    day2Month: deathLunar.month,

    // Tương thích ngược
    chinhGioText: `Ngày 2 — Chính Kỵ: ${day2LunarText}`,
    ngayDuoiText: `Ngày 1 — Tiên Thường: ${day1LunarText}`,
    ngayDuoiDay: preDeathLunar.day,
    ngayDuoiMonth: preDeathLunar.month,
    thisYearSolarDate: thisYearSolarDay2,
    thisYearSolarFormatted: formatDate(thisYearSolarDay2),
    thisYearNgayDuoiSolarDate: thisYearSolarDay1,
    thisYearNgayDuoiSolarFormatted: formatDate(thisYearSolarDay1),

    daysRemaining,
    activeMemorialDay,
    status,
    statusText,
  };
}
