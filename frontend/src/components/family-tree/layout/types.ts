export interface GenealogyPerson {
  id: string;
  firstName: string;
  lastName: string | null;
  gender?: string | null;
  birthDate?: string | null;
  deathDate?: string | null;
  avatar?: string | null;
  bio?: string | null;
  generation: number;
  birthOrder?: number | null;
  accountStatus?: string | null;
  member?: any;
}

export interface SpouseEdge {
  id: string;
  partnerAId: string;
  partnerBId: string;
  spouseStatus?: string;
}

export interface ParentLink {
  id: string;
  parentId: string;
  childId: string;
  parentKind?: string | null;
}

export interface LayoutOptions {
  cardWidth?: number;
  cardHeight?: number;
  coupleGap?: number;
  siblingGap?: number;
  generationGap?: number;
  rootGap?: number;
}

export interface CoupleUnit {
  id: string;
  personIds: string[];
  generation: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutNode {
  person: GenealogyPerson;
  unitId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

export interface LayoutEdge {
  id: string;
  type: 'SPOUSE' | 'PARENT_CHILD';
  fromPersonId?: string;
  toPersonId?: string;
  parentId?: string;
  childId?: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  pathD: string;
  label?: string | null;
  parentKind?: string | null;
}

export interface LayoutBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export interface LayoutResult {
  nodes: LayoutNode[];
  units: CoupleUnit[];
  edges: LayoutEdge[];
  bounds: LayoutBounds;
  warnings: string[];
}
