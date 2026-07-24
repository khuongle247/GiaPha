import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { FamilyTreeService } from './family-tree.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('family-tree')
export class FamilyTreeController {
  constructor(private familyTreeService: FamilyTreeService) {}

  @Get()
  async getFullTree() {
    return this.familyTreeService.getFullTree();
  }

  @Get(':id/ancestors')
  async getAncestors(@Param('id') id: string) {
    return this.familyTreeService.getAncestors(id);
  }

  @Get(':id/descendants')
  async getDescendants(@Param('id') id: string) {
    return this.familyTreeService.getDescendants(id);
  }
}