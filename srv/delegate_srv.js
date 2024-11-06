const cds = require('@sap/cds');
const moment = require('moment');

const updateDelegateRuleDetailsConst = async (req) => {
    console.log('SRV - updateDelegateRuleDetailsConst - Request Object - ', req.data);
    
    // ------ PREPARE WRITE TO DB ------ 
    await cds.connect.to("delegateService");
    const { delegateDetailsDB } = cds.entities('delegate.db'); 
    console.log('SRV - updateDelegateRuleDetailsConst - Initialized');
    
    let sDelegateIsEnabled = null;
    if( req.data.delegateType === 'TAKE_OVER') { 
        sDelegateIsEnabled = true;
    } else if( req.data.delegateType === 'RECEIVE_TASKS') {
        sDelegateIsEnabled = false;
    }

    // ------ CONSTRUCT JSON ------ 
    let wrappedJson = {
        id: cds.utils.uuid(),
        userId: req.user.id,
        delegateUserId: req.data.delegateUserId,
        delegateEmail: req.data.delegateUserId + "@novonordisk.com",
        createdAt: moment().toISOString(),
        mode: req.data.delegateType,
        isEnabled: sDelegateIsEnabled,
        dateFrom: req.data.delegateDateFrom,
        dateTo: req.data.delegateDateTo
    }

    console.log('SRV - updateDelegateRuleDetailsConst - Active - ', wrappedJson);
    
    // ------ WRITE TO DB ------ 
    let result = null
    await cds.tx (async ()=>{       // THIS SOLVED THE "Transaction is already closed" problem
        result = await UPSERT.into (delegateDetailsDB, [wrappedJson])   
    });
    
    console.log("     UPSERT delegateDetailsDB " + wrappedJson + ") to Raw DB: ", result);
 
    if(result == 1) {
        console.log('SRV - updateDelegateRuleDetailsConst - Successful');
    } else {
        console.log('SRV - updateDelegateRuleDetailsConst - Error occured');  
        throw new Error('Error when updating delegates on user.') 
    }
}

module.exports = cds.service.impl(async function() {
    console.log('SRV - Connecting');
    const bpa_api_ua = await cds.connect.to("BPA_API_Services_UserAccess");
    const bpa_api = await cds.connect.to("BPA_API_Services");
    const cpi_api = await cds.connect.to("CPI_API_Services");
    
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
            console.error(sErrorMessage);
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
            updateDelegateRuleDetailsConst(req, bpa_api);
            console.log('SRV - updateDelegateRuleDetailsConst - Successful');
            console.log('SRV - updateDelegateRuleDetails - Finalized');
            return true;
        } catch (oError) {
            console.log('SRV - updateDelegateRuleDetailsConst - Error occured when updating delegate details.');
            return false;
        }

    });

});