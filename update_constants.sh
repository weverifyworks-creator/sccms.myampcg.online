sed -i '/title: '\''Institutional Pipeline'\'',/i \
            {\
                title: '\''Client Actions'\'',\
                buttons: [\
                    { text: '\''📝 Client Intake'\'', action: '\''toggleClientIntake'\'', className: '\''bg-teal-600 text-white hover:bg-teal-700 description: Start the HOPWA client intake process.'\'' },\
                ]\
            },' constants.ts
