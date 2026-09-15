import {
  Controller,
  Get,
  Param,
  Request,
  UseGuards,
} from '@nestjs/common';
import { KinshipService } from './kinship.service';
import {
  FtMembershipGuard,
  OptionalJwtAuthGuard,
} from '../../common/guards/ft-membership.guard';

@Controller('family-trees/:ftId/persons/:pid/kinship')
@UseGuards(OptionalJwtAuthGuard, FtMembershipGuard)
export class KinshipController {
  constructor(private kinshipService: KinshipService) {}

  @Get(':targetId')
  async resolve(
    @Param('ftId') ftId: string,
    @Param('pid') pid: string,
    @Param('targetId') targetId: string,
    @Request() req: any,
  ) {
    const publicRead = req.ftContext?.role === 'PUBLIC_READ';
    return this.kinshipService.resolve(ftId, pid, targetId, publicRead);
  }
}
