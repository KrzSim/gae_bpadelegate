const cds = require('@sap/cds');
const moment = require('moment');

// Function to convert date string to SAP OData date format
function convertToODataDate(dateString) {
    // Parse the date string into a Date object
    var date = new Date(dateString);

    // Get the time in milliseconds since the Unix epoch
    var milliseconds = date.getTime();

    // Format it as the required OData date string
    var oDataDateString = "/Date(" + milliseconds + ")/";

    return oDataDateString;
}


// Const function to update the BPA substitution rule details 
//  - BPA substitution rules are equivalent to the Novo Nordisk Delegate 
const updateDelegateRuleDetailsConst = async (req, bpa_api_ua) => {
    console.log('SRV - updateDelegateRuleDetailsConst - Initialized');
    
    let sDelegateIsEnabled = null;
    if( req.data.delegateType === 'TAKE_OVER') { 
        sDelegateIsEnabled = false;
    } else if( req.data.delegateType === 'RECEIVE_TASKS') {
        sDelegateIsEnabled = true;
    }

    //Prepare updating the standard substitution solution on the BTP inbox
    let sPath = "/public/workflow/odata/v1/tcm/SubstitutionRuleCollection";

    let wrappedJsonBpaApi = {
        User: req.data.delegateUserId,
        BeginDate: convertToODataDate(req.data.delegateDateFrom),
        EndDate: convertToODataDate(req.data.delegateDateTo),
        Mode: req.data.delegateType,
        IsEnabled: sDelegateIsEnabled
    }

    let sBody = JSON.stringify(wrappedJsonBpaApi, null, 2)
    let oDetailsResponseCreate = null; 

    try {
        oDetailsResponseCreate = await bpa_api_ua.send({
            method: "POST",
            path: sPath,
            headers: {
                "DataServiceVersion": "2.0",
                "Accept": "application/json",
                "Content-Type": "application/json"
            },
            data: sBody
        });

        let oDetailsResponseCreateData = await oDetailsResponseCreate;
        let sSubstitutionRuleID = oDetailsResponseCreateData.SubstitutionRuleID;
        console.log('SRV - updateDelegateRuleDetailsConst - Successful');

        if(sSubstitutionRuleID) {
            try {
                updateDelegateRuleDetailsHDBConst(req, sSubstitutionRuleID, sDelegateIsEnabled, bpa_api_ua)
            } catch (error) {
                var sErrorMessageUpdateHDB = 'SRV - Error - Updating HDB - ' + error.message;
                console.log(sErrorMessageUpdateHDB)
                return false;
            }
        }

    } catch (error) {
        var sErrorMessageUpdate = 'SRV - Error - Updating SAP Cloud inbox substitution via standard API - ' + error.message;
        console.log(sErrorMessageUpdate);
        return false;
    }
}

// Const function to update the delegate rule details in SAP HANA Database 
const updateDelegateRuleDetailsHDBConst = async (req, sSubstitutionRuleID, sDelegateIsEnabled, bpa_api_ua) => {
    // ------ PREPARE WRITE TO DB ------ 
    await cds.connect.to("delegateService");
    const { delegateDetailsDB } = cds.entities('delegate.db'); 

    try {
        // ------ CONSTRUCT JSON ------ 
        let wrappedJsonDB = {
            id: sSubstitutionRuleID,
            userId: req.user.id,
            delegateUserId: req.data.delegateUserId,
            delegateEmail: req.data.delegateUserId + "@novonordisk.com",
            createdAt: moment().toISOString(),
            mode: req.data.delegateType,
            isEnabled: sDelegateIsEnabled,
            dateFrom: req.data.delegateDateFrom,
            dateTo: req.data.delegateDateTo,
            deleted: false
        }

        console.log('SRV - updateDelegateRuleDetailsHDBConst - Active');
        
        // ------ WRITE TO DB ------ 
        let iResult = null
        await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
            iResult = await UPSERT.into (delegateDetailsDB, [wrappedJsonDB])   
        });
        
        console.log("     UPSERT delegateDetailsDB " + wrappedJsonDB + ") to Raw DB: ", iResult);
    
        if(iResult == 1) {
            console.log('SRV - updateDelegateRuleDetailsHDBConst - Finalized');
            return true;
        } else {
            console.log('SRV - updateDelegateRuleDetailsHDBConst - Error occured');  
            await deleteDelegateRuleDetailsConst(sSubstitutionRuleID, bpa_api_ua);
            console.log('SRV - Error - Cleaning up - Substitution rule deleted with standard API.');
            throw new Error('Error when updating delegates on HDB for user.') 
        }

    } catch (error) {
        await deleteDelegateRuleDetailsConst(sSubstitutionRuleID, bpa_api_ua);
        let sErrorMessageUpdateHDB = 'SRV - updateDelegateRuleDetailsHDBConst - Error - Updating HDB - ' + error.message;
        console.log(sErrorMessageUpdateHDB);
        return false;
    }
}

// Const function to delete/remove the BPA substitution rule details 
//  - BPA substitution rules are equivalent to the Novo Nordisk Delegate 
const deleteDelegateRuleDetailsConst = async (sSubstitutionRuleId, bpa_api_ua) => {
    try {
        console.log('SRV - deleteDelegateRuleDetailsConst - Initialized');
    
        sPath = "/public/workflow/odata/v1/tcm/DeleteSubstitutionRule?SubstitutionRuleID='" + sSubstitutionRuleId + "'";
        
        let oDetailsResponseDelete = null;
        oDetailsResponseDelete = await bpa_api_ua.send({
            method: "POST",
            path: sPath,
            headers: {
                "DataServiceVersion": "2.0",
                "Accept": "application/json",
                "Content-Type": "application/json"
            }
        });

        await deleteDelegateRuleDetailsHDBConst(sSubstitutionRuleId)

        console.log('SRV - deleteDelegateRuleDetailsConst - Removed substitution rule via standard API');
        return true;

    } catch (error) {
        var sErrorMessage = 'SRV - Error - Deleting substitution via standard API - ' + error.message;
        console.log(sErrorMessage);
        return false;
    }
}

// Const function to mark the delegate rule as deleted in SAP HANA Database 
const deleteDelegateRuleDetailsHDBConst = async (sSubstitutionRuleID) => {
    // ------ PREPARE WRITE TO DB ------ 
    await cds.connect.to("delegateService");
    const { delegateDetailsDB } = cds.entities('delegate.db'); 

    try {
        // ------ CONSTRUCT JSON ------ 
        let wrappedJsonDB = {
            id: sSubstitutionRuleID,
            deleted: true,
            deletedAt: moment().toISOString(),
        }

        console.log('SRV - deleteDelegateRuleDetailsHDBConst - Active');
        
        // ------ WRITE TO DB ------ 
        let iResult = null
        await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
            iResult = await UPSERT.into (delegateDetailsDB, [wrappedJsonDB])   
        });
        
        console.log("     UPSERT delegateDetailsDB " + wrappedJsonDB + ") to Raw DB: ", iResult);
    
        if(iResult == 1) {
            console.log('SRV - deleteDelegateRuleDetailsHDBConst - Finalized');
            return true;
        } else {
            console.log('SRV - Error - Cleaning up - Substitution rule deleted with standard API.');
            throw new Error('Error when updating delegates on HDB for user.') 
        }

    } catch (error) {
        let sErrorMessageUpdateHDB = 'SRV - deleteDelegateRuleDetailsHDBConst - Error - Updating HDB - ' + error.message;
        console.log(sErrorMessageUpdateHDB);
        return false;
    }
}

module.exports = cds.service.impl(async function() {
    console.log('SRV - Connecting');
    const bpa_api_ua = await cds.connect.to("BPA_API_Services_UserAccess");
    
    this.on('READ', 'delegateRuleDetailsList', async req => {
        //Service to fetch delegate list from SAP BTP inbox via the standard API

        //Set path
        let sPath = "/public/workflow/odata/v1/tcm/SubstitutionRuleCollection";
        let oResponse = null;

        console.log('SRV - delegateRuleDetailsList - Initializing');

        let aDelegates = [];

        try { 
            oResponse = await bpa_api_ua.send({
                method: "GET",
                path: sPath,
                headers: {
                    "DataServiceVersion": "2.0",
                    "Accept": "application/json",
                    "Content-Type": "application/json"
                }
            }); 

            console.log('SRV - delegateRuleDetailsList - Service executed successfully');
                    
        } catch (error) {
            var sErrorMessage = 'FAILED! - ' + error;
            console.log(sErrorMessage);
        }

        // Check if response contains data directly
        const sResponseBody = oResponse || [];
        if (!sResponseBody) {
            req.reject(500, 'Error - Failed to fetch delegates: Response is empty');
            return;
        }

        console.log('SRV - delegateRuleDetailsList - Mapped response object to response array');

        aDelegates = Array.isArray(sResponseBody) ? sResponseBody : [sResponseBody];
        if (!Array.isArray(aDelegates)) {
            req.reject(500, 'Error - Unexpected API response format');
            return;
        }

        console.log('SRV - delegateRuleDetailsList - Mapped response array to array');

        // Function to convert SAP date format to ISO 8601 with timezone offset
        const convertToISODateWithOffset = (sapDate) => {
            const timestamp = parseInt(sapDate.match(/\d+/)[0], 10);
            const date = new Date(timestamp);
            const isoDate = date.toISOString();
            const timezoneOffset = -date.getTimezoneOffset();
            const sign = timezoneOffset >= 0 ? '+' : '-';
            const pad = num => (num < 10 ? '0' : '') + num;
            const offsetHours = pad(Math.floor(Math.abs(timezoneOffset) / 60));
            const offsetMinutes = pad(Math.abs(timezoneOffset) % 60);
            return `${isoDate.split('.')[0]}${sign}${offsetHours}:${offsetMinutes}`;
        };

        // Map the API response to the delegateDetails structure
        const mappedDelegates  = sResponseBody.map(delegate => ({
            SubstitutionRuleID: delegate.SubstitutionRuleID,
            User: delegate.User,
            BeginDate: convertToISODateWithOffset(delegate.BeginDate),
            EndDate: delegate.EndDate ? convertToISODateWithOffset(delegate.EndDate) : null,
            Mode: delegate.Mode,
            Mode: delegate.Mode,
            IsEnabled: delegate.IsEnabled
        }));

        console.log('SRV - delegateRuleDetailsList - Mapped Delegates to return array');

        return mappedDelegates;
    }),

    this.on('updateDelegateRuleDetails', async (req) => {
        //Service to update delegate details on SAP BTP inbox via the standard API
        console.log('SRV - updateDelegateRuleDetails - Initialized');
        
        try {
            await updateDelegateRuleDetailsConst(req, bpa_api_ua);
            console.log('SRV - updateDelegateRuleDetailsConst - Successful');
            console.log('SRV - updateDelegateRuleDetails - Finalized');
            return true;
        } catch (oError) {
            console.log('SRV - updateDelegateRuleDetailsConst - Error occured when updating delegate details.');
            return false;
        }

    });

    this.on('deleteDelegateRuleDetails', async (req) => {
        //Service to remove delegate details on SAP BTP inbox via the standard API
        let sSubstitutionRuleID = req.data.substitutionRuleID;
        console.log('SRV - deleteDelegateRuleDetails - Initialized', sSubstitutionRuleID);
        
        try {
            await deleteDelegateRuleDetailsConst(sSubstitutionRuleID, bpa_api_ua);
            console.log('SRV - deleteDelegateRuleDetailsConst - Successful');
            console.log('SRV - deleteDelegateRuleDetails - Finalized');
            return true;
        } catch (oError) {
            console.log('SRV - deleteDelegateRuleDetails - Error occured when deleting delegate details.');
            return false;
        }

    });   
});