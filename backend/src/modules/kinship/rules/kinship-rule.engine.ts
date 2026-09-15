import { Injectable } from '@nestjs/common';
import { IKinshipRuleSet, KinshipContext } from './kinship-rules.interface';
import { VietnameseKinshipRuleSet } from './vietnamese-kinship.rules';
import { KinshipResult } from '../types/kinship.types';

@Injectable()
export class KinshipRuleEngine {
  private ruleSets: IKinshipRuleSet[] = [];

  constructor() {
    // Mặc định nạp bộ quy tắc gia đình Việt Nam
    this.registerRuleSet(new VietnameseKinshipRuleSet());
  }

  registerRuleSet(ruleSet: IKinshipRuleSet) {
    this.ruleSets.unshift(ruleSet);
  }

  resolve(context: KinshipContext): KinshipResult {
    for (const ruleSet of this.ruleSets) {
      const result = ruleSet.evaluate(context);
      if (result) {
        return result;
      }
    }

    return {
      code: 'UNKNOWN',
      label: 'Chưa xác định',
      confidence: 'UNKNOWN',
      path: [],
      reason: 'Không có quy tắc nào khớp với quan hệ này',
    };
  }
}
