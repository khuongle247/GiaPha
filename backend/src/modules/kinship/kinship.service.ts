import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RelationshipPathFinder } from './graph/relationship-path-finder';
import { KinshipRuleEngine } from './rules/kinship-rule.engine';
import { KinshipResult } from './types/kinship.types';

@Injectable()
export class KinshipService {
  constructor(
    private prisma: PrismaService,
    private pathFinder: RelationshipPathFinder,
    private ruleEngine: KinshipRuleEngine,
  ) {}

  /**
   * Tính toán quan hệ xưng hô (Kinship) thuần domain:
   * resolve(familyTreeId, viewerPersonId, targetPersonId)
   * - Phụ thuộc người xem (Viewer-dependent)
   * - Phân lập gia tộc (Tenant isolation)
   * - Chống chu trình và N+1 query
   * - Trả về structured result
   */
  async resolve(
    ftId: string,
    viewerPersonId: string,
    targetPersonId: string,
    publicRead = false,
  ): Promise<KinshipResult> {
    // 1. Kiểm tra Tenant Isolation cho cả Viewer và Target
    const [viewerInDb, targetInDb] = await Promise.all([
      this.prisma.person.findFirst({
        where: { id: viewerPersonId, familyTreeId: ftId },
        select: { id: true, familyTreeId: true },
      }),
      this.prisma.person.findFirst({
        where: { id: targetPersonId, familyTreeId: ftId },
        select: { id: true, familyTreeId: true },
      }),
    ]);

    if (!viewerInDb) {
      throw new NotFoundException('Không tìm thấy nhân vật người xem trong gia phả này');
    }
    if (!targetInDb) {
      throw new NotFoundException('Không tìm thấy nhân vật đối tượng trong gia phả này');
    }

    if (viewerInDb.familyTreeId !== targetInDb.familyTreeId || viewerInDb.familyTreeId !== ftId) {
      throw new BadRequestException('Hai nhân vật không thuộc cùng một gia phả');
    }

    // 2. Tải toàn bộ đồ thị cây một lần duy nhất vào bộ nhớ (0 N+1 query)
    const graph = await this.pathFinder.loadGraph(ftId);

    const viewer = graph.getPerson(viewerPersonId);
    const target = graph.getPerson(targetPersonId);

    if (!viewer || !target) {
      throw new NotFoundException('Không tìm thấy nhân vật trong đồ thị phả hệ');
    }

    // 3. Tìm đường dẫn ngắn nhất có bảo vệ chu trình (MAX_DEPTH = 6)
    const shortestPaths = graph.findShortestPaths(viewerPersonId, targetPersonId, 6);

    // 4. Định danh quan hệ qua Kinship Rule Engine
    const result = this.ruleEngine.resolve({
      graph,
      viewer,
      target,
      shortestPaths,
    });

    // 5. Bảo vệ thông tin người sống nếu ở chế độ xem công khai (publicRead)
    if (publicRead) {
      const sanitizedPath = result.path.map((step) => {
        const p = graph.getPerson(step.personId);
        if (p && !p.deathDate) {
          return {
            ...step,
            name: `${p.lastName || ''} ${p.firstName}`.trim(),
          };
        }
        return step;
      });
      return {
        ...result,
        path: sanitizedPath,
      };
    }

    return result;
  }
}
