function doPost(e) {
  var headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json"
  };

  try {
    var data = JSON.parse(e.postData.contents);
    var action = data.action;

    if (action === 'logTic') {
      return logTic(data, headers);
    } else if (action === 'logSubsidySync') {
      return logSubsidySync(data, headers);
    } else if (action === 'getSheetData') {
      return getSheetData(data, headers);
    } else {
      return ContentService.createTextOutput(JSON.stringify({
        success: false,
        message: 'Unknown action: ' + action
      })).setMimeType(ContentService.MimeType.JSON).setHeaders(headers);
    }
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      message: 'Script Error: ' + error.toString()
    })).setMimeType(ContentService.MimeType.JSON).setHeaders(headers);
  }
}

function doOptions(e) {
  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT)
    .setHeaders({
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
}

function logTic(data, headers) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("TIC_Logs");
    if (!sheet) {
      sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet("TIC_Logs");
      sheet.appendRow(["Timestamp", "Property Name", "Unit Number", "Effective Date", "Head of Household", "Household Size", "Total Annual Income", "Approved By", "Full Data JSON"]);
    }
    
    sheet.appendRow([
      data.timestamp,
      data.propertyName,
      data.unitNumber,
      data.effectiveDate,
      data.headOfHousehold,
      data.householdSize,
      data.totalAnnualIncome,
      data.approvedBy,
      data.fullDataJson
    ]);
    
    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      message: 'TIC logged successfully.'
    })).setMimeType(ContentService.MimeType.JSON).setHeaders(headers);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      message: 'Error logging TIC: ' + err.toString()
    })).setMimeType(ContentService.MimeType.JSON).setHeaders(headers);
  }
}

function logSubsidySync(data, headers) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("SubsidySync_Logs");
    if (!sheet) {
      sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet("SubsidySync_Logs");
      sheet.appendRow(["Timestamp", "Property Name", "Unit Number", "Tenant Name", "Agent Name", "Packet File Name"]);
    }
    
    sheet.appendRow([
      data.timestamp,
      data.propertyName,
      data.unitNumber,
      data.tenantName,
      data.agentName,
      data.packetFileName
    ]);
    
    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      message: 'SubsidySync log added successfully.'
    })).setMimeType(ContentService.MimeType.JSON).setHeaders(headers);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      message: 'Error logging SubsidySync: ' + err.toString()
    })).setMimeType(ContentService.MimeType.JSON).setHeaders(headers);
  }
}

function getSheetData(data, headers) {
  try {
    var targetSpreadsheet = SpreadsheetApp.openByUrl(data.url);
    var sheet = targetSpreadsheet.getSheets()[0];
    var values = sheet.getDataRange().getValues();
    
    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      data: values,
      message: 'Data retrieved successfully.'
    })).setMimeType(ContentService.MimeType.JSON).setHeaders(headers);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      message: 'Error getting sheet data: ' + err.toString()
    })).setMimeType(ContentService.MimeType.JSON).setHeaders(headers);
  }
}
