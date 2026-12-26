// Servicio de Telegram: envía mensajes al chat del gimnasio con nuestro bot

// Envía un texto a Telegram. Si algo falla, lo escribe en la consola y sigue:
// un problema con Telegram nunca debe afectar a una reserva.
async function enviarTelegram(texto) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    console.warn('Telegram no está configurado: falta el token o el chat en .env');
    return;
  }

  try {
    const respuesta = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: texto }),
      signal: AbortSignal.timeout(5000) // Si tarda más de 5 segundos, se cancela
    });

    // fetch no da error con respuestas como 400 o 401, así que lo miramos nosotros
    if (!respuesta.ok) {
      const datos = await respuesta.json();
      console.error('Telegram ha rechazado el mensaje:', datos.description);
    }
  } catch (error) {
    // Solo mostramos el mensaje, para no escribir el token en la consola
    console.error('No se ha podido avisar por Telegram:', error.message);
  }
}

module.exports = { enviarTelegram };
