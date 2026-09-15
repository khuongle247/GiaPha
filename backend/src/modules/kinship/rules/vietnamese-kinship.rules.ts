import {
  KinshipResult,
  KinshipPathStep,
  PersonNode,
} from '../types/kinship.types';
import { IKinshipRuleSet, KinshipContext } from './kinship-rules.interface';

export class VietnameseKinshipRuleSet implements IKinshipRuleSet {
  public readonly name = 'VietnameseKinshipRules';

  evaluate(context: KinshipContext): KinshipResult | null {
    const { graph, viewer, target, shortestPaths } = context;

    // 1. SELF (Bản thân)
    if (viewer.id === target.id) {
      return {
        code: 'SELF',
        label: 'tôi',
        confidence: 'EXACT',
        path: [this.toStep(viewer, 'VIEWER')],
        reason: 'Người xem và người được xem là cùng một người',
      };
    }

    // 2. DIRECT PARENT (Cha / Mẹ)
    const parentsOfViewer = graph.getParents(viewer.id);
    const directParent = parentsOfViewer.find((p) => p.id === target.id);
    if (directParent) {
      if (directParent.gender === 'MALE') {
        return {
          code: 'FATHER',
          label: 'cha',
          confidence: 'EXACT',
          path: [this.toStep(viewer, 'VIEWER'), this.toStep(directParent, 'PARENT', 'Cha sinh thành')],
          reason: 'Cha sinh thành của người xem',
        };
      }
      if (directParent.gender === 'FEMALE') {
        return {
          code: 'MOTHER',
          label: 'mẹ',
          confidence: 'EXACT',
          path: [this.toStep(viewer, 'VIEWER'), this.toStep(directParent, 'PARENT', 'Mẹ sinh thành')],
          reason: 'Mẹ sinh thành của người xem',
        };
      }
      return {
        code: 'PARENT',
        label: 'cha/mẹ',
        confidence: 'PARTIAL',
        path: [this.toStep(viewer, 'VIEWER'), this.toStep(directParent, 'PARENT', 'Cha hoặc mẹ')],
        reason: 'Cha hoặc mẹ của người xem (chưa rõ giới tính)',
      };
    }

    // 3. DIRECT CHILD (Con)
    const childrenOfViewer = graph.getChildren(viewer.id);
    const directChild = childrenOfViewer.find((c) => c.id === target.id);
    if (directChild) {
      const code =
        directChild.gender === 'MALE'
          ? 'SON'
          : directChild.gender === 'FEMALE'
            ? 'DAUGHTER'
            : 'CHILD';
      return {
        code,
        label: 'con',
        confidence: 'EXACT',
        path: [this.toStep(viewer, 'VIEWER'), this.toStep(directChild, 'CHILD', 'Con ruột')],
        reason: directChild.gender === 'MALE' ? 'Con trai của người xem' : directChild.gender === 'FEMALE' ? 'Con gái của người xem' : 'Con của người xem',
      };
    }

    // 4. SPOUSE (Vợ / Chồng)
    const spousesOfViewer = graph.getSpouses(viewer.id);
    const directSpouse = spousesOfViewer.find((s) => s.id === target.id);
    if (directSpouse) {
      const code =
        directSpouse.gender === 'MALE'
          ? 'HUSBAND'
          : directSpouse.gender === 'FEMALE'
            ? 'WIFE'
            : 'SPOUSE';
      const label =
        directSpouse.gender === 'MALE'
          ? 'chồng'
          : directSpouse.gender === 'FEMALE'
            ? 'vợ'
            : 'vợ/chồng';
      return {
        code,
        label,
        confidence: 'EXACT',
        path: [this.toStep(viewer, 'VIEWER'), this.toStep(directSpouse, 'SPOUSE', 'Hôn phối')],
        reason: directSpouse.gender === 'MALE' ? 'Chồng của người xem' : directSpouse.gender === 'FEMALE' ? 'Vợ của người xem' : 'Người phối ngẫu của người xem',
      };
    }

    // 5. SIBLINGS (Anh / Chị / Em)
    const viewerSiblings = graph.getSiblings(viewer.id);
    const isSibling = viewerSiblings.allSiblings.some((s) => s.id === target.id);
    if (isSibling) {
      const vOrder = viewer.birthOrder;
      const tOrder = target.birthOrder;

      // Bước path qua cha/mẹ chung
      const commonParents = viewerSiblings.commonParentMap.get(target.id) || [];
      const parentNode = commonParents.length > 0 ? graph.getPerson(commonParents[0]) : undefined;
      const pathSteps = [
        this.toStep(viewer, 'VIEWER'),
        ...(parentNode ? [this.toStep(parentNode, 'PARENT', 'Cha/mẹ chung')] : []),
        this.toStep(target, 'SIBLING', 'Anh chị em'),
      ];

      // Nếu cả hai đều có birthOrder xác định
      if (vOrder != null && tOrder != null) {
        if (tOrder === vOrder) {
          return {
            code: 'SIBLING_AMBIGUOUS',
            label: 'anh/chị/em',
            confidence: 'AMBIGUOUS',
            path: pathSteps,
            reason: 'Trùng thứ tự sinh giữa người xem và đối tượng',
          };
        }

        if (tOrder < vOrder) {
          // Target sinh trước -> Anh hoặc Chị
          if (target.gender === 'MALE') {
            return {
              code: 'OLDER_BROTHER',
              label: 'anh',
              confidence: 'EXACT',
              path: pathSteps,
              reason: 'Anh ruột lớn hơn theo thứ tự sinh',
            };
          }
          if (target.gender === 'FEMALE') {
            return {
              code: 'OLDER_SISTER',
              label: 'chị',
              confidence: 'EXACT',
              path: pathSteps,
              reason: 'Chị ruột lớn hơn theo thứ tự sinh',
            };
          }
          return {
            code: 'OLDER_SIBLING',
            label: 'anh/chị',
            confidence: 'PARTIAL',
            path: pathSteps,
            reason: 'Anh hoặc chị lớn hơn theo thứ tự sinh (chưa rõ giới tính)',
          };
        }

        // tOrder > vOrder -> Em
        return {
          code: 'YOUNGER_SIBLING',
          label: 'em',
          confidence: 'EXACT',
          path: pathSteps,
          reason: 'Em ruột nhỏ hơn theo thứ tự sinh',
        };
      }

      // Thiếu thứ tự sinh
      return {
        code: 'SIBLING_UNKNOWN_ORDER',
        label: 'anh/chị/em',
        confidence: 'AMBIGUOUS',
        path: pathSteps,
        reason: 'Chưa có thông tin thứ tự sinh để phân định anh, chị hay em',
      };
    }

    // 6. GRANDPARENTS (Ông nội, Bà nội, Ông ngoại, Bà ngoại)
    const grandparentMatches: { parent: PersonNode; grandparent: PersonNode }[] = [];
    for (const p of parentsOfViewer) {
      for (const gp of graph.getParents(p.id)) {
        if (gp.id === target.id) {
          grandparentMatches.push({ parent: p, grandparent: gp });
        }
      }
    }

    if (grandparentMatches.length > 0) {
      // Nếu cùng 1 target có thể đến từ cả nhánh Cha và nhánh Mẹ (ambiguous path)
      const hasFatherBranch = grandparentMatches.some((m) => m.parent.gender === 'MALE');
      const hasMotherBranch = grandparentMatches.some((m) => m.parent.gender === 'FEMALE');

      if (hasFatherBranch && hasMotherBranch) {
        return {
          code: 'GRANDPARENT_AMBIGUOUS',
          label: 'ông/bà',
          confidence: 'AMBIGUOUS',
          path: [
            this.toStep(viewer, 'VIEWER'),
            this.toStep(grandparentMatches[0].parent, 'PARENT'),
            this.toStep(target, 'TARGET'),
          ],
          reason: 'Đối tượng có thể vừa thuộc nhánh nội vừa thuộc nhánh ngoại',
        };
      }

      const match = grandparentMatches[0];
      const pathSteps = [
        this.toStep(viewer, 'VIEWER'),
        this.toStep(match.parent, 'PARENT', match.parent.gender === 'MALE' ? 'Cha' : 'Mẹ'),
        this.toStep(match.grandparent, 'TARGET', 'Ông/bà'),
      ];

      if (match.parent.gender === 'MALE') {
        // Nhánh nội
        if (match.grandparent.gender === 'MALE') {
          return {
            code: 'PATERNAL_GRANDFATHER',
            label: 'ông nội',
            confidence: 'EXACT',
            path: pathSteps,
            reason: 'Cha của cha người xem',
          };
        }
        if (match.grandparent.gender === 'FEMALE') {
          return {
            code: 'PATERNAL_GRANDMOTHER',
            label: 'bà nội',
            confidence: 'EXACT',
            path: pathSteps,
            reason: 'Mẹ của cha người xem',
          };
        }
        return {
          code: 'PATERNAL_GRANDPARENT',
          label: 'ông/bà nội',
          confidence: 'PARTIAL',
          path: pathSteps,
          reason: 'Ông hoặc bà nội (chưa rõ giới tính)',
        };
      }

      if (match.parent.gender === 'FEMALE') {
        // Nhánh ngoại
        if (match.grandparent.gender === 'MALE') {
          return {
            code: 'MATERNAL_GRANDFATHER',
            label: 'ông ngoại',
            confidence: 'EXACT',
            path: pathSteps,
            reason: 'Cha của mẹ người xem',
          };
        }
        if (match.grandparent.gender === 'FEMALE') {
          return {
            code: 'MATERNAL_GRANDMOTHER',
            label: 'bà ngoại',
            confidence: 'EXACT',
            path: pathSteps,
            reason: 'Mẹ của mẹ người xem',
          };
        }
        return {
          code: 'MATERNAL_GRANDPARENT',
          label: 'ông/bà ngoại',
          confidence: 'PARTIAL',
          path: pathSteps,
          reason: 'Ông hoặc bà ngoại (chưa rõ giới tính)',
        };
      }

      return {
        code: 'GRANDPARENT',
        label: 'ông/bà',
        confidence: 'PARTIAL',
        path: pathSteps,
        reason: 'Thiếu thông tin giới tính của cha mẹ để xác định nội hay ngoại',
      };
    }

    // 7. GRANDCHILDREN (Cháu nội / ngoại / nói chung)
    for (const child of childrenOfViewer) {
      for (const grandChild of graph.getChildren(child.id)) {
        if (grandChild.id === target.id) {
          return {
            code: 'GRANDCHILD',
            label: 'cháu',
            confidence: 'EXACT',
            path: [
              this.toStep(viewer, 'VIEWER'),
              this.toStep(child, 'CHILD', 'Con'),
              this.toStep(grandChild, 'TARGET', 'Cháu'),
            ],
            reason: 'Con của con người xem',
          };
        }
      }
    }

    // 8. UNCLES & AUNTS (Bác, Chú, Cô, Cậu, Dì)
    // Target là anh chị em của một trong các cha/mẹ của Viewer
    const parentSiblingMatches: { parent: PersonNode; targetSibling: PersonNode }[] = [];
    for (const parent of parentsOfViewer) {
      const pSiblings = graph.getSiblings(parent.id);
      if (pSiblings.allSiblings.some((s) => s.id === target.id)) {
        parentSiblingMatches.push({ parent, targetSibling: target });
      }
    }

    if (parentSiblingMatches.length > 0) {
      const results = parentSiblingMatches.map((match) => {
        const parent = match.parent;
        const pathSteps = [
          this.toStep(viewer, 'VIEWER'),
          this.toStep(parent, 'PARENT', parent.gender === 'MALE' ? 'Cha' : 'Mẹ'),
          this.toStep(target, 'TARGET', 'Anh/chị/em của cha mẹ'),
        ];
        return this.resolveParentSiblingKinship(viewer, parent, target, pathSteps);
      });

      // Nếu có nhiều nhánh cha mẹ dẫn tới Target và tạo ra danh xưng khác nhau
      if (results.length > 1) {
        const uniqueCodes = new Set(results.map((r) => r.code));
        if (uniqueCodes.size > 1) {
          return {
            code: 'UNCLE_AUNT_AMBIGUOUS',
            label: 'bác/chú/cô/cậu/dì',
            confidence: 'AMBIGUOUS',
            path: [
              this.toStep(viewer, 'VIEWER'),
              this.toStep(parentSiblingMatches[0].parent, 'PARENT'),
              this.toStep(target, 'TARGET'),
            ],
            reason: 'Đối tượng thuộc nhiều nhánh cha mẹ với cách gọi quan hệ khác nhau',
          };
        }
      }

      return results[0];
    }

    // 9. NẾU KHÔNG THUỘC CÁC MỐI QUAN HỆ TRỰC TIẾP TRÊN
    // Kiểm tra xem có đường dẫn ngắn nhất nào được BFS tìm ra không
    if (shortestPaths.length > 0) {
      const primaryPath = shortestPaths[0];
      const formattedSteps: KinshipPathStep[] = primaryPath.pathPersons.map((p, idx) => ({
        personId: p.id,
        name: `${p.lastName || ''} ${p.firstName}`.trim(),
        gender: p.gender,
        stepType: idx === 0 ? 'VIEWER' : idx === primaryPath.pathPersons.length - 1 ? 'TARGET' : 'PARENT',
        relationToNext: primaryPath.pathEdges[idx] || undefined,
      }));

      // Nếu có nhiều đường dẫn không tương đương dẫn tới quan hệ mâu thuẫn
      if (shortestPaths.length > 1) {
        const edgeSignatures = new Set(shortestPaths.map((p) => p.description));
        if (edgeSignatures.size > 1) {
          return {
            code: 'AMBIGUOUS_MULTI_PATH',
            label: 'Chưa xác định rõ',
            confidence: 'AMBIGUOUS',
            path: formattedSteps,
            reason: 'Có nhiều đường dẫn quan hệ khác nhau giữa hai người',
          };
        }
      }

      return {
        code: 'EXTENDED_RELATION',
        label: 'Họ hàng',
        confidence: 'PARTIAL',
        path: formattedSteps,
        reason: `Có liên kết phả hệ cách ${primaryPath.pathEdges.length} bậc`,
      };
    }

    // 10. UNKNOWN / UNRELATED
    return {
      code: 'UNKNOWN',
      label: 'Chưa xác định',
      confidence: 'UNKNOWN',
      path: [],
      reason: 'Không tìm thấy liên kết huyết thống hay hôn phối trong gia phả',
    };
  }

  private resolveParentSiblingKinship(
    viewer: PersonNode,
    parent: PersonNode,
    target: PersonNode,
    pathSteps: KinshipPathStep[],
  ): KinshipResult {
    // Nhánh NỘI: Anh/chị/em của CHA
    if (parent.gender === 'MALE') {
      if (target.gender === 'FEMALE') {
        return {
          code: 'PATERNAL_AUNT',
          label: 'cô',
          confidence: 'EXACT',
          path: pathSteps,
          reason: 'Chị hoặc em gái của cha người xem',
        };
      }

      if (target.gender === 'MALE') {
        const pOrder = parent.birthOrder;
        const tOrder = target.birthOrder;

        if (pOrder != null && tOrder != null) {
          if (tOrder === pOrder) {
            return {
              code: 'PATERNAL_UNCLE_AMBIGUOUS',
              label: 'bác/chú',
              confidence: 'AMBIGUOUS',
              path: pathSteps,
              reason: 'Trùng thứ tự sinh giữa cha và anh em trai của cha',
            };
          }

          if (tOrder < pOrder) {
            return {
              code: 'PATERNAL_OLDER_UNCLE',
              label: 'bác',
              confidence: 'EXACT',
              path: pathSteps,
              reason: 'Anh trai lớn hơn của cha người xem',
            };
          }

          return {
            code: 'PATERNAL_YOUNGER_UNCLE',
            label: 'chú',
            confidence: 'EXACT',
            path: pathSteps,
            reason: 'Em trai nhỏ hơn của cha người xem',
          };
        }

        return {
          code: 'PATERNAL_UNCLE_UNKNOWN_ORDER',
          label: 'bác/chú',
          confidence: 'AMBIGUOUS',
          path: pathSteps,
          reason: 'Thiếu thứ tự sinh giữa cha và anh em của cha để xác định bác hay chú',
        };
      }

      return {
        code: 'PATERNAL_SIBLING',
        label: 'bác/chú/cô',
        confidence: 'PARTIAL',
        path: pathSteps,
        reason: 'Anh chị em của cha (chưa rõ giới tính)',
      };
    }

    // Nhánh NGOẠI: Anh/chị/em của MẸ
    if (parent.gender === 'FEMALE') {
      if (target.gender === 'MALE') {
        return {
          code: 'MATERNAL_UNCLE',
          label: 'cậu',
          confidence: 'EXACT',
          path: pathSteps,
          reason: 'Anh hoặc em trai của mẹ người xem',
        };
      }

      if (target.gender === 'FEMALE') {
        return {
          code: 'MATERNAL_AUNT',
          label: 'dì',
          confidence: 'EXACT',
          path: pathSteps,
          reason: 'Chị hoặc em gái của mẹ người xem',
        };
      }

      return {
        code: 'MATERNAL_SIBLING',
        label: 'cậu/dì',
        confidence: 'PARTIAL',
        path: pathSteps,
        reason: 'Anh chị em của mẹ (chưa rõ giới tính)',
      };
    }

    return {
      code: 'UNCLE_AUNT_UNKNOWN_PARENT_GENDER',
      label: 'bác/chú/cô/cậu/dì',
      confidence: 'PARTIAL',
      path: pathSteps,
      reason: 'Thiếu thông tin giới tính của cha/mẹ',
    };
  }

  private toStep(person: PersonNode, stepType: KinshipPathStep['stepType'], relationToNext?: string): KinshipPathStep {
    return {
      personId: person.id,
      name: `${person.lastName || ''} ${person.firstName}`.trim(),
      gender: person.gender,
      stepType,
      relationToNext,
    };
  }
}
