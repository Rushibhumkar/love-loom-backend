const sql = require('./sqlHandler');
const sqlQuery = sql.query;
var nodemailer = require('nodemailer');
module.exports = {
  send: async function ({ subject, body, userID, userEmail, mailerType }) {
    try {
      const transporter =
        mailerType == 1 ?
          nodemailer.createTransport({
            service: 'gmail',
            auth: {
              user: 'lincpaysolution+noreply@gmail.com',
              pass: 'fvya yykr sqwe pccm'
            }
          }) :
          nodemailer.createTransport({
            host: 'mail.iceweb.in',
            port: 587,
            secure: false,
            auth: {
              // user: process.env.NODEMAILER_EMAIL ||  'taskmanagement@iceweb.in',
              user: process.env.NODEMAILER_EMAIL || 'taskmanagement@iceweb.in',
              pass: process.env.NODEMAILER_KEY || 'fvya yykr sqwe pccm'
            },
            tls: {
              rejectUnauthorized: false
            }
          });

      receiverEmail = process.env.NODEMAILER_EMAIL || 'taskmanagement@iceweb.in';
      if (!userEmail && !userID) return { success: false, message: 'Missing required fields: userID or userEmail' };
      if (userEmail) {
        receiverEmail = userEmail;
      } else if (userID) {
        const userEmailQuery = await sqlQuery(`SELECT userEmail FROM db_users WHERE userID = "${userID}"`);
        if (userEmailQuery.length > 0) {
          receiverEmail = userEmailQuery[0].userEmail;
        }
      }

const mailOptions = {
  from: mailerType == 1
    ? 'LoveLoom 💖 <lincpaysolution+noreply@gmail.com>'
    : 'LoveLoom 💌 <taskmanagement@iceweb.in>',

  to: receiverEmail.toString().trim(),

  subject: subject || '💌 A Special Message from LoveLoom',

  headers: {
    'List-Unsubscribe':
      '<mailto:unsubscribe@iceweb.in>, <https://iceweb.in/unsubscribe>'
  },

  html: `
    <div style="font-family: Arial, sans-serif; background: #fff5f8; padding: 30px;">
      <table width="100%" style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 18px rgba(0,0,0,0.08);">
        
        <tr>
          <td style="background: linear-gradient(90deg, #ff5fa2, #ff85c2); padding: 25px; color: white; text-align: center;">
            <h1 style="margin: 0; font-size: 30px;">💖 LoveLoom 💖</h1>
            <p style="margin-top: 8px; font-size: 14px;">
              Connect • Chat • Love
            </p>
          </td>
        </tr>

        <tr>
          <td style="padding: 35px;">
            <h2 style="margin-top: 0; color: #ff4f93;">
              ${subject || '✨ You’ve Got Something Special!'}
            </h2>

            <p style="font-size: 16px; color: #444; line-height: 1.8;">
              ${body || 'Welcome to LoveLoom 💕'}
            </p>

            <div style="margin-top: 30px; text-align: center;">
              <p style="font-size: 15px; color: #777;">
                💞 Thank you for being part of LoveLoom 💞
              </p>
            </div>
          </td>
        </tr>

        <tr>
          <td style="background: #fff0f5; padding: 20px; text-align: center; font-size: 12px; color: #999;">
            © ${new Date().getFullYear()} LoveLoom by iceweb.in ❤️ <br/>
            Made with love for couples around the world 🌍💕
          </td>
        </tr>

      </table>
    </div>
  `
};
      transporter.sendMail(mailOptions, function (error, info) {
        if (error) {
          console.log(error);

          return { success: false, message: error.message };
        } else {
          if (info.response.includes("queued")) {
            // resending
            console.log("..MAil in Queue..");

          }
          console.log('Email sent info.response \n: ' + info.response);
        }
      });
    } catch (error) {
      console.log(error);
    }
  }
};
