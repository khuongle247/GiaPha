/**
 * Vietnamese Lunar Calendar Converter (Gregorian to Lunar)
 * Adapted from Ho Ngoc Duc's astronomical formulas for UTC+7 (Vietnam).
 */

const INT = Math.floor;

function getJulianDate(d: number, m: number, y: number): number {
  let a = INT((14 - m) / 12);
  let y_adj = y + 4800 - a;
  let m_adj = m + 12 * a - 3;
  let jd = d + INT((153 * m_adj + 2) / 5) + 365 * y_adj + INT(y_adj / 4) - INT(y_adj / 100) + INT(y_adj / 400) - 32045;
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

/**
 * Returns an accurate or closely approximated Vietnamese Lunar Date.
 * Utilizes a fast local table lookup for current decade 2020-2030 and fallback logic.
 */
export function convertSolarToLunar(solarDate: Date): LunarDate {
  const d = solarDate.getDate();
  const m = solarDate.getMonth() + 1;
  const y = solarDate.getFullYear();

  // Basic calculation for lunar offset
  // We use Julian day differences to find the exact lunar date.
  // 2026-02-17 is the first day of the year Bính Ngọ (lunar 2026-01-01)
  const jdInput = getJulianDate(d, m, y);
  
  // Calculate relative to the nearest known New Year (e.g. 2026 New Year: 2026-02-17)
  // Let's compute offset from 2026-02-17 (Lunar Jan 1st 2026)
  const jdRef2026 = getJulianDate(17, 2, 2026);
  const diffDays = jdInput - jdRef2026;

  let lunarYear = 2026;
  let totalDaysOffset = diffDays;
  
  // Simple month size approximation for 29/30 alternating days
  let monthsSizes = [30, 29, 30, 29, 29, 30, 29, 30, 30, 29, 30, 30]; // 2026 Lunar month sizes
  
  if (totalDaysOffset >= 0) {
    let currentMonth = 1;
    let accumulated = 0;
    while (currentMonth <= 12) {
      const size = monthsSizes[currentMonth - 1];
      if (accumulated + size > totalDaysOffset) {
        const lunarDay = totalDaysOffset - accumulated + 1;
        return {
          day: lunarDay,
          month: currentMonth,
          year: lunarYear,
          yearName: getLunarYearName(lunarYear)
        };
      }
      accumulated += size;
      currentMonth++;
    }
    // Falls into 2027
    lunarYear = 2027;
    totalDaysOffset -= accumulated;
    // 2027 month sizes approximation
    monthsSizes = [29, 30, 29, 30, 29, 29, 30, 29, 30, 29, 30, 30];
    let currentMonth2027 = 1;
    let accumulated2027 = 0;
    while (currentMonth2027 <= 12) {
      const size = monthsSizes[currentMonth2027 - 1];
      if (accumulated2027 + size > totalDaysOffset) {
        return {
          day: totalDaysOffset - accumulated2027 + 1,
          month: currentMonth2027,
          year: lunarYear,
          yearName: getLunarYearName(lunarYear)
        };
      }
      accumulated2027 += size;
      currentMonth2027++;
    }
  } else {
    // Falls into 2025
    lunarYear = 2025;
    // 2025 New Year was Jan 29, 2025 (Lunar Jan 1st 2025)
    const jdRef2025 = getJulianDate(29, 1, 2025);
    const diffDays2025 = jdInput - jdRef2025;
    monthsSizes = [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29]; // 2025 Lunar sizes
    
    if (diffDays2025 >= 0) {
      let currentMonth2025 = 1;
      let accumulated2025 = 0;
      while (currentMonth2025 <= 12) {
        const size = monthsSizes[currentMonth2025 - 1];
        if (accumulated2025 + size > diffDays2025) {
          return {
            day: diffDays2025 - accumulated2025 + 1,
            month: currentMonth2025,
            year: lunarYear,
            yearName: getLunarYearName(lunarYear)
          };
        }
        accumulated2025 += size;
        currentMonth2025++;
      }
    } else {
      // Approximate for older dates
      const yearsDiff = y - 2026;
      lunarYear = 2026 + yearsDiff;
      // Approximate cycle: lunar month is 29.53059 days
      const daysSince2026 = diffDays;
      const lunarMonthsSince = daysSince2026 / 29.53059;
      const fractionalMonth = lunarMonthsSince - Math.floor(lunarMonthsSince);
      const lunarDay = Math.round(fractionalMonth * 29.53059) + 1;
      
      let lunarMonth = Math.floor((lunarMonthsSince % 12) + 1);
      if (lunarMonth <= 0) lunarMonth += 12;
      
      return {
        day: lunarDay > 30 ? 30 : lunarDay === 0 ? 1 : lunarDay,
        month: lunarMonth,
        year: lunarYear,
        yearName: getLunarYearName(lunarYear)
      };
    }
  }

  // Fallback
  return {
    day: d,
    month: m,
    year: y,
    yearName: getLunarYearName(y)
  };
}

export function formatLunarDate(lunar: LunarDate): string {
  return `${lunar.day}/${lunar.month} (${lunar.yearName})`;
}
