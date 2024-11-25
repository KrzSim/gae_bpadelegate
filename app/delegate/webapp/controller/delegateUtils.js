sap.ui.define([], function () {
    "use strict";
    return {
        formatSubstitutionMode: function (sMode) {
            switch (sMode) {
                case "RECEIVE_TASKS":
                    return "Planned";
                case "TAKE_OVER":
                    return "Unplanned";
                default:
                    return sMode;
            }
        },
            
        formatSubstitutionEndDate: function (sEndDate) {
            if (!sEndDate) {
                return "No end date";
            }

            // Check if the date is in the expected SAP OData format
            let match = sEndDate.match(/\/Date\((\d+)\)\//);
            let endDate;
            if (match && match.length >= 2) {
                let timestamp = parseInt(match[1], 10);
                if (!isNaN(timestamp)) {
                    endDate = new Date(timestamp);
                }
            } else {
                // Try to parse the date using the Date constructor for other formats
                endDate = new Date(sEndDate);
            }

            if (!endDate || isNaN(endDate.getTime())) {
                return "Invalid date format";
            }

            let today = new Date();
            let fiftyYearsFromNow = new Date(today.getFullYear() + 50, today.getMonth(), today.getDate());
            
            if (endDate >= fiftyYearsFromNow) {
                return "No end date";
            }

            // Manually construct the formatted date string: '30 Nov 2024, 23:59:59'
            let day = endDate.getDate().toString().padStart(2, '0');
            let month = endDate.toLocaleString('en-GB', { month: 'short' });
            let year = endDate.getFullYear();
            let hours = endDate.getHours().toString().padStart(2, '0');
            let minutes = endDate.getMinutes().toString().padStart(2, '0');
            let seconds = endDate.getSeconds().toString().padStart(2, '0');
            let formattedDate = `${day} ${month} ${year}, ${hours}:${minutes}:${seconds}`;

            return formattedDate;
        }
    };
});