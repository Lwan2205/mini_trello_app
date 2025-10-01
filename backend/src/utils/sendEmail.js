// const nodemailer = require('nodemailer');
// require('dotenv').config()

// const sendEmail = async (options) => {
//     const transporter = nodemailer.createTransport({
//         service: 'Gmail',
//         auth: {
//             user: process.env.EMAIL_USER,
//             pass: process.env.EMAIL_PASS
//         },
//     });


//     const mailOptions = {
//         from: process.env.EMAIL_USER,
//         to: options.email,
//         subject: options.subject,
//         text: options.message,
//     };

//     await transporter.sendMail(mailOptions);
// };

// module.exports = sendEmail;
// utils/sendEmail.js
const nodemailer = require("nodemailer");
require("dotenv").config();

const transporter = nodemailer.createTransport({
    service: "gmail", // hoặc dùng host/port nếu muốn
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS, // App Password của Gmail
    },
});

function stripHtml(html = "") {
    return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * sendEmail({
 *  email, subject, html?, text?, message?
 * })
 */
module.exports = async function sendEmail(options = {}) {
    const { email, subject, html, text, message } = options;
    const textBody = text || message || (html ? stripHtml(html) : "");

    const mailOptions = {
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: email,
        subject,
        text: textBody, // fallback text
        html,          // để Gmail render nút/link
    };

    await transporter.sendMail(mailOptions);
};
