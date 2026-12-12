# UN DICIEMBRE PARA TI

Aplicación web romántica y navideña para dos personas, con calendario del 1 al 31 de diciembre, entrada interactiva, música diaria aleatoria, cartas, recuerdos, acertijos, actividades compartidas y panel privado de administración.

## Qué incluye esta primera versión

- **Entrada interactiva antes del inicio de sesión:** la participante encuentra la estrella correcta en la portada para revelar el botón de entrada. Después inicia sesión con su cuenta privada.
- **Inicio para ella:** bienvenida personalizada, progreso y calendario de 31 días.
- **Fechas bloqueadas:** el participante solo puede abrir la fecha correspondiente según el año y la zona horaria configurados. El administrador puede previsualizar todos los días.
- **Dos capítulos:** días 1–24 (misterio navideño) y días 25–31 (recuerdos y nuevo año).
- **Música diaria:** biblioteca de archivos MP3, portada opcional y asignación aleatoria sin repetir canciones hasta terminar el ciclo. La asignación se conserva para cada día.
- **Cartas y contenido:** cartas de solo lectura, mensajes, recuerdos, galerías, recompensas y video final.
- **Acertijos:** pistas y comprobación mediante una función SQL. Las respuestas aceptadas se guardan en una tabla protegida que el participante no puede consultar.
- **Actividades compartidas:** el administrador publica su respuesta; la participante puede leerla y después escribir la suya. El administrador ve ambas.
- **Álbum compartido:** ambos pueden aportar fotografías y descripciones.
- **Panel de administración:** edición de días, carga de contenidos, canciones, acertijos, actividades y consulta de respuestas.
- **Modo demostración:** permite recorrer la apariencia de la web sin configurar Supabase. Lo que se introduce en demostración no se guarda en la base real.

> Esta es una base funcional inicial. Las fotografías personales, canciones, cartas íntimas, respuestas correctas de los acertijos y recuerdos reales deben ser añadidos por el administrador desde el panel. No he inventado recuerdos privados de la pareja.

## Requisitos

- Una cuenta gratuita de Supabase.
- Una cuenta de GitHub.
- Un navegador moderno.
- Visual Studio Code (recomendado) o cualquier editor de texto.

No se necesita instalar Node.js para publicar en GitHub Pages. Para probar en tu PC, puedes usar VS Code con la extensión Live Server o Python.

## Parte A — Crear el proyecto Supabase

1. Entra a https://supabase.com/dashboard y crea un proyecto nuevo.
2. Elige el plan **Free**.
3. Guarda de forma privada la contraseña de la base de datos que Supabase te solicite. No la pegues en archivos de la web.
4. Espera a que termine de crearse el proyecto.
5. En el menú lateral, abre **SQL Editor**.
6. Abre el archivo `supabase/schema.sql` de esta carpeta, copia todo su contenido y ejecútalo en SQL Editor.
7. Revisa que se hayan creado las tablas, políticas RLS y los buckets `advent-media` y `advent-audio`.

### Configurar las dos cuentas

1. En Supabase abre **Authentication → Users**.
2. Crea el usuario que utilizará el administrador (tu cuenta) con correo y contraseña.
3. Crea el usuario de tu pareja con su correo y contraseña.
4. Si Supabase solicita confirmación de correo, confirma ambos usuarios o desactiva temporalmente la confirmación por correo en Authentication → Providers → Email mientras haces las pruebas. Para el uso final, activa la política de confirmación que prefieras.
5. En Authentication → Users, copia el UUID de tu usuario administrador.
6. Regresa a **SQL Editor** y ejecuta, reemplazando el UUID por el tuyo:

```sql
update public.profiles
set role = 'admin', display_name = 'Eduardo'
where id = 'UUID_DE_TU_CUENTA';

update public.app_settings
set admin_user_id = 'UUID_DE_TU_CUENTA', campaign_year = 2026, timezone = 'America/Lima'
where id = true;
```

7. Deja el perfil de tu pareja con el rol `participant` y actualiza su nombre visible si deseas:

```sql
update public.profiles
set display_name = 'Consuelo', role = 'participant'
where id = 'UUID_DE_LA_CUENTA_DE_TU_PAREJA';
```

**Importante:** el usuario de tu pareja no debe ser administrador. La separación de roles es la que protege las soluciones de los acertijos y el panel de gestión.

### Elegir el año del calendario

En `app_settings`, `campaign_year` controla las fechas de apertura. El SQL anterior lo deja en 2026 como valor inicial del proyecto. Cuando quieras preparar otro diciembre, cambia el año, por ejemplo:

```sql
update public.app_settings set campaign_year = 2027 where id = true;
```

La zona horaria predeterminada es `America/Lima`.

## Parte B — Conectar la web a Supabase

1. En Supabase abre **Project Settings → API** (o **Data API**, según la versión del panel).
2. Copia el **Project URL**.
3. Copia la clave pública **anon / publishable**.
4. En la carpeta del proyecto, abre `config.js`.
5. Sustituye los valores vacíos:

```js
window.APP_CONFIG = {
  SUPABASE_URL: "https://TU-PROYECTO.supabase.co",
  SUPABASE_ANON_KEY: "TU_ANON_O_PUBLISHABLE_KEY",
  CAMPAIGN_YEAR: 2026
};
```

La clave anon/publishable puede aparecer en el navegador porque las tablas están protegidas por Row Level Security (RLS). **Nunca coloques la clave `service_role` en `config.js`, `app.js`, GitHub Pages ni en ningún archivo público.**

## Parte C — Probar en tu computadora

### Opción 1: Visual Studio Code

1. Abre la carpeta `un-diciembre-para-ti` en VS Code.
2. Instala la extensión **Live Server**.
3. Haz clic derecho sobre `index.html` y selecciona **Open with Live Server**.
4. Se abrirá una dirección parecida a `http://127.0.0.1:5500`.
5. En la portada, toca las estrellas hasta encontrar la correcta.
6. Inicia sesión con una de las cuentas creadas en Supabase.

### Opción 2: Python

Abre CMD dentro de la carpeta y ejecuta:

```bash
python -m http.server 5500
```

Luego abre `http://localhost:5500`.

No abras `index.html` haciendo doble clic: el navegador puede bloquear los módulos JavaScript o las solicitudes de Supabase cuando se usa `file://`.

## Parte D — Publicar en GitHub Pages

1. Crea un repositorio nuevo en GitHub, por ejemplo `un-diciembre-para-ti`.
2. Sube el contenido de esta carpeta, incluyendo `index.html`, `styles.css`, `app.js`, `config.js`, `assets/` y `supabase/`.
3. En el repositorio abre **Settings → Pages**.
4. En **Build and deployment**, selecciona **Deploy from a branch**.
5. Selecciona la rama `main` y la carpeta `/ (root)`; guarda.
6. Espera a que GitHub Pages muestre la URL publicada.
7. En Supabase entra a **Authentication → URL Configuration** y añade la URL de GitHub Pages a **Site URL** y a **Redirect URLs** (por ejemplo, `https://TU-USUARIO.github.io/un-diciembre-para-ti/**`).
8. Prueba el inicio de sesión desde la URL publicada.

La web necesita conexión a Internet para cargar Supabase JS, las fuentes tipográficas y los servicios de Supabase.

## Cómo preparar el contenido desde tu panel

1. Entra con tu usuario administrador.
2. Abre **Administrar → Días y contenido**.
3. Elige una fecha y edita título, subtítulo y mensaje introductorio.
4. Añade cartas, mensajes, fotos, recompensas o el video final desde el formulario de contenido.
5. En **Biblioteca musical**, sube varias canciones MP3. La selección diaria evita repetir hasta completar las canciones activas.
6. En **Crear un acertijo**, escribe el enunciado, dos pistas y las posibles respuestas separadas con `|`. La solución se guarda en una tabla que no puede leer el perfil participante.
7. En **Actividades compartidas**, escribe la pregunta, tu respuesta y marca que se publique. Tu pareja podrá leerla y responder desde su sesión.
8. En **Respuestas**, revisa las respuestas enviadas y los intentos de los acertijos.
9. En **Recuerdos**, ambos pueden agregar fotografías y descripciones.

### Ejemplo para el 30 de diciembre: 12 deseos

En el panel, selecciona el día 30 y crea una actividad con:

- Título: `Nuestros 12 deseos`.
- Instrucciones: `Escribe un deseo para cada mes. Puedes enumerarlos de enero a diciembre.`
- Tu respuesta: escribe tus doce deseos, uno por línea, empezando por `Enero:` y terminando en `Diciembre:`.
- Activa la publicación de tu respuesta.

Cuando ella abra el día 30, leerá tus doce deseos y tendrá un espacio para escribir los suyos. Tú podrás leer su respuesta desde el panel.

## Notas importantes de seguridad y límites

- El modo demostración es únicamente para revisar la apariencia. No sustituye el inicio de sesión real.
- El panel de administración solo aparece para el perfil con rol `admin`.
- El formulario de inicio no permite registrar usuarios libremente: las dos cuentas se crean desde Supabase Authentication.
- La web no usa la clave `service_role`.
- Las soluciones se mantienen en `challenge_solutions` y se validan mediante `submit_challenge_answer`.
- Los contenidos se publican según la fecha configurada y la zona horaria de Lima. Los administradores pueden previsualizar los días antes de su fecha.
- Supabase Free puede pausar proyectos con inactividad prolongada. Reactiva el proyecto desde el panel si ocurre. Haz exportaciones de seguridad periódicas.
- Los archivos multimedia deben optimizarse. El plan Free tiene almacenamiento y transferencia limitados; comprime fotos, MP3 y el video final antes de subirlos.
- Para evitar que las respuestas o los archivos privados se expongan, conserva las políticas RLS del SQL y no hagas públicas las carpetas de Storage.

## Estructura de carpetas

```text
un-diciembre-para-ti/
├── index.html
├── styles.css
├── app.js
├── config.js
├── config.example.js
├── README.md
├── assets/
│   └── cabin-christmas.webp
└── supabase/
    └── schema.sql
```

## Siguiente revisión recomendada antes de compartir el enlace

- Probar el usuario administrador y el usuario participante por separado.
- Confirmar que la participante no puede abrir días futuros.
- Confirmar que no puede consultar las soluciones de acertijos.
- Probar una respuesta compartida publicada y otra sin publicar.
- Probar la carga y reproducción de una canción.
- Probar el video final y el tamaño del archivo.
- Verificar la web en un celular.
