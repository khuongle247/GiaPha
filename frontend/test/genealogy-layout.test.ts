import { buildGenealogyLayout } from '../src/components/family-tree/layout/genealogy-layout';
import {
  GenealogyPerson,
  SpouseEdge,
  ParentLink,
  LayoutResult,
} from '../src/components/family-tree/layout/types';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    throw new Error(`FAILED ASSERTION: ${msg}`);
  }
}

/**
 * Kiểm tra va chạm hình học (Collision Assertion):
 * Cho mọi cặp thẻ cá nhân (card A, card B), hai hình chữ nhật không được giao nhau.
 */
function assertNoCollision(result: LayoutResult, testName: string) {
  const { nodes } = result;
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i];
      const b = nodes[j];

      const xOverlap = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
      const yOverlap = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

      if (xOverlap > 0 && yOverlap > 0) {
        throw new Error(
          `[${testName}] PHÁT HIỆN VA CHẠM THẺ: Thẻ "${a.person.id}" [x=${a.x}, y=${a.y}, w=${a.width}, h=${a.height}] ` +
          `va chạm với thẻ "${b.person.id}" [x=${b.x}, y=${b.y}, w=${b.width}, h=${b.height}]. ` +
          `Vùng giao: dx=${xOverlap}, dy=${yOverlap}`,
        );
      }
    }
  }
}

/**
 * Kiểm tra 8 Bất biến Phả hệ (8 Graph Invariants):
 */
function assertInvariants(
  inputPersons: GenealogyPerson[],
  inputSpouses: SpouseEdge[],
  inputParentLinks: ParentLink[],
  result: LayoutResult,
  testName: string,
) {
  const { nodes, edges } = result;

  // Invariant 1: Mỗi Person ID xuất hiện đúng 1 lần
  const renderedPersonIds = nodes.map((n) => n.person.id);
  const uniqueRenderedIds = new Set(renderedPersonIds);
  assert(
    renderedPersonIds.length === uniqueRenderedIds.size,
    `[${testName}] Invariant 1: Trùng lặp thẻ person trong output (${renderedPersonIds.length} vs ${uniqueRenderedIds.size})`,
  );
  assert(
    uniqueRenderedIds.size === inputPersons.length,
    `[${testName}] Invariant 1: Thiếu hoặc thừa personId so với input (${uniqueRenderedIds.size} vs ${inputPersons.length})`,
  );

  // Invariant 2 & Invariant 7: Mọi quan hệ SPOUSE hợp lệ đều xuất hiện đủ
  const spouseEdges = edges.filter((e) => e.type === 'SPOUSE');
  assert(
    spouseEdges.length === inputSpouses.length,
    `[${testName}] Invariant 2 & 7: Số cạnh SPOUSE không khớp input (${spouseEdges.length} vs ${inputSpouses.length})`,
  );

  // Invariant 3 & Invariant 5: Mọi quan hệ PARENT_CHILD hợp lệ đều xuất hiện đủ
  const pcEdges = edges.filter((e) => e.type === 'PARENT_CHILD');
  assert(
    pcEdges.length === inputParentLinks.length,
    `[${testName}] Invariant 3 & 5: Số cạnh PARENT_CHILD không khớp input (${pcEdges.length} vs ${inputParentLinks.length})`,
  );

  // Invariant 4: Không có cạnh SPOUSE nào bị biến thành PARENT_CHILD
  for (const se of spouseEdges) {
    assert(
      se.type === 'SPOUSE' && se.label === '⚭',
      `[${testName}] Invariant 4: Cạnh hôn phối bị biến dạng hoặc mất nhãn`,
    );
  }

  // Invariant 6: Không xuất hiện Person nào không có trong input
  const inputPersonIdSet = new Set(inputPersons.map((p) => p.id));
  for (const n of nodes) {
    assert(
      inputPersonIdSet.has(n.person.id),
      `[${testName}] Invariant 6: Xuất hiện person lạ không có trong input: ${n.person.id}`,
    );
  }

  // Invariant 8: Multiple parents được bảo toàn
  const childEdgesMap = new Map<string, number>();
  for (const pe of pcEdges) {
    if (pe.childId) {
      childEdgesMap.set(pe.childId, (childEdgesMap.get(pe.childId) ?? 0) + 1);
    }
  }
  for (const pl of inputParentLinks) {
    assert(
      (childEdgesMap.get(pl.childId) ?? 0) >= 1,
      `[${testName}] Invariant 8: Mất cạnh nối cha mẹ tới con ${pl.childId}`,
    );
  }
}

// ==========================================
// TEST SUITE: 8 TEST CASES
// ==========================================

function runTests() {
  console.log('=== KHỞI ĐỘNG BỘ TEST GENEALOGY GRAPH MODEL & LAYOUT ENGINE (PHASE C.1) ===\n');

  // Case 1: Simple family (3 generations, 3 persons)
  {
    const name = 'Case 1 — Simple family';
    const persons: GenealogyPerson[] = [
      { id: 'gf', firstName: 'Ông', lastName: 'Lê', generation: 1 },
      { id: 'f', firstName: 'Cha', lastName: 'Lê', generation: 2 },
      { id: 'c', firstName: 'Con', lastName: 'Lê', generation: 3 },
    ];
    const parentLinks: ParentLink[] = [
      { id: 'l1', parentId: 'gf', childId: 'f' },
      { id: 'l2', parentId: 'f', childId: 'c' },
    ];
    const result = buildGenealogyLayout(persons, [], parentLinks);

    assertNoCollision(result, name);
    assertInvariants(persons, [], parentLinks, result, name);

    const gf = result.nodes.find((n) => n.person.id === 'gf')!;
    const f = result.nodes.find((n) => n.person.id === 'f')!;
    const c = result.nodes.find((n) => n.person.id === 'c')!;
    assert(gf.y < f.y && f.y < c.y, `${name}: Thứ tự trục Y không tăng dần theo thế hệ`);

    console.log(`✅ ${name}: PASS (3 persons, 3 generation rows, 0 collision)`);
  }

  // Case 2 — Couple (A ⚭ B -> C)
  {
    const name = 'Case 2 — Couple + Child';
    const persons: GenealogyPerson[] = [
      { id: 'A', firstName: 'Chồng A', lastName: 'Trần', gender: 'MALE', generation: 1 },
      { id: 'B', firstName: 'Vợ B', lastName: 'Nguyễn', gender: 'FEMALE', generation: 1 },
      { id: 'C', firstName: 'Con C', lastName: 'Trần', gender: 'MALE', generation: 2 },
    ];
    const spouses: SpouseEdge[] = [{ id: 's1', partnerAId: 'A', partnerBId: 'B' }];
    const parentLinks: ParentLink[] = [
      { id: 'p1', parentId: 'A', childId: 'C' },
      { id: 'p2', parentId: 'B', childId: 'C' },
    ];
    const result = buildGenealogyLayout(persons, spouses, parentLinks);

    assertNoCollision(result, name);
    assertInvariants(persons, spouses, parentLinks, result, name);

    const nodeA = result.nodes.find((n) => n.person.id === 'A')!;
    const nodeB = result.nodes.find((n) => n.person.id === 'B')!;
    const nodeC = result.nodes.find((n) => n.person.id === 'C')!;

    assert(nodeA.unitId === nodeB.unitId, `${name}: A và B phải chung CoupleUnit`);
    assert(nodeA.y === nodeB.y, `${name}: A và B phải cùng hàng Y`);
    assert(nodeC.y > nodeA.y, `${name}: C phải nằm dưới thế hệ cha mẹ`);

    console.log(`✅ ${name}: PASS (A & B chung cụm, C ở dưới, 0 collision)`);
  }

  // Case 3 — Married siblings (Tránh bug đè 2 cặp vợ chồng anh em)
  {
    const name = 'Case 3 — Married siblings (Collision test)';
    const persons: GenealogyPerson[] = [
      { id: 'P', firstName: 'Cha P', lastName: 'Lê', generation: 1 },
      { id: 'A', firstName: 'Anh A', lastName: 'Lê', generation: 2 },
      { id: 'X', firstName: 'Chị dâu X', lastName: 'Võ', generation: 2 },
      { id: 'B', firstName: 'Em B', lastName: 'Lê', generation: 2 },
      { id: 'Y', firstName: 'Em dâu Y', lastName: 'Phan', generation: 2 },
    ];
    const spouses: SpouseEdge[] = [
      { id: 's1', partnerAId: 'A', partnerBId: 'X' },
      { id: 's2', partnerAId: 'B', partnerBId: 'Y' },
    ];
    const parentLinks: ParentLink[] = [
      { id: 'p1', parentId: 'P', childId: 'A' },
      { id: 'p2', parentId: 'P', childId: 'B' },
    ];
    const result = buildGenealogyLayout(persons, spouses, parentLinks);

    assertNoCollision(result, name);
    assertInvariants(persons, spouses, parentLinks, result, name);

    // Xác minh khoảng cách giữa cụm gia đình A và cụm gia đình B >= SIBLING_GAP
    const nodeA = result.nodes.find((n) => n.person.id === 'A')!;
    const nodeX = result.nodes.find((n) => n.person.id === 'X')!;
    const nodeB = result.nodes.find((n) => n.person.id === 'B')!;
    const nodeY = result.nodes.find((n) => n.person.id === 'Y')!;

    const maxAX = Math.max(nodeA.x + nodeA.width, nodeX.x + nodeX.width);
    const minBY = Math.min(nodeB.x, nodeY.x);
    const gap = minBY - maxAX;

    assert(gap >= 30, `${name}: Khoảng cách giữa 2 cặp vợ chồng anh em quá sát: ${gap}px`);
    console.log(`✅ ${name}: PASS (Hai cặp vợ chồng anh em cách nhau ${gap}px, không đè lấn)`);
  }

  // Case 4 — Multiple spouses (A ⚭ B, A ⚭ C)
  {
    const name = 'Case 4 — Multiple spouses';
    const persons: GenealogyPerson[] = [
      { id: 'A', firstName: 'Chồng A', lastName: 'Lê', generation: 1 },
      { id: 'B', firstName: 'Vợ B (Chánh thất)', lastName: 'Đỗ', generation: 1 },
      { id: 'C', firstName: 'Vợ C (Kế thất)', lastName: 'Hoàng', generation: 1 },
    ];
    const spouses: SpouseEdge[] = [
      { id: 's1', partnerAId: 'A', partnerBId: 'B' },
      { id: 's2', partnerAId: 'A', partnerBId: 'C' },
    ];
    const result = buildGenealogyLayout(persons, spouses, []);

    assertNoCollision(result, name);
    assertInvariants(persons, spouses, [], result, name);

    assert(result.nodes.length === 3, `${name}: Đủ 3 người B, A, C`);
    const unitA = result.units.find((u) => u.personIds.includes('A'))!;
    assert(unitA.personIds.length === 3, `${name}: Cụm hôn phối phải chứa cả 3 người B, A, C`);

    console.log(`✅ ${name}: PASS (Hỗ trợ đa thê/đa phu [B, A, C] trong cùng cụm, 0 collision)`);
  }

  // Case 5 — Multiple parents (A -> C, B -> C)
  {
    const name = 'Case 5 — Multiple parents';
    const persons: GenealogyPerson[] = [
      { id: 'A', firstName: 'Cha A', lastName: 'Phạm', generation: 1 },
      { id: 'B', firstName: 'Mẹ B', lastName: 'Mai', generation: 1 },
      { id: 'C', firstName: 'Con C', lastName: 'Phạm', generation: 2 },
    ];
    // Không có quan hệ vợ chồng (cha mẹ đơn thân hoặc ly hôn không trong cụm)
    const parentLinks: ParentLink[] = [
      { id: 'p1', parentId: 'A', childId: 'C' },
      { id: 'p2', parentId: 'B', childId: 'C' },
    ];
    const result = buildGenealogyLayout(persons, [], parentLinks);

    assertNoCollision(result, name);
    assertInvariants(persons, [], parentLinks, result, name);

    const cCards = result.nodes.filter((n) => n.person.id === 'C');
    assert(cCards.length === 1, `${name}: Person C chỉ được phép xuất hiện đúng 1 lần`);

    console.log(`✅ ${name}: PASS (Con C có 2 cha mẹ độc lập, C không bị duplicate)`);
  }

  // Case 6 — Couple + Children
  {
    const name = 'Case 6 — Couple + Children';
    const persons: GenealogyPerson[] = [
      { id: 'A', firstName: 'Cha A', lastName: 'Lê', generation: 1 },
      { id: 'B', firstName: 'Mẹ B', lastName: 'Trịnh', generation: 1 },
      { id: 'C1', firstName: 'Con 1', lastName: 'Lê', generation: 2 },
      { id: 'C2', firstName: 'Con 2', lastName: 'Lê', generation: 2 },
    ];
    const spouses: SpouseEdge[] = [{ id: 's1', partnerAId: 'A', partnerBId: 'B' }];
    const parentLinks: ParentLink[] = [
      { id: 'p1', parentId: 'A', childId: 'C1' },
      { id: 'p2', parentId: 'B', childId: 'C1' },
      { id: 'p3', parentId: 'A', childId: 'C2' },
      { id: 'p4', parentId: 'B', childId: 'C2' },
    ];
    const result = buildGenealogyLayout(persons, spouses, parentLinks);

    assertNoCollision(result, name);
    assertInvariants(persons, spouses, parentLinks, result, name);

    console.log(`✅ ${name}: PASS (Cặp vợ chồng và 2 con cái bố trí chuẩn mực)`);
  }

  // Case 7 — Multiple roots (Các cây độc lập với độ rộng khác nhau)
  {
    const name = 'Case 7 — Multiple roots (Adaptive spacing)';
    const persons: GenealogyPerson[] = [
      // Root A (cây rộng 3 nhánh con)
      { id: 'A', firstName: 'Gốc A', lastName: 'Ngô', generation: 1 },
      { id: 'A1', firstName: 'Con A1', lastName: 'Ngô', generation: 2 },
      { id: 'A2', firstName: 'Con A2', lastName: 'Ngô', generation: 2 },
      { id: 'A3', firstName: 'Con A3', lastName: 'Ngô', generation: 2 },
      // Root B (cây đơn)
      { id: 'B', firstName: 'Gốc B', lastName: 'Đinh', generation: 1 },
      { id: 'B1', firstName: 'Con B1', lastName: 'Đinh', generation: 2 },
      // Root C (cây sâu)
      { id: 'C', firstName: 'Gốc C', lastName: 'Lý', generation: 1 },
      { id: 'C1', firstName: 'Con C1', lastName: 'Lý', generation: 2 },
      { id: 'C2', firstName: 'Cháu C2', lastName: 'Lý', generation: 3 },
    ];
    const parentLinks: ParentLink[] = [
      { id: 'pA1', parentId: 'A', childId: 'A1' },
      { id: 'pA2', parentId: 'A', childId: 'A2' },
      { id: 'pA3', parentId: 'A', childId: 'A3' },
      { id: 'pB1', parentId: 'B', childId: 'B1' },
      { id: 'pC1', parentId: 'C', childId: 'C1' },
      { id: 'pC2', parentId: 'C1', childId: 'C2' },
    ];
    const result = buildGenealogyLayout(persons, [], parentLinks);

    assertNoCollision(result, name);
    assertInvariants(persons, [], parentLinks, result, name);

    // Kiểm tra không dùng hardcoded offset i * 420:
    // Cây A có 3 con rộng ít nhất 3 * 140 + 2 * 48 = 516px. Cây B phải bắt đầu sau cây A!
    const maxTreeAX = Math.max(
      ...result.nodes.filter((n) => n.person.id.startsWith('A')).map((n) => n.x + n.width),
    );
    const minTreeBX = Math.min(
      ...result.nodes.filter((n) => n.person.id.startsWith('B')).map((n) => n.x),
    );
    assert(
      minTreeBX >= maxTreeAX + 40,
      `${name}: Cây B bị đè vào vùng cây A (${minTreeBX} vs ${maxTreeAX})`,
    );

    console.log(`✅ ${name}: PASS (Các cây gốc độc lập cách nhau chuẩn theo bounding box thực tế)`);
  }

  // Case 8 — Complex family (Tổng hợp toàn bộ các tình huống)
  {
    const name = 'Case 8 — Complex family (Full Integration)';
    const persons: GenealogyPerson[] = [
      // Cụ tổ
      { id: 'root1', firstName: 'Cụ Tổ', lastName: 'Lê', generation: 1 },
      // Đời 2: 2 anh em đều có gia đình, trong đó anh cả lấy 2 vợ
      { id: 'c1', firstName: 'Trưởng Nam', lastName: 'Lê', generation: 2 },
      { id: 'w1a', firstName: 'Bà Cả', lastName: 'Nguyễn', generation: 2 },
      { id: 'w1b', firstName: 'Bà Hai', lastName: 'Trần', generation: 2 },
      { id: 'c2', firstName: 'Thứ Nam', lastName: 'Lê', generation: 2 },
      { id: 'w2', firstName: 'Thím Hai', lastName: 'Hoàng', generation: 2 },
      // Đời 3: Con của bà Cả, con của bà Hai, con của thứ nam
      { id: 'g1a', firstName: 'Cháu 1 (Bà Cả)', lastName: 'Lê', generation: 3 },
      { id: 'g1b', firstName: 'Cháu 2 (Bà Hai)', lastName: 'Lê', generation: 3 },
      { id: 'g2a', firstName: 'Cháu 3 (Thứ nam)', lastName: 'Lê', generation: 3 },
      // Nhánh độc lập (Cây thứ 2)
      { id: 'root2', firstName: 'Cụ Bạn', lastName: 'Vũ', generation: 1 },
      { id: 'v1', firstName: 'Con Cụ Bạn', lastName: 'Vũ', generation: 2 },
    ];
    const spouses: SpouseEdge[] = [
      { id: 's1a', partnerAId: 'c1', partnerBId: 'w1a' },
      { id: 's1b', partnerAId: 'c1', partnerBId: 'w1b' },
      { id: 's2', partnerAId: 'c2', partnerBId: 'w2' },
    ];
    const parentLinks: ParentLink[] = [
      { id: 'p1', parentId: 'root1', childId: 'c1' },
      { id: 'p2', parentId: 'root1', childId: 'c2' },
      { id: 'pc1a', parentId: 'c1', childId: 'g1a' },
      { id: 'pc1a_m', parentId: 'w1a', childId: 'g1a' },
      { id: 'pc1b', parentId: 'c1', childId: 'g1b' },
      { id: 'pc1b_m', parentId: 'w1b', childId: 'g1b' },
      { id: 'pc2', parentId: 'c2', childId: 'g2a' },
      { id: 'pc2_m', parentId: 'w2', childId: 'g2a' },
      { id: 'pr2', parentId: 'root2', childId: 'v1' },
    ];

    const result = buildGenealogyLayout(persons, spouses, parentLinks);

    assertNoCollision(result, name);
    assertInvariants(persons, spouses, parentLinks, result, name);

    console.log(`✅ ${name}: PASS (Cây phức tạp gồm đa thê, anh em có gia đình, đa gốc: 0 collision, 8/8 invariants)`);
  }

  // Case Defensive: Chu trình bất thường (Cycle Safety Test)
  {
    const name = 'Case 9 — Defensive Cycle Safety';
    const persons: GenealogyPerson[] = [
      { id: 'A', firstName: 'A', lastName: '', generation: 1 },
      { id: 'B', firstName: 'B', lastName: '', generation: 2 },
      { id: 'C', firstName: 'C', lastName: '', generation: 3 },
    ];
    // Chu trình A -> B -> C -> A
    const parentLinks: ParentLink[] = [
      { id: 'p1', parentId: 'A', childId: 'B' },
      { id: 'p2', parentId: 'B', childId: 'C' },
      { id: 'p3', parentId: 'C', childId: 'A' },
    ];

    // Layout algorithm không được ném lỗi, không được infinite loop
    const result = buildGenealogyLayout(persons, [], parentLinks);
    assert(result.warnings.length > 0, `${name}: Phải sinh warning khi có chu trình`);
    assert(result.nodes.length === 3, `${name}: Phải render an toàn 3 nodes`);
    assertNoCollision(result, name);

    console.log(`✅ ${name}: PASS (Phát hiện và cắt chu trình phòng vệ an toàn, không treo trình duyệt)`);
  }

  console.log('\n======================================================');
  console.log('TẤT CẢ 9 BỘ TEST PHẢ HỆ VÀ HÌNH HỌC ĐỀU ĐẠT CHUẨN PASS!');
  console.log('======================================================\n');
}

runTests();
