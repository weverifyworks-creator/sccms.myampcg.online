const https = require('https');

https.get('https://www.dshs.texas.gov/sites/default/files/rls/nursing/forms/L-30.pdf', (res) => {
  console.log('Status Code:', res.statusCode);
}).on('error', (e) => {
  console.error(e);
});
