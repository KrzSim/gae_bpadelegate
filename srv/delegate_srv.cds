using { delegate.db as db } from '../db/schema';

service delegateService {
  entity delegateRuleDetailsList as projection on db.delegateRuleDetails;

  //@cds.odata.binding: 'delegateService'
  action updateDelegateRuleDetails (delegateUserId: String, delegateType: String, delegateDateFrom: String, delegateDateTo: String);

  //@cds.odata.binding: 'delegateService'
  action deleteDelegateRuleDetails (SubstitutionRuleID: String);
}