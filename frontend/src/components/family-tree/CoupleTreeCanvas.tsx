import { useRef, useEffect, useCallback, useState } from 'react';
import * as d3 from 'd3';
import { ZoomIn, ZoomOut, Maximize2, UserPlus } from 'lucide-react';
import {
  GenealogyPerson as TreeNode,
  SpouseEdge as CoupleEdge,
  ParentLink,
} from './layout/types';
import { buildGenealogyLayout } from './layout/genealogy-layout';

export type { TreeNode, CoupleEdge, ParentLink };

interface Props {
  nodes: TreeNode[];
  couples: CoupleEdge[];
  parentLinks: ParentLink[];
  selectedId?: string | null;
  highlightId?: string | null;
  focusId?: string | null;
  onPersonClick: (id: string) => void;
  onAddPersonClick?: () => void;
}

const CARD_W = 154;
const CARD_H = 54;
const COUPLE_GAP = 12;
const SIBLING_GAP = 44;
const GENERATION_GAP = 76;
const ROOT_GAP = 88;

export default function CoupleTreeCanvas({
  nodes,
  couples,
  parentLinks,
  selectedId,
  highlightId,
  focusId,
  onPersonClick,
  onAddPersonClick,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fitRef = useRef<() => void>(() => {});
  const zoomInRef = useRef<() => void>(() => {});
  const zoomOutRef = useRef<() => void>(() => {});
  const resetZoomRef = useRef<() => void>(() => {});
  const focusPersonRef = useRef<(id: string) => void>(() => {});

  const [zoomPercent, setZoomPercent] = useState<number>(100);

  const draw = useCallback(() => {
    const container = containerRef.current;
    if (!container || nodes.length === 0) return;
    d3.select(container).selectAll('*').remove();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 480);
    const svg = d3.select(container).append('svg')
      .attr('width', width)
      .attr('height', height)
      .attr('class', 'select-none');

    // Filter definitions cho hiệu ứng viền sáng (glow/shadow)
    const defs = svg.append('defs');

    // Glow filter cho Search Highlight (amber)
    const highlightFilter = defs.append('filter')
      .attr('id', 'highlight-glow')
      .attr('x', '-20%').attr('y', '-20%')
      .attr('width', '140%').attr('height', '140%');
    highlightFilter.append('feDropShadow')
      .attr('dx', '0').attr('dy', '0')
      .attr('stdDeviation', '4')
      .attr('flood-color', '#f59e0b')
      .attr('flood-opacity', '0.6');

    // Glow filter cho Selected Card (emerald)
    const selectedFilter = defs.append('filter')
      .attr('id', 'selected-glow')
      .attr('x', '-20%').attr('y', '-20%')
      .attr('width', '140%').attr('height', '140%');
    selectedFilter.append('feDropShadow')
      .attr('dx', '0').attr('dy', '0')
      .attr('stdDeviation', '3.5')
      .attr('flood-color', '#059669')
      .attr('flood-opacity', '0.5');

    const g = svg.append('g');

    // Khởi tạo D3 Zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.2, 2.5])
      .on('zoom', (e) => {
        g.attr('transform', e.transform);
        setZoomPercent(Math.round(e.transform.k * 100));
      });
    svg.call(zoom).on('dblclick.zoom', null);

    // 1. Tính toán layout thông qua Genealogy Layout Engine C.1 độc lập
    const layout = buildGenealogyLayout(nodes, couples, parentLinks, {
      cardWidth: CARD_W,
      cardHeight: CARD_H,
      coupleGap: COUPLE_GAP,
      siblingGap: SIBLING_GAP,
      generationGap: GENERATION_GAP,
      rootGap: ROOT_GAP,
    });

    // 2. Vẽ các đường quan hệ huyết thống (PARENT_CHILD)
    const pcGroup = g.append('g').attr('class', 'pc-edges');
    const pcEdges = layout.edges.filter((e) => e.type === 'PARENT_CHILD');
    for (const e of pcEdges) {
      pcGroup.append('path')
        .attr('d', e.pathD)
        .attr('fill', 'none')
        .attr('stroke', '#94a3b8')
        .attr('stroke-width', 1.8)
        .attr('stroke-linecap', 'round')
        .attr('stroke-linejoin', 'round')
        .attr('opacity', 0.85);

      // Điểm mút kết nối nhỏ phía trên thẻ con
      pcGroup.append('circle')
        .attr('cx', e.toX)
        .attr('cy', e.toY)
        .attr('r', 2.5)
        .attr('fill', '#94a3b8');
    }

    // 3. Vẽ các đường cầu hôn phối (SPOUSE) giữa các thẻ vợ chồng
    const spouseGroup = g.append('g').attr('class', 'spouse-edges');
    const spouseEdges = layout.edges.filter((e) => e.type === 'SPOUSE');
    for (const se of spouseEdges) {
      // Đường nối đôi màu vàng kim
      spouseGroup.append('line')
        .attr('x1', se.fromX)
        .attr('y1', se.fromY)
        .attr('x2', se.toX)
        .attr('y2', se.toY)
        .attr('stroke', '#f59e0b')
        .attr('stroke-width', 2.8)
        .attr('stroke-linecap', 'round');

      const midX = (se.fromX + se.toX) / 2;
      const midY = (se.fromY + se.toY) / 2;

      // Huy hiệu tròn mang ký hiệu ⚭
      spouseGroup.append('circle')
        .attr('cx', midX)
        .attr('cy', midY)
        .attr('r', 9)
        .attr('fill', '#fff')
        .attr('stroke', '#f59e0b')
        .attr('stroke-width', 1.5);

      spouseGroup.append('text')
        .attr('x', midX)
        .attr('y', midY + 3.5)
        .attr('text-anchor', 'middle')
        .attr('font-size', 10)
        .attr('font-weight', 'bold')
        .attr('fill', '#d97706')
        .text('⚭');
    }

    // 4. Vẽ từng thẻ nhân vật theo tọa độ tính toán từ LayoutNode
    const nodesGroup = g.append('g').attr('class', 'person-nodes');

    for (const n of layout.nodes) {
      const p = n.person;
      const isSelected = selectedId === p.id;
      const isHighlighted = highlightId === p.id;

      const card = nodesGroup.append('g')
        .attr('transform', `translate(${n.x},${n.y})`)
        .attr('class', 'person-card')
        .attr('role', 'button')
        .attr('tabindex', 0)
        .attr('aria-label', `Hồ sơ ${p.lastName || ''} ${p.firstName}, đời thứ ${p.generation}`)
        .style('cursor', 'pointer')
        .style('outline', 'none');

      // Tương tác chuột & bàn phím (Accessibility)
      card.on('click', () => onPersonClick(p.id));
      card.on('keydown', (evt: KeyboardEvent) => {
        if (evt.key === 'Enter' || evt.key === ' ') {
          evt.preventDefault();
          onPersonClick(p.id);
        }
      });

      // Hover feedback mượt mà
      card.on('mouseenter', function () {
        if (!isSelected && !isHighlighted) {
          d3.select(this).select('rect.card-bg')
            .attr('stroke', '#0284c7')
            .attr('stroke-width', 2);
        }
      });
      card.on('mouseleave', function () {
        if (!isSelected && !isHighlighted) {
          d3.select(this).select('rect.card-bg')
            .attr('stroke', defaultStroke)
            .attr('stroke-width', 1.5);
        }
      });

      // Xác định màu nền và màu viền chuẩn theo trạng thái
      const isFemale = p.gender === 'FEMALE';
      const isDeceased = Boolean(p.deathDate);

      const defaultBg = isDeceased ? '#f1f5f9' : isFemale ? '#fdf4f8' : '#f0f7ff';
      const defaultStroke = isFemale ? '#f472b6' : '#60a5fa';

      let activeStroke = defaultStroke;
      let activeStrokeWidth = 1.5;
      let activeFilter: string | null = null;

      if (isHighlighted) {
        activeStroke = '#f59e0b';
        activeStrokeWidth = 3;
        activeFilter = 'url(#highlight-glow)';
      } else if (isSelected) {
        activeStroke = '#059669';
        activeStrokeWidth = 2.8;
        activeFilter = 'url(#selected-glow)';
      }

      // Hình chữ nhật nền thẻ
      const bgRect = card.append('rect')
        .attr('class', 'card-bg')
        .attr('width', n.width)
        .attr('height', n.height)
        .attr('rx', 12)
        .attr('fill', defaultBg)
        .attr('stroke', activeStroke)
        .attr('stroke-width', activeStrokeWidth);

      if (activeFilter) {
        bgRect.attr('filter', activeFilter);
      }

      // Vòng tròn avatar / ký hiệu giới tính
      const avatarX = 18;
      const avatarY = n.height / 2;

      card.append('circle')
        .attr('cx', avatarX)
        .attr('cy', avatarY)
        .attr('r', 10)
        .attr('fill', isFemale ? '#ec4899' : '#3b82f6')
        .attr('opacity', 0.9);

      card.append('text')
        .attr('x', avatarX)
        .attr('y', avatarY + 4)
        .attr('text-anchor', 'middle')
        .attr('font-size', 11)
        .attr('font-weight', 'bold')
        .attr('fill', '#ffffff')
        .text(isFemale ? '♀' : '♂');

      // Tên nhân vật (Primary text)
      const firstName = (p.firstName || '').trim();
      const entireName = ((p.lastName || '') + ' ' + firstName).trim();

      // Tooltip hiển thị đầy đủ họ và tên khi hover
      card.append('title').text(entireName || firstName);

      // Cỡ chữ và độ dài hiển thị tự động co giãn theo độ dài tên
      const nameLen = firstName.length;
      let fontSize = 12.5;
      if (nameLen > 16) {
        fontSize = 10;
      } else if (nameLen > 11) {
        fontSize = 11;
      }

      // Giới hạn an toàn tối đa: cho phép tên dài đến 22 ký tự mà không bị cắt ...
      const maxLen = 22;
      const displayName = nameLen > maxLen ? firstName.slice(0, maxLen - 1) + '…' : firstName;

      card.append('text')
        .attr('x', 36)
        .attr('y', 20)
        .attr('font-size', fontSize)
        .attr('font-weight', 700)
        .attr('fill', '#1e293b')
        .text(displayName);

      // Huy hiệu Thứ tự sinh (Thứ X) nhỏ gọn nếu có dữ liệu (Phase 2)
      if (p.birthOrder != null) {
        const orderText = `Thứ ${p.birthOrder}`;
        const badgeW = orderText.length > 5 ? 36 : 30;
        const badgeH = 13;
        const badgeX = n.width - badgeW - 5;
        const badgeY = 5;

        card.append('rect')
          .attr('x', badgeX)
          .attr('y', badgeY)
          .attr('width', badgeW)
          .attr('height', badgeH)
          .attr('rx', 4)
          .attr('fill', '#fef3c7')
          .attr('stroke', '#fde68a')
          .attr('stroke-width', 0.8);

        card.append('text')
          .attr('x', badgeX + badgeW / 2)
          .attr('y', badgeY + 9.5)
          .attr('text-anchor', 'middle')
          .attr('font-size', 8)
          .attr('font-weight', 700)
          .attr('fill', '#92400e')
          .text(orderText);
      }

      // Họ và đời thứ (Subtitle)
      const lastName = (p.lastName || '').trim();
      const subInfo = (lastName ? lastName + ' · ' : '') + 'Đời ' + p.generation;

      card.append('text')
        .attr('x', 36)
        .attr('y', 37)
        .attr('font-size', 10.5)
        .attr('font-weight', 500)
        .attr('fill', '#64748b')
        .text(subInfo);

      // Năm sinh / năm mất ở góc dưới phải
      let dateText = '';
      if (isDeceased) {
        const deathYear = p.deathDate ? new Date(p.deathDate).getFullYear() : null;
        const birthYear = p.birthDate ? new Date(p.birthDate).getFullYear() : null;
        if (birthYear && deathYear) dateText = `${birthYear}–${deathYear}`;
        else if (deathYear) dateText = `† ${deathYear}`;
        else dateText = '†';
      } else if (p.birthDate) {
        dateText = `* ${new Date(p.birthDate).getFullYear()}`;
      }

      if (dateText) {
        card.append('text')
          .attr('x', n.width - 8)
          .attr('y', n.height - 7)
          .attr('text-anchor', 'end')
          .attr('font-size', 9)
          .attr('font-weight', 600)
          .attr('fill', isDeceased ? '#94a3b8' : '#16a34a')
          .text(dateText);
      }
    }

    // 5. Căn giữa toàn cây (Fit-to-view)
    const fitView = (animated = true) => {
      const bbox = g.node()?.getBBox() ?? { x: 0, y: 0, width, height };
      const safeBboxWidth = Math.max(bbox.width, 120);
      const safeBboxHeight = Math.max(bbox.height, 120);

      const scale = Math.min(width / safeBboxWidth, height / safeBboxHeight, 1.05) * 0.92;
      const tx = (width - safeBboxWidth * scale) / 2 - bbox.x * scale;
      const ty = Math.max(28, (height - safeBboxHeight * scale) / 2 - bbox.y * scale);

      const transform = d3.zoomIdentity.translate(tx, ty).scale(scale);
      if (animated) {
        svg.transition().duration(450).call(zoom.transform, transform);
      } else {
        svg.call(zoom.transform, transform);
      }
    };

    fitRef.current = () => fitView(true);

    // Zoom In / Out / Reset handlers
    zoomInRef.current = () => {
      svg.transition().duration(250).call(zoom.scaleBy, 1.25);
    };
    zoomOutRef.current = () => {
      svg.transition().duration(250).call(zoom.scaleBy, 0.8);
    };
    resetZoomRef.current = () => {
      const current = d3.zoomTransform(svg.node()!);
      svg.transition().duration(300).call(
        zoom.transform,
        d3.zoomIdentity.translate(current.x, current.y).scale(1),
      );
    };

    // Focus vào một nhân vật cụ thể (Smooth Auto-center)
    focusPersonRef.current = (pId: string) => {
      const targetNode = layout.nodes.find((n) => n.person.id === pId);
      if (!targetNode) return;

      const currentK = Math.max(d3.zoomTransform(svg.node()!).k, 0.9);
      const tx = width / 2 - targetNode.centerX * currentK;
      const ty = height / 2 - targetNode.centerY * currentK;

      svg.transition().duration(400).call(
        zoom.transform,
        d3.zoomIdentity.translate(tx, ty).scale(currentK),
      );
    };

    // Fit-to-view lần đầu khi mount
    fitView(false);
  }, [nodes, couples, parentLinks, selectedId, highlightId, onPersonClick]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Khi focusId thay đổi từ ngoài (ví dụ search match), tự động cuộn đến nhân vật
  useEffect(() => {
    if (focusId) {
      focusPersonRef.current(focusId);
    }
  }, [focusId]);

  // Trạng thái trống (Empty State)
  if (nodes.length === 0) {
    return (
      <div className="relative h-full w-full">
        <div
          ref={containerRef}
          className="w-full h-[calc(100vh-140px)] min-h-[520px] rounded-2xl border bg-white dark:bg-zinc-900 flex flex-col items-center justify-center p-6 text-center shadow-inner"
        >
          <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-zinc-800 text-amber-600 flex items-center justify-center text-3xl mb-4 shadow-sm border border-amber-200 dark:border-zinc-700">
            🌳
          </div>
          <h3 className="font-serif font-bold text-lg text-foreground">Gia phả chưa có thành viên</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1.5 mb-5 leading-relaxed">
            Hãy bắt đầu xây dựng cây gia phả bằng cách thêm người đầu tiên (cụ tổ hoặc người đứng đầu chi họ).
          </p>
          {onAddPersonClick && (
            <button
              onClick={onAddPersonClick}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow transition flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" /> Thêm người đầu tiên
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      {/* Vùng Canvas SVG */}
      <div
        ref={containerRef}
        className="w-full h-[calc(100vh-140px)] min-h-[520px] rounded-2xl border bg-white dark:bg-zinc-900 overflow-hidden shadow-sm"
      />

      {/* Floating Tree Toolbar (Điều khiển Zoom/Fit linh hoạt) */}
      <div className="absolute bottom-4 right-4 flex items-center gap-1.5 p-1 rounded-xl bg-white/95 dark:bg-zinc-800/95 backdrop-blur border shadow-md">
        <button
          onClick={() => zoomInRef.current()}
          title="Phóng to (+)"
          aria-label="Phóng to"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        <button
          onClick={() => zoomOutRef.current()}
          title="Thu nhỏ (−)"
          aria-label="Thu nhỏ"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        <div className="h-4 w-[1px] bg-zinc-200 dark:bg-zinc-700 mx-0.5" />

        <button
          onClick={() => resetZoomRef.current()}
          title="Tỷ lệ 100%"
          aria-label="Đặt lại tỷ lệ 100%"
          className="px-2 h-8 rounded-lg flex items-center justify-center text-[11px] font-bold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition"
        >
          {zoomPercent}%
        </button>

        <button
          onClick={() => fitRef.current()}
          title="Thu về toàn khung hình"
          aria-label="Thu về toàn khung hình"
          className="px-2.5 h-8 rounded-lg flex items-center gap-1 text-xs font-semibold bg-zinc-100 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-600 transition"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Khung</span>
        </button>
      </div>
    </div>
  );
}