import {
  KinshipResult,
  PersonNode,
  CanonicalRelationPath,
} from '../types/kinship.types';
import { FamilyTreeGraph } from '../graph/relationship-path-finder';

export interface KinshipContext {
  graph: FamilyTreeGraph;
  viewer: PersonNode;
  target: PersonNode;
  shortestPaths: CanonicalRelationPath[];
}

export interface IKinshipRuleSet {
  name: string;
  evaluate(context: KinshipContext): KinshipResult | null;
}
