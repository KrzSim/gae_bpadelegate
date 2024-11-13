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
        }
    };
});