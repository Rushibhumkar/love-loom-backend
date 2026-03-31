const querystring = require('querystring');
require('dotenv').config();
// ⚙️ Creds In future move to ENV
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const REDIRECT_URI = 'http://localhost:5000/api/v1/users/google-callback'; // or your domain


module.exports = (dependencies) => {
    return async (req, res, next) => {
        const query = querystring.stringify({
            client_id: CLIENT_ID,
            redirect_uri: REDIRECT_URI,
            response_type: 'code',
            scope: 'openid email profile',
            access_type: 'offline',
            prompt: 'consent',
        });

        res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${query}`);
    };
};