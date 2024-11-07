namespace  delegate.db;
@OData.publish: true

//Structure of task list
@cds.persistence.skip
entity delegateRuleDetails {
    key SubstitutionRuleID : String;
    User                   : String;
    BeginDate              : DateTime;
    EndDate                : DateTime;
    Mode                   : String;
    IsEnabled              : Boolean;
}

//Database structure for delegate 
entity delegateDetailsDB {
    key id                   : String(36);
    userId                   : String(255);
    delegateUserId           : String(255);
    delegateEmail            : String(255);
    createdAt                : Timestamp;
    mode                     : String(255);
    isEnabled                : Boolean;
    dateFrom                 : DateTime;
    dateTo                   : DateTime;
    deleted                  : Boolean;
    deletedAt                : Timestamp;
}
