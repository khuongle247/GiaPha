import React, { useState, useRef, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { convertSolarToLunar } from '../utils/lunar';

interface LunarDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
  label?: string;
  error?: string;
}

export default function LunarDatePicker({ value, onChange, label, error }: LunarDatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(value ? new Date(value) : new Date());
  const popoverRef = useRef<HTMLDivElement>(null);

  // Parse current selected date
  const selectedDate = value ? new Date(value) : null;
  const selectedLunar = selectedDate ? convertSolarToLunar(selectedDate) : null;

  // Handle outside clicks to close popover
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Update calendar focus month when value changes
  useEffect(() => {
    if (value) {
      setCurrentDate(new Date(value));
    }
  }, [value]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Days list for the grid
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Prev month filler days
  const daysInPrevMonth = new Date(year, month, 0).getDate();
  const prevMonthDays = Array.from({ length: firstDayOfMonth }).map((_, i) => {
    const day = daysInPrevMonth - firstDayOfMonth + i + 1;
    return { day, isCurrentMonth: false, date: new Date(year, month - 1, day) };
  });

  // Current month days
  const currentMonthDays = Array.from({ length: daysInMonth }).map((_, i) => {
    const day = i + 1;
    return { day, isCurrentMonth: true, date: new Date(year, month, day) };
  });

  // Next month filler days to complete 42 grid items
  const nextMonthDaysCount = 42 - (prevMonthDays.length + currentMonthDays.length);
  const nextMonthDays = Array.from({ length: nextMonthDaysCount }).map((_, i) => {
    const day = i + 1;
    return { day, isCurrentMonth: false, date: new Date(year, month + 1, day) };
  });

  const allGridDays = [...prevMonthDays, ...currentMonthDays, ...nextMonthDays];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleSelectDay = (date: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const formatted = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    onChange(formatted);
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
  };

  return (
    <div className="relative text-left" ref={popoverRef}>
      {label && (
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-1.5">
          {label}
        </label>
      )}

      {/* Input Display box */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="input-modern flex items-center justify-between cursor-pointer select-none bg-card hover:border-primary/50 transition-colors"
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <CalendarIcon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          {selectedDate ? (
            <div className="flex flex-col text-left truncate leading-tight">
              <span className="text-sm font-semibold text-zinc-900 dark:text-white">
                Dương lịch: {selectedDate.toLocaleDateString('vi-VN')}
              </span>
              {selectedLunar && (
                <span className="text-[10px] text-zinc-500 font-medium">
                  Âm lịch: {selectedLunar.day}/{selectedLunar.month} ({selectedLunar.yearName})
                </span>
              )}
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">Chọn ngày...</span>
          )}
        </div>

        {value && (
          <button
            onClick={handleClear}
            className="p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {error && <p className="text-red-500 text-[10px] mt-1">{error}</p>}

      {/* Dropdown Calendar Grid with Solar/Lunar */}
      {isOpen && (
        <div className="absolute left-0 mt-2 w-80 bg-card border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl p-4 z-50 animate-scaleIn">
          {/* Calendar Header */}
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-850 text-zinc-500 hover:text-zinc-800 dark:hover:text-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-bold text-zinc-900 dark:text-white">
              Tháng {month + 1} năm {year}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-850 text-zinc-500 hover:text-zinc-800 dark:hover:text-white transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((d) => (
              <span key={d} className="text-[10px] font-bold text-muted-foreground uppercase py-1">
                {d}
              </span>
            ))}
          </div>

          {/* Day Grid cells (Solar top, Lunar bottom) */}
          <div className="grid grid-cols-7 gap-1">
            {allGridDays.map((gridItem, idx) => {
              const { day, isCurrentMonth, date } = gridItem;
              const isSelected = selectedDate && 
                date.getDate() === selectedDate.getDate() &&
                date.getMonth() === selectedDate.getMonth() &&
                date.getFullYear() === selectedDate.getFullYear();
              
              // Calculate lunar date for this cell
              const lunar = convertSolarToLunar(date);

              // Render lunar marker: if first of lunar month, render day/month like "01/6"
              const lunarText = lunar.day === 1 ? `${lunar.day}/${lunar.month}` : String(lunar.day);

              return (
                <button
                  type="button"
                  key={idx}
                  onClick={() => handleSelectDay(date)}
                  className={`flex flex-col items-center justify-between p-1 h-12 rounded-xl transition-colors border ${
                    isSelected
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : !isCurrentMonth
                      ? 'text-zinc-300 dark:text-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 border-transparent'
                      : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 border-transparent'
                  }`}
                >
                  {/* Solar day (Gregorian) */}
                  <span className="text-[13px] font-bold leading-none mt-1">
                    {day}
                  </span>

                  {/* Lunar day (Vietnamese) */}
                  <span
                    className={`text-[8px] font-medium leading-none mb-1 ${
                      isSelected
                        ? 'text-white/80'
                        : lunar.day === 1
                        ? 'text-rose-500 font-bold'
                        : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {lunarText}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
