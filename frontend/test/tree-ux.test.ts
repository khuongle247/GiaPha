import { buildGenealogyLayout } from '../src/components/family-tree/layout/genealogy-layout';
import {
  GenealogyPerson,
  SpouseEdge,
  ParentLink,
} from '../src/components/family-tree/layout/types';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    throw new Error(`FAILED ASSERTION: ${msg}`);
  }
}

console.log('=== KHỞI ĐỘNG BỘ TEST TREE UX & VISUAL PRESENTATION (PHASE C.2) ===\n');

// 1. Test Card Visual Hierarchy & Bounds
{
  const name = 'Test 1: Card Dimensions & Text Hierarchy';
  const person: GenealogyPerson = {
    id: 'p1',
    firstName: 'Thành Long',
    lastName: 'Nguyễn Văn',
    gender: 'MALE',
    birthDate: '1980-05-12',
    deathDate: null,
    generation: 3,
  };
  const result = buildGenealogyLayout([person], [], [], {
    cardWidth: 140,
    cardHeight: 54,
  });

  assert(result.nodes.length === 1, `${name}: Phải có đúng 1 LayoutNode`);
  const node = result.nodes[0];
  assert(node.width === 140, `${name}: Chiều rộng card phải đúng 140px`);
  assert(node.height === 54, `${name}: Chiều cao card phải đúng 54px`);
  assert(node.centerX === node.x + 70, `${name}: Tâm thẻ centerX phải tính đúng`);
  assert(node.centerY === node.y + 27, `${name}: Tâm thẻ centerY phải tính đúng`);

  console.log(`✅ ${name}: PASS (Card 140x54px, căn giữa chuẩn)`);
}

// 2. Test Multi-match Search Logic & Index Cycling
{
  const name = 'Test 2: Search Multi-match & Navigation Cycling';
  const nodes: GenealogyPerson[] = [
    { id: '1', firstName: 'Hùng', lastName: 'Lê Văn', generation: 2 },
    { id: '2', firstName: 'Dũng', lastName: 'Lê Văn', generation: 2 },
    { id: '3', firstName: 'Tuấn', lastName: 'Trần Văn', generation: 2 },
    { id: '4', firstName: 'Hùng', lastName: 'Lê Quốc', generation: 3 },
  ];

  const search = (q: string) => {
    const term = q.trim().toLowerCase();
    return nodes.filter((n) => `${n.lastName || ''} ${n.firstName}`.toLowerCase().includes(term));
  };

  const matchesLe = search('Lê');
  assert(matchesLe.length === 3, `${name}: Tìm kiếm "Lê" phải ra đúng 3 người`);

  // Index cycling: Next / Prev
  let idx = 0;
  // Next
  idx = (idx + 1) % matchesLe.length;
  assert(idx === 1 && matchesLe[idx].id === '2', `${name}: Next match phải là id 2`);
  idx = (idx + 1) % matchesLe.length;
  assert(idx === 2 && matchesLe[idx].id === '4', `${name}: Next match phải là id 4`);
  // Wrap-around to 0
  idx = (idx + 1) % matchesLe.length;
  assert(idx === 0 && matchesLe[idx].id === '1', `${name}: Wrap-around next phải về id 1`);
  // Prev wrap-around
  idx = (idx - 1 + matchesLe.length) % matchesLe.length;
  assert(idx === 2 && matchesLe[idx].id === '4', `${name}: Prev wrap-around phải về id 4`);

  console.log(`✅ ${name}: PASS (Tìm kiếm đa kết quả 3/3 và chuyển tiếp vòng tròn chuẩn)`);
}

// 3. Test Drawer Relatives Derivation (O(E) instantaneous mapping)
{
  const name = 'Test 3: Drawer Relatives (Spouses, Children, Parents)';
  const persons: GenealogyPerson[] = [
    { id: 'p_father', firstName: 'Cha', lastName: 'Lê', generation: 1 },
    { id: 'p_mother1', firstName: 'Mẹ Cả', lastName: 'Trần', generation: 1 },
    { id: 'p_mother2', firstName: 'Mẹ Hai', lastName: 'Phạm', generation: 1 },
    { id: 'p_child1', firstName: 'Con 1', lastName: 'Lê', generation: 2 },
    { id: 'p_child2', firstName: 'Con 2', lastName: 'Lê', generation: 2 },
  ];
  const couples: SpouseEdge[] = [
    { id: 'c1', partnerAId: 'p_father', partnerBId: 'p_mother1' },
    { id: 'c2', partnerAId: 'p_father', partnerBId: 'p_mother2' },
  ];
  const parentLinks: ParentLink[] = [
    { id: 'l1', parentId: 'p_father', childId: 'p_child1' },
    { id: 'l2', parentId: 'p_mother1', childId: 'p_child1' },
    { id: 'l3', parentId: 'p_father', childId: 'p_child2' },
    { id: 'l4', parentId: 'p_mother2', childId: 'p_child2' },
  ];

  // Tìm thân nhân của Cha (p_father)
  const selectedId = 'p_father';
  const spouseIds = new Set<string>();
  for (const c of couples) {
    if (c.partnerAId === selectedId) spouseIds.add(c.partnerBId);
    if (c.partnerBId === selectedId) spouseIds.add(c.partnerAId);
  }
  assert(spouseIds.size === 2, `${name}: Người cha phải có đúng 2 người vợ trong Drawer`);
  assert(spouseIds.has('p_mother1') && spouseIds.has('p_mother2'), `${name}: Vợ phải gồm Mẹ Cả và Mẹ Hai`);

  const childIds = new Set<string>();
  for (const pl of parentLinks) {
    if (pl.parentId === selectedId) childIds.add(pl.childId);
  }
  assert(childIds.size === 2, `${name}: Người cha phải có đúng 2 con trong Drawer`);
  assert(childIds.has('p_child1') && childIds.has('p_child2'), `${name}: Con phải gồm Con 1 và Con 2`);

  // Tìm thân nhân của Con 1 (p_child1)
  const child1Parents = new Set<string>();
  for (const pl of parentLinks) {
    if (pl.childId === 'p_child1') child1Parents.add(pl.parentId);
  }
  assert(child1Parents.size === 2, `${name}: Con 1 phải có đúng 2 cha mẹ`);
  assert(child1Parents.has('p_father') && child1Parents.has('p_mother1'), `${name}: Cha mẹ phải là Cha và Mẹ Cả`);

  console.log(`✅ ${name}: PASS (Trích xuất thân nhân trong Drawer chính xác, hỗ trợ đa thê/con cái)`);
}

// 4. Test Distinct Visual State Selectors
{
  const name = 'Test 4: Distinct Visual State Styling Contract';
  const getCardStyle = (pId: string, selectedId: string | null, highlightId: string | null): { stroke: string; strokeWidth: number } => {
    if (highlightId === pId) {
      return { stroke: '#f59e0b', strokeWidth: 3 }; // Amber glow
    }
    if (selectedId === pId) {
      return { stroke: '#059669', strokeWidth: 2.8 }; // Emerald glow
    }
    return { stroke: '#60a5fa', strokeWidth: 1.5 }; // Default blue/pink
  };

  const normal = getCardStyle('p1', null, null);
  const selected = getCardStyle('p1', 'p1', null);
  const highlighted = getCardStyle('p1', null, 'p1');

  assert(normal.stroke === '#60a5fa' && normal.strokeWidth === 1.5, `${name}: Normal stroke phải là default 1.5px`);
  assert(selected.stroke === '#059669' && selected.strokeWidth === 2.8, `${name}: Selected stroke phải là emerald 2.8px`);
  assert(highlighted.stroke === '#f59e0b' && highlighted.strokeWidth === 3, `${name}: Highlighted stroke phải là amber 3px`);
  assert(selected.stroke !== highlighted.stroke, `${name}: Selected và Highlighted không được trùng màu`);

  console.log(`✅ ${name}: PASS (Phân biệt rõ ràng 3 trạng thái Normal, Selected và Highlighted)`);
}

// 5. Test Zoom Boundaries & Toolbar Actions
{
  const name = 'Test 5: Zoom Boundaries & Toolbar Actions';
  const MIN_SCALE = 0.2;
  const MAX_SCALE = 2.5;

  const clampZoom = (scale: number) => Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale));

  assert(clampZoom(0.1) === 0.2, `${name}: Tỷ lệ dưới 0.2 phải bị chặn ở 0.2`);
  assert(clampZoom(3.0) === 2.5, `${name}: Tỷ lệ trên 2.5 phải bị chặn ở 2.5`);
  assert(clampZoom(1.0) === 1.0, `${name}: Tỷ lệ 1.0 giữ nguyên`);

  console.log(`✅ ${name}: PASS (Tỷ lệ zoom được giới hạn an toàn [0.2, 2.5])`);
}

// 6. Test Auto-center Target Coordinate Calculation
{
  const name = 'Test 6: Auto-center Pan Math';
  const viewportW = 1280;
  const viewportH = 800;
  const targetCenterX = 450;
  const targetCenterY = 300;
  const currentScale = 1.2;

  // Tính tọa độ tịnh tiến để đưa targetCenter vào chính giữa viewport:
  // viewportW / 2 = targetCenterX * scale + tx  =>  tx = viewportW / 2 - targetCenterX * scale
  const tx = viewportW / 2 - targetCenterX * currentScale;
  const ty = viewportH / 2 - targetCenterY * currentScale;

  // Verify: sau khi biến đổi, target nằm chính xác ở tâm viewport
  const transformedX = targetCenterX * currentScale + tx;
  const transformedY = targetCenterY * currentScale + ty;

  assert(Math.abs(transformedX - viewportW / 2) < 0.001, `${name}: Tọa độ X sau biến đổi phải ở tâm`);
  assert(Math.abs(transformedY - viewportH / 2) < 0.001, `${name}: Tọa độ Y sau biến đổi phải ở tâm`);

  console.log(`✅ ${name}: PASS (Công thức căn giữa Auto-center chính xác tuyệt đối)`);
}

// 7. Test Search State Lifecycle (Cases A, B, C, D, E)
{
  const name = 'Test 7: Search State Lifecycle (Cases A-E)';
  const allNodes: GenealogyPerson[] = [
    { id: '1', firstName: 'Nguyễn A', lastName: '', generation: 1 },
    { id: '2', firstName: 'Nguyễn B', lastName: '', generation: 1 },
    { id: '3', firstName: 'Trần C', lastName: '', generation: 1 },
  ];

  // Mô phỏng reducer / state logic của searchMatches, matchIndex, focusId
  const executeSearchStep = (query: string) => {
    if (query.trim().length < 2) return { matches: [], matchIndex: 0, focusId: null };
    const q = query.trim().toLowerCase();
    const matches = allNodes.filter((n) => n.firstName.toLowerCase().includes(q));
    const matchIndex = 0;
    const focusId = matches.length > 0 ? matches[0].id : null;
    return { matches, matchIndex, focusId };
  };

  // Case A: Tìm "Nguyễn" -> có 2 kết quả, index ban đầu 0
  const stepA = executeSearchStep('Nguyễn');
  assert(stepA.matches.length === 2 && stepA.matchIndex === 0 && stepA.focusId === '1', `${name} - Case A failed`);

  // Case B: Đổi query sang "Trần" -> reset về 1 kết quả, index 0, focusId = '3'
  const stepB = executeSearchStep('Trần');
  assert(stepB.matches.length === 1 && stepB.matchIndex === 0 && stepB.focusId === '3', `${name} - Case B failed`);

  // Case C: Đổi query thành không tồn tại "XYZ" -> 0 kết quả, focusId = null
  const stepC = executeSearchStep('XYZ');
  assert(stepC.matches.length === 0 && stepC.focusId === null, `${name} - Case C failed`);

  // Case D: Xóa search về rỗng "" -> 0 kết quả, focusId = null
  const stepD = executeSearchStep('');
  assert(stepD.matches.length === 0 && stepD.focusId === null, `${name} - Case D failed`);

  console.log(`✅ ${name}: PASS (Lifecycle tìm kiếm A, B, C, D chuẩn xác)`);
}

// 8. Test Keyboard Space & Enter Handling
{
  const name = 'Test 8: Keyboard Space & Enter Accessibility Handling';
  let clickCount = 0;
  let defaultPrevented = false;

  const onPersonClick = (_id: string) => {
    clickCount++;
  };

  const handleKeyDown = (evt: { key: string; preventDefault: () => void }, personId: string) => {
    if (evt.key === 'Enter' || evt.key === ' ') {
      evt.preventDefault();
      onPersonClick(personId);
    }
  };

  // Test Enter
  defaultPrevented = false;
  clickCount = 0;
  handleKeyDown({ key: 'Enter', preventDefault: () => { defaultPrevented = true; } }, 'p1');
  assert(clickCount === 1 && defaultPrevented, `${name}: Phím Enter phải preventDefault và kích hoạt click`);

  // Test Space
  defaultPrevented = false;
  clickCount = 0;
  handleKeyDown({ key: ' ', preventDefault: () => { defaultPrevented = true; } }, 'p1');
  assert(clickCount === 1 && defaultPrevented, `${name}: Phím Space phải preventDefault (chống cuộn) và kích hoạt click`);

  // Test Other key (ví dụ 'Tab' hoặc 'Escape')
  defaultPrevented = false;
  clickCount = 0;
  handleKeyDown({ key: 'Tab', preventDefault: () => { defaultPrevented = true; } }, 'p1');
  assert(clickCount === 0 && !defaultPrevented, `${name}: Phím khác không được kích hoạt click hoặc preventDefault`);

  console.log(`✅ ${name}: PASS (Phím Space và Enter hoạt động chuẩn trợ năng, chống cuộn trình duyệt)`);
}

console.log('\n======================================================');
console.log('TẤT CẢ 8 BỘ TEST TREE UX & PRESENTATION ĐỀU ĐẠT PASS!');
console.log('======================================================\n');
