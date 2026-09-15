export type KinshipConfidence = 'EXACT' | 'PARTIAL' | 'AMBIGUOUS' | 'UNKNOWN';

export interface KinshipPathStep {
  personId: string;
  name: string;
  gender: string | null;
  stepType: 'VIEWER' | 'PARENT' | 'CHILD' | 'SPOUSE' | 'SIBLING' | 'TARGET';
  relationToNext?: string;
}

export interface KinshipResult {
  code: string;
  label: string;
  confidence: KinshipConfidence;
  path: KinshipPathStep[];
  reason?: string;
}

export interface PersonNode {
  id: string;
  firstName: string;
  lastName: string | null;
  gender: string | null;
  birthOrder: number | null;
  generation: number;
  birthDate: Date | null;
  deathDate: Date | null;
  familyTreeId: string;
}

export interface RelationshipEdge {
  id: string;
  type: string; // 'PARENT_CHILD' | 'SPOUSE'
  parentId?: string | null;
  childId?: string | null;
  partnerAId?: string | null;
  partnerBId?: string | null;
}

export interface CanonicalRelationPath {
  viewerId: string;
  targetId: string;
  pathPersons: PersonNode[];
  pathEdges: ('PARENT' | 'CHILD' | 'SPOUSE')[];
  description: string;
}
