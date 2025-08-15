module.exports = {
  sendEmail: (to, subject, body) => {
    console.log(`📧 Email enviado para ${to}`);
    console.log(`Assunto: ${subject}`);
    console.log(`Mensagem: ${body}`);
  }
};
