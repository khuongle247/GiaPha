import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, Check, X, User } from 'lucide-react';

export interface PersonCandidate {
  id: string;
  firstName: string;
  lastName?: string | null;
  gender?: string | null;
  generation?: number | null;
  birthDate?: string | null;
  deathDate?: string | null;
  avatar?: string | null;
}

interface PersonSelectPickerProps {
  label?: string;
  value: string;
  onChange: (personId: string, person?: PersonCandidate | null) => void;
  candidates: PersonCandidate[];
  placeholder?: string;
  emptyLabel?: string;
  targetGen?: number | null; // Generation of child -> previous gen is targetGen - 1
  disabled?: boolean;
  className?: string;
}

export default function PersonSelectPicker({
  label,
  value,
  onChange,
  candidates,
  placeholder = '— Không chọn / Gốc phả —',
  emptyLabel = '— Không chọn —',
  targetGen,
  disabled = false,
  className = '',
}: PersonSelectPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Tìm người hiện đang được chọn
  const selectedPerson = useMemo(() => {
    return candidates.find((c) => c.id === value) || null;
  }, [candidates, value]);

  // Đóng khi click ra ngoài hoặc bấm Escape
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handlePointerDown);
      document.addEventListener('touchstart', handlePointerDown);
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Focus ô tìm kiếm khi mở
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  // Lọc và sắp xếp ứng viên
  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = candidates;
    if (q) {
      list = candidates.filter((c) => {
        const full = `${c.lastName || ''} ${c.firstName}`.toLowerCase();
        const genText = `đời ${c.generation || ''}`;
        return full.includes(q) || genText.includes(q);
      });
    }

    // Nếu có targetGen, ưu tiên xếp nhóm thế hệ trước (targetGen - 1) lên trước
    const prevGen = targetGen && targetGen > 1 ? targetGen - 1 : null;

    return [...list].sort((a, b) => {
      if (prevGen) {
        const aIsPrev = a.generation === prevGen;
        const bIsPrev = b.generation === prevGen;
        if (aIsPrev && !bIsPrev) return -1;
        if (!aIsPrev && bIsPrev) return 1;
      }
      const genA = a.generation ?? 999;
      const genB = b.generation ?? 999;
      if (genA !== genB) return genA - genB;
      return a.firstName.localeCompare(b.firstName, 'vi');
    });
  }, [candidates, searchQuery, targetGen]);

  const handleSelect = (personId: string, person: PersonCandidate | null) => {
    onChange(personId, person);
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('', null);
  };

  const prevGen = targetGen && targetGen > 1 ? targetGen - 1 : null;

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {label && (
        <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
          {label}
        </label>
      )}

      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        title={selectedPerson ? `${selectedPerson.lastName || ''} ${selectedPerson.firstName}` : ''}
        className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs flex items-center justify-between gap-2 text-left transition-all ${
          disabled
            ? 'opacity-50 cursor-not-allowed bg-muted/20'
            : isOpen
            ? 'border-amber-500/50 ring-2 ring-amber-500/20 bg-card shadow-sm'
            : 'hover:border-zinc-400 dark:hover:border-zinc-600 bg-card'
        }`}
      >
        <div className="flex-1 min-w-0 flex flex-wrap items-center gap-1.5 leading-tight py-0.5">
          {selectedPerson ? (
            <>
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  selectedPerson.gender === 'FEMALE' ? 'bg-pink-500' : 'bg-blue-500'
                }`}
              />
              <span className="font-semibold break-words text-zinc-900 dark:text-zinc-100">
                {(selectedPerson.lastName || '') + ' ' + selectedPerson.firstName}
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold shrink-0">
                Đời {selectedPerson.generation ?? '–'}
              </span>
            </>
          ) : (
            <span className="text-muted-foreground italic">
              {placeholder}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 text-muted-foreground">
          {selectedPerson && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              title="Hủy chọn"
              className="p-0.5 rounded-md hover:bg-zinc-200 dark:hover:bg-zinc-700 hover:text-foreground transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-amber-600' : ''
            }`}
          />
        </div>
      </button>

      {/* Popover Dropdown Panel */}
      {isOpen && (
        <div className="absolute left-0 min-w-[280px] sm:min-w-[320px] max-w-[95vw] md:max-w-md w-full top-full mt-1.5 z-50 bg-card border rounded-2xl shadow-2xl p-2 space-y-2 animate-in fade-in-50 zoom-in-95 duration-100">
          {/* Ô tìm kiếm */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Gõ tìm tên hoặc đời…"
              className="w-full pl-8 pr-7 py-1.5 rounded-xl border bg-muted/40 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-700 text-muted-foreground"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Danh sách ứng viên cuộn mượt mà (Touch drag & Mouse wheel) */}
          <div className="max-h-52 overflow-y-auto overscroll-contain divide-y divide-border/40 text-xs rounded-xl border bg-card">
            {/* Tùy chọn xóa / không chọn */}
            <div
              onClick={() => handleSelect('', null)}
              className={`px-3 py-2 cursor-pointer flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 transition-colors ${
                !value ? 'bg-amber-500/10 font-bold text-amber-800 dark:text-amber-300' : 'text-muted-foreground italic'
              }`}
            >
              <span>{emptyLabel}</span>
              {!value && <Check className="w-3.5 h-3.5 text-amber-600" />}
            </div>

            {filteredCandidates.length === 0 ? (
              <div className="py-6 text-center text-muted-foreground italic text-[11px]">
                Không tìm thấy nhân vật nào phù hợp
              </div>
            ) : (
              filteredCandidates.map((c, index) => {
                const isSelected = c.id === value;
                const isTargetPrev = prevGen != null && c.generation === prevGen;
                const prevItem = index > 0 ? filteredCandidates[index - 1] : null;
                const showPrevGenHeader =
                  prevGen != null &&
                  isTargetPrev &&
                  (!prevItem || prevItem.generation !== prevGen);
                const showOtherGenHeader =
                  prevGen != null &&
                  !isTargetPrev &&
                  prevItem &&
                  prevItem.generation === prevGen;

                return (
                  <React.Fragment key={c.id}>
                    {showPrevGenHeader && (
                      <div className="px-3 py-1 bg-amber-500/15 text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                        ⭐ Đúng thế hệ trước (Đời {prevGen})
                      </div>
                    )}
                    {showOtherGenHeader && (
                      <div className="px-3 py-1 bg-muted/60 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Các thế hệ khác
                      </div>
                    )}

                    <div
                      onClick={() => handleSelect(c.id, c)}
                      className={`px-3 py-2 cursor-pointer flex items-center justify-between gap-2 hover:bg-amber-500/[0.08] dark:hover:bg-amber-500/[0.12] transition-colors ${
                        isSelected
                          ? 'bg-amber-500/15 font-semibold text-amber-900 dark:text-amber-200'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <div
                          className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold shrink-0 ${
                            c.gender === 'FEMALE'
                              ? 'bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300'
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          }`}
                        >
                          {c.firstName[0] || <User className="w-3 h-3" />}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-xs text-foreground font-medium break-words leading-tight">
                            {(c.lastName || '') + ' ' + c.firstName}
                          </div>
                          <div className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                            {c.birthDate && (
                              <span>* {new Date(c.birthDate).getFullYear()}</span>
                            )}
                            {c.deathDate && (
                              <span>† {new Date(c.deathDate).getFullYear()}</span>
                            )}
                          </div>
                        </div>

                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                            isTargetPrev
                              ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30'
                              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                          }`}
                        >
                          Đời {c.generation ?? '–'}
                        </span>
                      </div>

                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-amber-600 shrink-0 ml-1" />
                      )}
                    </div>
                  </React.Fragment>
                );
              })
            )}
          </div>

          <div className="text-[10px] text-muted-foreground flex justify-between items-center px-1">
            <span>Hiển thị {filteredCandidates.length} ứng viên</span>
            <span>Cuộn chuột hoặc vuốt để xem</span>
          </div>
        </div>
      )}
    </div>
  );
}
