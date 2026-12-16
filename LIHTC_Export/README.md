# AMP LIHTC Compliance Module Export

This archive contains the React components, types, services, and Google Apps Script backend required to replicate the AMP LIHTC Compliance module in another application.

## Contents
- **components/**: Contains all the React components for the UI, including forms, dashboards, reports, and modals.
- **services/**: Contains `sheetsService.ts` for interacting with the Google Apps Script backend.
- **types.ts**: Contains all the TypeScript definitions.
- **google-apps-script/**: Contains `LihtcComplianceBackend.gs`. This script should be deployed as a Google Apps Script Web App attached to your Google Sheet to handle TIC logging and SubsidySync logging.

## Setup Instructions
1. Copy the contents of the `components/`, `services/`, and `types.ts` into your React application. You may need to adapt `types.ts` to integrate with your existing types.
2. Deploy the Google Apps Script:
   - Create a new Google Sheet.
   - Go to Extensions > Apps Script.
   - Paste the contents of `google-apps-script/LihtcComplianceBackend.gs` into the editor.
   - Deploy as a Web App (Execute as "Me", Who has access: "Anyone").
   - Copy the resulting Web App URL and provide it to the `sheetsService.ts` functions in your frontend application.
