# Publicar Tissu Teulu en internet
Necesitas una computadora (una sola vez, unos 30 minutos) y una cuenta de Google.
## 1. Crea el proyecto en Firebase
- Entra a console.firebase.google.com y toca «Crear proyecto». Nombre sugerido: tissu-teulu.
- Anota el **ID del proyecto** (ejemplo: tissu-teulu-1a2b3). Tu web será https://ID.web.app
- En Configuración del proyecto, «Tus apps», registra una **app web** (icono </>). No copies ningún código.
- En «Firestore Database», crea la base de datos en modo producción, ubicación southamerica (la que aparezca disponible).
- En «Authentication», «Método de acceso», activa **Correo electrónico/contraseña** y crea tu usuario en «Usuarios».
## 2. Prepara los archivos
- Descomprime tissu-teulu-web.zip.
- Abre **.firebaserc** con el Bloc de notas y cambia TU-PROYECTO por tu ID.
- Abre **firestore.rules** y cambia PEGA-AQUI-TU-UID por el UID de tu usuario. Solo ese usuario podrá administrar.
## 3. Publica
- Instala Node.js (versión LTS) desde nodejs.org.
- Abre la terminal dentro de la carpeta del proyecto y escribe, una línea a la vez:
> npm install -g firebase-tools
> firebase login
> firebase deploy
- Cuando termine, ejecuta **firebase deploy** una segunda vez para que tome los datos de la base.
## 4. Configura tu tienda
- Entra a https://ID.web.app/admin/ con tu correo y contraseña.
- En «Contacto y negocio» pon tu WhatsApp, Instagram, RUC y dirección visible. **Sin WhatsApp no llegan pedidos.**
- Revisa envíos, pagos, preguntas y textos: los que vienen son una propuesta.
- Agrega tus productos con fotos y precios. Las muestras desaparecen al crear el primero.
- Haz un pedido de prueba y registra un reclamo de prueba para comprobar que todo responde.
- Vuelve a ejecutar **firebase deploy** para que Google reciba tus productos.
## 5. Para aparecer en Google en Arequipa
- **Perfil de Empresa de Google** (google.com/business): es lo más importante para búsquedas locales. Puedes indicar zonas de entrega sin mostrar tu casa. Sube fotos y pide reseñas a clientes reales.
- **Search Console** (search.google.com/search-console): agrega tu web, elige «etiqueta HTML», pega el código en el admin («Google y colores»), publica, verifica y envía sitemap.xml.
- Pon el enlace de la web en tu Instagram, TikTok y Facebook.
- Más adelante, un dominio propio (por ejemplo .pe o .com) ayuda a la confianza. Conéctalo en Hosting y escríbelo en el admin.
- Ningún cambio garantiza la primera posición; Google suele tardar semanas en mostrar una web nueva.
## Importante antes de vender
- El **Libro de Reclamaciones** ya está en la web. Revisa «Reclamos» en el admin seguido: hay 15 días hábiles para responder. La web no envía el correo sola; usa el botón «Enviar por correo». Confirma con tu contador o en Indecopi que cumple tu caso; si prefieres la herramienta gratuita de Indecopi, pega su enlace en el admin.
- Formaliza tu RUC si aún no lo tienes.
- El plan gratuito de Firebase (Spark) tiene límites diarios que alcanzan para empezar. Si creces, revisa el uso en la consola.

## Publicar en Vercel (en lugar de Firebase Hosting)
Firebase se sigue usando para la base de datos y el administrador. El plan Hobby de Vercel es solo para uso no comercial; una tienda necesita el plan Pro.

1. Sube esta carpeta a un repositorio de GitHub e impórtalo en vercel.com/new.
2. En Environment Variables agrega FIREBASE_PROJECT_ID, FIREBASE_API_KEY y FIREBASE_APP_ID (están en la configuración de tu app web de Firebase).
3. En Firebase, Firestore, Reglas: pega el contenido de firestore.rules con tu UID y publica.
4. En Firebase, Authentication, Configuración, Dominios autorizados: agrega tu dominio de Vercel.
5. Para que Google reciba productos nuevos, usa «Redeploy» en Vercel.
