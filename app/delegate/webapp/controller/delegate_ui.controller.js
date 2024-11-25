sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/library",
    "sap/m/MessageToast",
    "sap/m/Text",
    "sap/m/TextArea",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/json/JSONModel",
    "sap/m/FlexBox",
    "./delegateUtils"
],
function (Controller, Dialog, Button, mobileLibrary, MessageToast, Text, TextArea, Filter, FilterOperator, JSONModel, FlexBox, delegateUtils) {
    "use strict";

    var ButtonType = mobileLibrary.ButtonType;
    var DialogType = mobileLibrary.DialogType;

    return Controller.extend("delegate.controller.delegate_ui", {
        delegateUtils: delegateUtils,
        
        onInit: function () {
            console.log('onInit initialized');

            this.dialogStatus = false;

            var oViewModel = new JSONModel({
                isButtonDeleteEnabled: false,
                isDateRangeVisible: true
            });
            this.getView().setModel(oViewModel, "ui");

            console.log('onInit finalized');
        },

        // Function to enable "Delete delegate" button if a row is selected on the list
        onRowSelectionChange: function (oEvent) {
            var oTable = oEvent.getSource();
            var iSelectedCount = oTable.getSelectedIndices().length;
            var bEnabled = iSelectedCount > 0;
    
            // Update the view model property
            this.getView().getModel("ui").setProperty("/isButtonDeleteEnabled", bEnabled);
        },

        onSubmitDeleteDelegate: function (oEvent) {
            console.log('onSubmitDeleteDelegate initialized');
            if (!this.oConfirmDialogDelete) {
                var oController = this;
                this.oConfirmDialogDelete = new Dialog({
                    type: DialogType.Message,
                    title: "Confirm deletion",
                    contentWidth : "30%",
                    content: [
                        new Text({ text: "Please confirm deletion of selected delegate(s)." })
                    ],
                    beginButton: new Button({
                        type: ButtonType.Emphasized,
                        text: "Delete delegate",
                        press: async function (oEvent) {
                            console.log('Button press - Delete delegate - Started');

                            // Get the table and selected indices
                            let oTable = oController.byId("_IDGenTable2");
                            let aSelectedIndices = oTable.getSelectedIndices();

                            // Access the OData model
                            let oModel = oController.getView().getModel();

                            for (var i = 0; i < aSelectedIndices.length; i++) {
                                let iIndex = aSelectedIndices[i];
                                let oContext = oTable.getContextByIndex(iIndex);
                                let sSubstitutionRuleID = null;
                                sSubstitutionRuleID = oContext.getProperty("SubstitutionRuleID");

                                //-----------------------------------------------------
                                // Update Delegate tables by deletion rule - START
                                //-----------------------------------------------------
                                try {
                                    console.log("Update delegate tables by deleting rule - Initialize");

                                    //Define the service URL
                                    let sUrlDelegateDelete = oModel.sServiceUrl + "deleteDelegateRuleDetails";
                                    let oPayloadDelegateDelete = null;
                                    oPayloadDelegateDelete = {
                                        substitutionRuleID: sSubstitutionRuleID,
                                    };

                                    try {
                                        // Execute the action using fetch
                                        console.log("Update delegate tables by deleting rule - Execute action - ", oPayloadDelegateDelete);
                                        let oResponseDelegateDelete = await fetch(sUrlDelegateDelete, {
                                            method: "POST",
                                            headers: {
                                                "Content-Type": "application/json",
                                                "Accept": "application/json"
                                            },
                                            body: JSON.stringify(oPayloadDelegateDelete)
                                        });
                    
                                        console.log("Update delegate tables by deleting rule - Execute action - Success - ", oResponseDelegateDelete);
                                        console.log("Update delegate tables by deleting rule - Finalized");
                                        this.oConfirmDialogDelete.close();
                                        MessageToast.show("Delegate was successfully deleted.");
                                                        
                                    } catch (oErrorDelegateDelete) {
                                        console.error("Update Delegate tables - Error", oErrorDelegateDelete);
                                    }
                                
                                } catch (error) {
                                    console.log("Update Delegate tables - Error:", error);
                                    MessageToast.show("Failed to add delegate.");
                                }
                                //-----------------------------------------------------
                                // Update Delegate tables by deletion rule - END
                                //-----------------------------------------------------
                            }
                            
                            oTable.getBinding("rows").refresh(); 

                        }.bind(this)

                    }),

                    endButton: new Button({
                        text: "Cancel",
                        press: function () {
                            this.oConfirmDialogDelete.close();
                        }.bind(this)
                    })
                });

                // Set the model for the dialog content
                this.oConfirmDialogDelete.setModel(this.getView().getModel("ui"), "ui");
            }
        
            this.oConfirmDialogDelete.open();
            console.log('onSubmitDeleteDelegate finalized');
        },

        onSubmitAddDelegate: function (oEvent) {
            console.log('onSubmitAddDelegate initialized');
            if (!this.oConfirmDialogAdd) {
                var oController = this;
                this.oConfirmDialogAdd = new Dialog({
                    type: DialogType.Message,
                    title: "Provide initials of your delegate",
                    contentWidth : "30%",
                    content: [
                        new FlexBox({
                            direction: "Column",
                            items: [
                                new FlexBox({
                                    direction: "Row",
                                    width: "100%",
                                    items: [
                                        new FlexBox({
                                            direction: "Column",
                                            width: "100%",
                                            items: [
                                                new Text({ text: "Delegate initials:" }),
                                                new TextArea("delegateInitials", {
                                                    width: "100%",
                                                    placeholder: "Initials",
                                                    rows: 1,
                                                    maxLength: 10,
                                                    showExceededText: true,
                                                    required: true
                                                })
                                            ]
                                        })
                                    ]
                                }),
/*
//This is for a date range. To be deleted!
                                new FlexBox({
                                    direction: "Row",
                                    width: "100%",
                                    items: [
                                        new FlexBox({
                                            direction: "Column",
                                            width: "100%",
                                            items: [
                                                new Text({ text: "Delegate type:" }),
                                                new sap.m.Table("delegateType", {
                                                    mode: "SingleSelectLeft",
                                                    columns: [
                                                        new sap.m.Column() // Define a column without header
                                                    ],
                                                    items: [
                                                        new sap.m.ColumnListItem({
                                                            cells: [
                                                                new sap.m.Text({ text: "Unplanned" })
                                                            ],
                                                            customData: [
                                                                new sap.ui.core.CustomData({
                                                                    key: "value",
                                                                    value: "TAKE_OVER"
                                                                })
                                                            ],
                                                            type: "Active", // Make the entire row clickable
                                                            press: this.onRowPressDelegateType.bind(this)
                                                        }),
                                                        new sap.m.ColumnListItem({
                                                            cells: [
                                                                new sap.m.Text({ text: "Planned" })
                                                            ],
                                                            customData: [
                                                                new sap.ui.core.CustomData({
                                                                    key: "value",
                                                                    value: "RECEIVE_TASKS"
                                                                })
                                                            ],
                                                            type: "Active", // Make the entire row clickable
                                                            press: this.onRowPressDelegateType.bind(this)
                                                        })
                                                    ],
                                                    selectionChange: this.onSelectionChangeDelegateType.bind(this)
                                                })
                                            ]
                                        })
                                    ]
                                }),
*/
                                new FlexBox({
                                    direction: "Row",
                                    width: "100%",
                                    visible: "{ui>/isDateRangeVisible}",
                                    items: [
                                        new FlexBox({
                                            direction: "Column",
                                            width: "100%",
                                            items: [
                                                new Text({ text: "Provide start- and end-date of delegate rule:" }),
                                                new sap.m.DatePicker("delegateStartDate", {
                                                    displayFormat: "yyyy/MM/dd",
                                                    valueFormat: "yyyy/MM/dd",
                                                    placeholder: "Start Date"
                                                }),
                                                new sap.m.DatePicker("delegateEndDate", {
                                                    displayFormat: "yyyy/MM/dd",
                                                    valueFormat: "yyyy/MM/dd",
                                                    placeholder: "End Date (Optional)"
                                                })
                                            ]
                                        })
                                    ]
                                }).addStyleClass("marginTop")
                            ]
                        })
                    ],
                    beginButton: new Button({
                        type: ButtonType.Emphasized,
                        text: "Add new delegate",
                        press: async function (oEvent) {
                            console.log('Button press - Add new delegate - Started');

                            // Access the OData model
                            let oModel = oController.getView().getModel();
                            let oTable = oController.byId("_IDGenTable2");

                            // Fetch the values of the input controls
                            let sDelegateInitials = sap.ui.getCore().byId("delegateInitials").getValue();
                            let sDelegateType = 'RECEIVE_TASKS' //sap.ui.getCore().byId("delegateType").getSelectedItem().getCustomData()[0].getValue();
                            //let sDelegateDateRange = sap.ui.getCore().byId("delegateDateRange").getValue();

                            let sDelegateStartDate = sap.ui.getCore().byId("delegateStartDate").getValue();
                            let sDelegateEndDate = sap.ui.getCore().byId("delegateEndDate").getValue();
                            
                            let dDelegateDateFrom = null;
                            let dDelegateDateTo = null;
                            
                            function parseDate(dateString) {
                                const [year, month, day] = dateString.split('/').map(Number);
                                return new Date(year, month - 1, day);
                            }
                            
                            var dDateToday = new Date();
                            dDateToday.setHours(0, 0, 0, 0);

                            if(sDelegateStartDate) { 
                                dDelegateDateFrom = parseDate(sDelegateStartDate);
                                dDelegateDateFrom.setHours(0, 0, 0, 0);
                                if (dDelegateDateFrom < dDateToday) {
                                    dDelegateDateFrom = dDateToday;
                                }
                            } else {
                                dDelegateDateFrom = dDateToday;
                            } 
                            
                            if (sDelegateEndDate) {
                                dDelegateDateTo = parseDate(sDelegateEndDate);
                                dDelegateDateTo.setHours(23, 59, 59, 999);
                            } else {
                                // If end date is not provided, set it to January 1st of the next year plus 100 years
                                let nextYear = new Date().getFullYear() + 1;
                                dDelegateDateTo = new Date(nextYear, 0, 1); // January 1st of next year
                                dDelegateDateTo.setFullYear(dDelegateDateTo.getFullYear() + 100); // Add 100 years
                                dDelegateDateTo.setHours(23, 59, 59, 999);
                            }
                            
                            // Convert dates to ISO strings (or any other required format)
                            let sDelegateDateFromISO = dDelegateDateFrom.toISOString();
                            let sDelegateDateToISO = dDelegateDateTo ? dDelegateDateTo.toISOString() : null;
                            
                            console.log("Button press - sDelegateStartDate ", sDelegateStartDate);
                            console.log("Button press - sDelegateEndDate ", sDelegateEndDate);
                            console.log("Button press - dDelegateDateFrom ", sDelegateDateFromISO);
                            console.log("Button press - dDelegateDateTo ", sDelegateDateToISO);

                            //-----------------------------------------------------
                            // Update Delegate tables - START
                            //-----------------------------------------------------
                            try {
                                console.log("Update Delegate tables - Initialize");

                                //Define the service URL
                                let sUrlDelegateUpdate = oModel.sServiceUrl + "updateDelegateRuleDetails";
                                let oPayloadDelegateUpdate = null;
                                oPayloadDelegateUpdate = {
                                    delegateUserId: sDelegateInitials,
                                    delegateType: sDelegateType,
                                    delegateDateFrom: sDelegateDateFromISO,
                                    delegateDateTo: sDelegateDateToISO
                                };

                                try {
                                    // Execute the action using fetch
                                    console.log("Update Delegate tables - Execute action - ", oPayloadDelegateUpdate);
                                    let oResponseDelegateUpdate = await fetch(sUrlDelegateUpdate, {
                                        method: "POST",
                                        headers: {
                                            "Content-Type": "application/json",
                                            "Accept": "application/json"
                                        },
                                        body: JSON.stringify(oPayloadDelegateUpdate)
                                    });
                
                                    console.log("Update Delegate tables - Execute action - Success - ", oResponseDelegateUpdate);
                                    console.log("Update Delegate tables - Finalized");
                                    this.oConfirmDialogAdd.close();
                                    
                                    //Reset input after adding the delegate
                                    sap.ui.getCore().byId("delegateInitials").setValue();
                                    sap.ui.getCore().byId("delegateStartDate").setValue("");
                                    sap.ui.getCore().byId("delegateEndDate").setValue("");
                                    //sap.ui.getCore().byId("delegateDateRange").setValue("");
                                    //sap.ui.getCore().byId("delegateType").removeSelections();

                                    // Reset isDateRangeVisible to false
                                    //oController.getView().getModel("ui").setProperty("/isDateRangeVisible", false);

                                    MessageToast.show("New delegate was successfully added.");
      
                                } catch (oErrorDelegateUpdate) {
                                    console.error("Update Delegate tables - Error", oErrorDelegateUpdate);
                                }
                            
                            } catch (error) {
                                console.log("Update Delegate tables - Error:", error);
                                MessageToast.show("Failed to add delegate.");
                            }
                            //-----------------------------------------------------
                            // Update Delegate tables - END
                            //-----------------------------------------------------   

                            oTable.getBinding("rows").refresh(); 
                            
                        }.bind(this)

                    }),

                    endButton: new Button({
                        text: "Cancel",
                        press: function () {
                            this.oConfirmDialogAdd.close();
                        }.bind(this)
                    })
                });

                // Set the model for the dialog content
                this.oConfirmDialogAdd.setModel(this.getView().getModel("ui"), "ui");
            }
        
            this.oConfirmDialogAdd.open();
            console.log('onSubmitAddDelegate finalized');
        }
/*
To be removed if UNPLANNED is not needed
        onRowPressDelegateType: function (oEvent) {
            var oItem = oEvent.getSource();
            var oTable = oItem.getParent();
            oTable.setSelectedItem(oItem);

            var selectedValue = oItem.getCustomData()[0].getValue();
            var isVisible = selectedValue === "RECEIVE_TASKS";
            this.getView().getModel("ui").setProperty("/isDateRangeVisible", isVisible);

            // Reset date range if delegate type is "TAKE_OVER"
            if (selectedValue === "TAKE_OVER") {
                sap.ui.getCore().byId("delegateDateRange").setValue("");
            }
        },

        onSelectionChangeDelegateType: function (oEvent) {
            var selectedItem = oEvent.getParameter("listItem");
            var selectedValue = selectedItem.getCustomData()[0].getValue();
            var isVisible = selectedValue === "RECEIVE_TASKS";
            this.getView().getModel("ui").setProperty("/isDateRangeVisible", isVisible);

            // Reset date range if delegate type is "TAKE_OVER"
            if (selectedValue === "TAKE_OVER") {
                sap.ui.getCore().byId("delegateDateRange").setValue("");
            }
        }
            */

    });
});

