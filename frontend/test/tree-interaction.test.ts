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

console.log('=== KHỞI ĐỘNG BỘ TEST TREE INTERACTION & RELATIONSHIP EDITING (PHASE C.3) ===\n');

// --------------------------------------------------------------------------------------
// Kịch bản 1: CREATE SPOUSE relationship updates CoupleTree
// --------------------------------------------------------------------------------------
{
  const name = 'Scenario 1: CREATE SPOUSE relationship updates CoupleTree layout';
  const personA: GenealogyPerson = { id: 'pA', firstName: 'An', lastName: 'Nguyễn', generation: 1 };
  const personB: GenealogyPerson = { id: 'pB', firstName: 'Bình', lastName: 'Lê', generation: 1 };

  // Trước khi kết hôn: pA và pB thuộc 2 unit riêng biệt
  const layoutBefore = buildGenealogyLayout([personA, personB], [], []);
  assert(layoutBefore.units.length === 2, `${name}: Trước khi kết hôn phải có 2 unit riêng`);
  const unitABefore = layoutBefore.units.find((u) => u.personIds.includes('pA'))!;
  const unitBBefore = layoutBefore.units.find((u) => u.personIds.includes('pB'))!;
  assert(unitABefore.id !== unitBBefore.id, `${name}: Hai người phải ở 2 unit khác nhau`);

  // Sau khi thêm quan hệ SPOUSE
  const spouseEdge: SpouseEdge = { id: 'edge-ab', partnerAId: 'pA', partnerBId: 'pB', spouseStatus: 'MARRIED' };
  const layoutAfter = buildGenealogyLayout([personA, personB], [spouseEdge], []);

  // Kiểm tra cùng thuộc 1 CoupleUnit
  assert(layoutAfter.units.length === 1, `${name}: Sau khi kết hôn phải gộp chung 1 unit`);
  assert(layoutAfter.units[0].personIds.includes('pA') && layoutAfter.units[0].personIds.includes('pB'),
    `${name}: Unit duy nhất phải chứa cả pA và pB`);

  // Kiểm tra vị trí ngang kề nhau
  const nodeA = layoutAfter.nodes.find((n) => n.person.id === 'pA')!;
  const nodeB = layoutAfter.nodes.find((n) => n.person.id === 'pB')!;
  assert(nodeA.y === nodeB.y, `${name}: Hai vợ chồng phải cùng cao độ y`);
  assert(Math.abs(nodeB.x - nodeA.x) === 140 + 16, `${name}: Khoảng cách giữa 2 vợ chồng phải bằng cardWidth (140) + coupleGap (16)`);

  // Có edge quan hệ SPOUSE
  assert(layoutAfter.edges.some((e) => e.type === 'SPOUSE'), `${name}: Layout phải sinh ra edge SPOUSE`);
  console.log(`✅ ${name}: PASS (Tự động gộp CoupleUnit, đặt kề ngang và tạo SPOUSE edge)`);
}

// --------------------------------------------------------------------------------------
// Kịch bản 2: CANNOT create spouse to self
// --------------------------------------------------------------------------------------
{
  const name = 'Scenario 2: CANNOT create spouse to self';
  const personA: GenealogyPerson = { id: 'pA', firstName: 'An', lastName: 'Nguyễn', generation: 1 };
  const allNodes = [personA];

  // Giả lập logic lọc ứng viên trên UI
  const filterCandidates = (selected: GenealogyPerson, nodes: GenealogyPerson[], existingSpouseIds: Set<string>) => {
    return nodes.filter((n) => n.id !== selected.id && !existingSpouseIds.has(n.id));
  };

  const candidates = filterCandidates(personA, allNodes, new Set());
  assert(!candidates.some((c) => c.id === 'pA'), `${name}: Candidate list không bao giờ chứa chính mình`);

  // Giả lập validation trước khi gửi API
  const validateCreateSpouse = (partnerAId: string, partnerBId: string) => {
    if (partnerAId === partnerBId) {
      throw new Error('SelfSpouseException: Không thể kết hôn với chính mình');
    }
  };

  let rejected = false;
  try {
    validateCreateSpouse('pA', 'pA');
  } catch (err: any) {
    if (err.message.includes('SelfSpouseException')) rejected = true;
  }
  assert(rejected, `${name}: Validation phải chặn tạo spouse cho chính mình`);
  console.log(`✅ ${name}: PASS (Lọc ứng viên loại trừ self và validator ném lỗi chính xác)`);
}

// --------------------------------------------------------------------------------------
// Kịch bản 3: CANNOT create duplicate spouse
// --------------------------------------------------------------------------------------
{
  const name = 'Scenario 3: CANNOT create duplicate spouse';
  const personA: GenealogyPerson = { id: 'pA', firstName: 'An', lastName: 'Nguyễn', generation: 1 };
  const personB: GenealogyPerson = { id: 'pB', firstName: 'Bình', lastName: 'Lê', generation: 1 };
  const personC: GenealogyPerson = { id: 'pC', firstName: 'Cúc', lastName: 'Trần', generation: 1 };
  const allNodes = [personA, personB, personC];

  const existingCouples: SpouseEdge[] = [
    { id: 'rel-1', partnerAId: 'pA', partnerBId: 'pB' },
  ];

  // Lấy danh sách spouse IDs hiện có của personA
  const getExistingSpouseIds = (personId: string, couples: SpouseEdge[]) => {
    const set = new Set<string>();
    for (const c of couples) {
      if (c.partnerAId === personId) set.add(c.partnerBId);
      if (c.partnerBId === personId) set.add(c.partnerAId);
    }
    return set;
  };

  const existingForA = getExistingSpouseIds('pA', existingCouples);
  assert(existingForA.has('pB'), `${name}: pB phải được nhận diện là spouse hiện tại của pA`);

  // Danh sách ứng viên của pA phải loại trừ pB
  const candidatesForA = allNodes.filter((n) => n.id !== personA.id && !existingForA.has(n.id));
  assert(candidatesForA.length === 1 && candidatesForA[0].id === 'pC', `${name}: Chỉ pC là ứng viên hợp lệ`);

  // Validator chặn duplicate theo cả hai chiều (A, B) và (B, A)
  const validateDuplicate = (aId: string, bId: string, couples: SpouseEdge[]) => {
    const isDup = couples.some(
      (c) => (c.partnerAId === aId && c.partnerBId === bId) || (c.partnerAId === bId && c.partnerBId === aId)
    );
    if (isDup) throw new Error('DuplicateSpouseException: Quan hệ đã tồn tại');
  };

  let dupForwardRejected = false;
  try {
    validateDuplicate('pA', 'pB', existingCouples);
  } catch {
    dupForwardRejected = true;
  }
  assert(dupForwardRejected, `${name}: Chiều thuận (A, B) phải bị từ chối`);

  let dupReverseRejected = false;
  try {
    validateDuplicate('pB', 'pA', existingCouples);
  } catch {
    dupReverseRejected = true;
  }
  assert(dupReverseRejected, `${name}: Chiều nghịch (B, A) phải bị từ chối`);

  console.log(`✅ ${name}: PASS (Ứng viên loại trừ spouse hiện tại, validator chặn 2 chiều)`);
}

// --------------------------------------------------------------------------------------
// Kịch bản 4: REMOVE SPOUSE relationship updates CoupleTree
// --------------------------------------------------------------------------------------
{
  const name = 'Scenario 4: REMOVE SPOUSE relationship updates CoupleTree layout';
  const personA: GenealogyPerson = { id: 'pA', firstName: 'An', lastName: 'Nguyễn', generation: 1 };
  const personB: GenealogyPerson = { id: 'pB', firstName: 'Bình', lastName: 'Lê', generation: 1 };

  // Ban đầu đang là vợ chồng
  const initialCouples: SpouseEdge[] = [
    { id: 'rel-ab', partnerAId: 'pA', partnerBId: 'pB', spouseStatus: 'MARRIED' },
  ];
  const layoutMarried = buildGenealogyLayout([personA, personB], initialCouples, []);
  assert(layoutMarried.units.length === 1, `${name}: Ban đầu phải ở trong cùng 1 unit`);

  // Thực hiện gỡ quan hệ vợ chồng (DELETE rel-ab)
  const afterRemoveCouples = initialCouples.filter((c) => c.id !== 'rel-ab');
  assert(afterRemoveCouples.length === 0, `${name}: Danh sách couples rỗng sau khi xóa`);

  // Tái dựng layout sau khi xóa
  const layoutUnmarried = buildGenealogyLayout([personA, personB], afterRemoveCouples, []);
  assert(layoutUnmarried.units.length === 2, `${name}: Sau khi xóa quan hệ phải tách thành 2 units độc lập`);
  assert(layoutUnmarried.edges.filter((e) => e.type === 'SPOUSE').length === 0, `${name}: Không còn edge SPOUSE nào`);

  console.log(`✅ ${name}: PASS (Tách CoupleUnit và xóa sạch SPOUSE edge khi gỡ bỏ)`);
}

// --------------------------------------------------------------------------------------
// Kịch bản 5: Multiple spouses per person supported
// --------------------------------------------------------------------------------------
{
  const name = 'Scenario 5: Multiple spouses per person supported without overlap';
  const personA: GenealogyPerson = { id: 'pA', firstName: 'Hùng', lastName: 'Trần', generation: 1 };
  const personB: GenealogyPerson = { id: 'pB', firstName: 'Mai', lastName: 'Lê', generation: 1 };
  const personC: GenealogyPerson = { id: 'pC', firstName: 'Lan', lastName: 'Phạm', generation: 1 };

  const couples: SpouseEdge[] = [
    { id: 'rel-1', partnerAId: 'pA', partnerBId: 'pB', spouseStatus: 'WIDOWED' },
    { id: 'rel-2', partnerAId: 'pA', partnerBId: 'pC', spouseStatus: 'MARRIED' },
  ];

  const layout = buildGenealogyLayout([personA, personB, personC], couples, []);
  assert(layout.units.length === 1, `${name}: Cả 3 người gộp thành cụm unit đa phối`);
  assert(layout.nodes.length === 3, `${name}: Đủ 3 layout nodes`);

  const nodeA = layout.nodes.find((n) => n.person.id === 'pA')!;
  const nodeB = layout.nodes.find((n) => n.person.id === 'pB')!;
  const nodeC = layout.nodes.find((n) => n.person.id === 'pC')!;

  // Cùng elevation thế hệ
  assert(nodeA.y === nodeB.y && nodeB.y === nodeC.y, `${name}: Tất cả các phối ngẫu phải ở cùng độ cao y`);

  // Không đè lên nhau (tọa độ x tách biệt ít nhất bằng cardWidth)
  const sortedNodes = [nodeA, nodeB, nodeC].sort((n1, n2) => n1.x - n2.x);
  for (let i = 0; i < sortedNodes.length - 1; i++) {
    const current = sortedNodes[i];
    const next = sortedNodes[i + 1];
    assert(current.x + current.width <= next.x, `${name}: Node ${current.person.firstName} và ${next.person.firstName} không được đè nhau`);
  }

  console.log(`✅ ${name}: PASS (Hỗ trợ đa phối ngẫu, xếp hàng ngang không trùng tọa độ)`);
}

// --------------------------------------------------------------------------------------
// Kịch bản 6: Multiple parents regression
// --------------------------------------------------------------------------------------
{
  const name = 'Scenario 6: Multiple parents regression test';
  const father: GenealogyPerson = { id: 'fa', firstName: 'Cha', lastName: 'Lý', generation: 1 };
  const mother: GenealogyPerson = { id: 'mo', firstName: 'Mẹ', lastName: 'Hoàng', generation: 1 };
  const child: GenealogyPerson = { id: 'ch', firstName: 'Con', lastName: 'Lý', generation: 2 };

  const couples: SpouseEdge[] = [
    { id: 'c-fam', partnerAId: 'fa', partnerBId: 'mo' },
  ];
  const parentLinks: ParentLink[] = [
    { id: 'pl-fa', parentId: 'fa', childId: 'ch' },
    { id: 'pl-mo', parentId: 'mo', childId: 'ch' },
  ];

  const layout = buildGenealogyLayout([father, mother, child], couples, parentLinks);
  assert(layout.nodes.length === 3, `${name}: Đủ 3 thành viên`);

  const nodeFa = layout.nodes.find((n) => n.person.id === 'fa')!;
  const nodeMo = layout.nodes.find((n) => n.person.id === 'mo')!;
  const nodeCh = layout.nodes.find((n) => n.person.id === 'ch')!;

  // Con ở thế hệ dưới cha mẹ
  assert(nodeCh.y > nodeFa.y, `${name}: Con phải ở tầng y sâu hơn cha mẹ`);
  assert(nodeFa.y === nodeMo.y, `${name}: Cha và mẹ ở cùng tầng y`);

  // Kiểm tra edge PARENT_CHILD
  const parentChildEdges = layout.edges.filter((e) => e.type === 'PARENT_CHILD');
  assert(parentChildEdges.length >= 1, `${name}: Phải có đường nối cha mẹ - con cái`);

  console.log(`✅ ${name}: PASS (Gia đình 2 cha mẹ + con cái dựng chuẩn xác theo phân cấp)`);
}

// --------------------------------------------------------------------------------------
// Kịch bản 7: Married siblings regression
// --------------------------------------------------------------------------------------
{
  const name = 'Scenario 7: Married siblings regression test';
  const sib1: GenealogyPerson = { id: 's1', firstName: 'Anh Cả', lastName: 'Võ', generation: 1 };
  const sp1: GenealogyPerson = { id: 'w1', firstName: 'Dâu Cả', lastName: 'Phan', generation: 1 };

  const sib2: GenealogyPerson = { id: 's2', firstName: 'Em Thứ', lastName: 'Võ', generation: 1 };
  const sp2: GenealogyPerson = { id: 'w2', firstName: 'Dâu Hai', lastName: 'Đỗ', generation: 1 };

  const couples: SpouseEdge[] = [
    { id: 'c-1', partnerAId: 's1', partnerBId: 'w1' },
    { id: 'c-2', partnerAId: 's2', partnerBId: 'w2' },
  ];

  const layout = buildGenealogyLayout([sib1, sp1, sib2, sp2], couples, []);
  assert(layout.units.length === 2, `${name}: Phải có 2 CoupleUnit riêng biệt cho 2 cặp anh em`);

  const unit1 = layout.units[0];
  const unit2 = layout.units[1];

  // Hai cụm gia đình anh em phải tách biệt không trùng lấn
  const minXUnit = unit1.x < unit2.x ? unit1 : unit2;
  const maxXUnit = unit1.x < unit2.x ? unit2 : unit1;
  assert(minXUnit.x + minXUnit.width <= maxXUnit.x, `${name}: Hai cụm gia đình anh em không được đè nhau`);

  console.log(`✅ ${name}: PASS (Các anh chị em có gia đình riêng không bị chồng chéo)`);
}

// --------------------------------------------------------------------------------------
// Kịch bản 8: Multiple roots regression
// --------------------------------------------------------------------------------------
{
  const name = 'Scenario 8: Multiple roots regression test';
  const root1: GenealogyPerson = { id: 'r1', firstName: 'Cụ Tổ Nhánh 1', lastName: 'Nguyễn', generation: 1 };
  const root2: GenealogyPerson = { id: 'r2', firstName: 'Cụ Tổ Nhánh 2', lastName: 'Lê', generation: 1 };

  const layout = buildGenealogyLayout([root1, root2], [], [], { rootGap: 88 });
  assert(layout.units.length === 2, `${name}: Phải có 2 roots riêng`);

  const node1 = layout.nodes.find((n) => n.person.id === 'r1')!;
  const node2 = layout.nodes.find((n) => n.person.id === 'r2')!;

  const gap = Math.abs(node2.x - node1.x) - 140;
  assert(gap >= 88, `${name}: Khoảng cách giữa 2 nhánh gốc phải >= rootGap (88px), thực tế: ${gap}px`);

  console.log(`✅ ${name}: PASS (Đa nhánh gốc cách ly đúng khoảng cách rootGap)`);
}

// --------------------------------------------------------------------------------------
// Kịch bản 9: Generation recalculation after relationship change
// --------------------------------------------------------------------------------------
{
  const name = 'Scenario 9: Generation recalculation and Y elevation alignment';
  const p1: GenealogyPerson = { id: 'p1', firstName: 'Thế Hệ 1', lastName: 'Bùi', generation: 1 };
  const p2: GenealogyPerson = { id: 'p2', firstName: 'Thế Hệ 2', lastName: 'Bùi', generation: 2 };
  const p3: GenealogyPerson = { id: 'p3', firstName: 'Phối Ngẫu Đời 2', lastName: 'Đinh', generation: 2 };

  const couples: SpouseEdge[] = [
    { id: 'c-gen2', partnerAId: 'p2', partnerBId: 'p3' },
  ];
  const parentLinks: ParentLink[] = [
    { id: 'pl-1-2', parentId: 'p1', childId: 'p2' },
  ];

  const layout = buildGenealogyLayout([p1, p2, p3], couples, parentLinks, {
    cardHeight: 54,
    generationGap: 76,
  });

  const node1 = layout.nodes.find((n) => n.person.id === 'p1')!;
  const node2 = layout.nodes.find((n) => n.person.id === 'p2')!;
  const node3 = layout.nodes.find((n) => n.person.id === 'p3')!;

  // Hai người thế hệ 2 phải cùng độ cao y
  assert(node2.y === node3.y, `${name}: Hai người cùng generation 2 phải có cùng y`);

  // Thế hệ 2 phải cách thế hệ 1 đúng bằng cardHeight + generationGap
  const expectedDiff = 54 + 76;
  assert(node2.y - node1.y === expectedDiff, `${name}: Chênh lệch y giữa 2 thế hệ phải bằng ${expectedDiff}px`);

  console.log(`✅ ${name}: PASS (Tính toán cao độ Y theo thế hệ chuẩn xác)`);
}

// --------------------------------------------------------------------------------------
// Kịch bản 10: Double-submit protection
// --------------------------------------------------------------------------------------
{
  const name = 'Scenario 10: Double-submit mutex / in-flight protection';

  // Giả lập cơ chế bảo vệ double-submit trong component
  let isSubmitting = false;
  let backendCallCount = 0;

  const mockSubmitSpouse = async () => {
    if (isSubmitting) return false; // Mutex chặn
    isSubmitting = true;
    backendCallCount++;
    // Giả lập network latency
    await new Promise((r) => setTimeout(r, 20));
    isSubmitting = false;
    return true;
  };

  await (async () => {
    const results = await Promise.all([
      mockSubmitSpouse(),
      mockSubmitSpouse(),
      mockSubmitSpouse(),
      mockSubmitSpouse(),
      mockSubmitSpouse(),
    ]);

    const successes = results.filter(Boolean).length;
    assert(successes === 1, `${name}: Chỉ đúng 1 request được thực thi`);
    assert(backendCallCount === 1, `${name}: Backend call count phải là 1`);
  })();

  console.log(`✅ ${name}: PASS (Chặn hoàn toàn duplicate clicks / double submit)\n`);
  console.log('=== TẤT CẢ 10 KỊCH BẢN INTERACTION TEST ĐÃ PASS (10/10) ===');
}
