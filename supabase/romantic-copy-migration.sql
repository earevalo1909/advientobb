-- UN DICIEMBRE PARA TI
-- Actualización de textos románticos para la experiencia de Consuelo.
-- Solo modifica título, subtítulo e introducción de los 31 días.
-- No elimina canciones, fotografías, cartas, acertijos, respuestas ni progreso.

begin;

update public.calendar_days as d
set
  title = v.title,
  subtitle = v.subtitle,
  intro = v.intro,
  updated_at = now()
from (values
  (1, 'Una carta que nace del corazón', 'El misterio de nuestros 24 recuerdos', 'Hoy quiero comenzar este viaje dejándote algo que nace de mí para ti. Abre esta primera puerta despacito: cada palabra fue escrita pensando en tu sonrisa.'),
  (2, 'El recuerdo al que siempre vuelvo', 'El misterio de nuestros 24 recuerdos', 'Entre tantos días, hay momentos a los que volvería una y otra vez. Hoy quiero invitarte a mirar uno de ellos conmigo y recordar por qué es tan especial.'),
  (3, 'La melodía que me lleva a ti', 'El misterio de nuestros 24 recuerdos', 'Hay canciones que, apenas comienzan, me llevan a ti. Escucha la melodía de hoy y descubre qué recuerdo despierta en nuestro corazón.'),
  (4, 'Un secreto escrito para nosotros', 'El misterio de nuestros 24 recuerdos', 'Hoy las palabras esconden algo. Sigue las pequeñas señales, une las piezas y descubre el secreto que preparé para nosotros.'),
  (5, 'Lo que guardan nuestras fotografías', 'El misterio de nuestros 24 recuerdos', 'Mira con calma. A veces una fotografía guarda detalles que pasan desapercibidos, pero que dicen mucho de todo lo que hemos vivido.'),
  (6, 'Un regalo que no necesita envoltura', 'El misterio de nuestros 24 recuerdos', 'No todos los regalos caben en una caja. Algunos son abrazos, paciencia, compañía y la alegría de saber que podemos contar el uno con el otro.'),
  (7, 'Ese instante que nunca olvido', 'El misterio de nuestros 24 recuerdos', 'La memoria será nuestra llave de hoy. Piensa en ese momento que todavía consigue dibujarte una sonrisa; allí puede estar escondida la respuesta.'),
  (8, 'Una voz que quiero guardar', 'El misterio de nuestros 24 recuerdos', 'Hay palabras que se sienten distintas cuando las escuchamos. Hoy quiero regalarte una voz, para que puedas volver a ella cuando quieras.'),
  (9, '¿Cuánto conoces mi corazón?', 'El misterio de nuestros 24 recuerdos', 'Entre risas, costumbres y pequeños detalles, hemos aprendido mucho el uno del otro. Hoy descubriremos cuánto recordamos de esa historia.'),
  (10, 'La banda sonora de lo nuestro', 'El misterio de nuestros 24 recuerdos', 'Cada canción puede convertirse en una pequeña máquina del tiempo. Hoy dejaremos que la música nos acerque a esos instantes que son tan nuestros.'),
  (11, 'Cinco razones para sonreír contigo', 'El misterio de nuestros 24 recuerdos', 'Hoy quiero detenerme en las cosas sencillas que hacen especial tenerte en mi vida. Algunas quizá las conoces; otras espero que te sorprendan.'),
  (12, 'Cada pieza nos acerca', 'El misterio de nuestros 24 recuerdos', 'Un recuerdo se parece a un rompecabezas: cada detalle tiene su lugar. Reúne las piezas y mira la imagen que hemos construido juntos.'),
  (13, 'Una pregunta que quiero hacerte', 'El misterio de nuestros 24 recuerdos', 'A veces una pregunta abre una conversación que el corazón necesitaba. Hoy quiero escucharte y conocer un poquito más de lo que llevas dentro.'),
  (14, 'Un mensaje bajo las estrellas', 'El misterio de nuestros 24 recuerdos', 'Mira más allá de lo evidente. Entre luces y pequeñas señales hay un mensaje esperando que lo descubras.'),
  (15, 'Todos los caminos que soñamos', 'El misterio de nuestros 24 recuerdos', 'Imaginemos lugares por conocer, experiencias por vivir y caminos que todavía no hemos recorrido. Me gusta pensar en todo lo que nos espera.'),
  (16, 'La historia que todavía nos hace reír', 'El misterio de nuestros 24 recuerdos', 'No todo tiene que ser solemne. Hoy toca volver a esa anécdota que todavía nos hace reír y recordar que también somos alegría.'),
  (17, 'Unas palabras para nuestro futuro', 'El misterio de nuestros 24 recuerdos', 'Escribe o lee estas palabras imaginando que las encontramos dentro de un tiempo. Ojalá nos recuerden cuánto cariño pusimos en este camino.'),
  (18, 'Un detalle para consentirte', 'El misterio de nuestros 24 recuerdos', 'Hoy hay un pequeño mimo reservado para ti. No hace falta una ocasión enorme para recordarte que mereces detalles bonitos.'),
  (19, 'El tesoro de nuestros recuerdos', 'El misterio de nuestros 24 recuerdos', 'Sigue las pistas con curiosidad. Cada hallazgo te acercará a un tesoro que no se mide en oro, sino en momentos que valen mucho para nosotros.'),
  (20, 'Todo lo bonito que aún nos espera', 'El misterio de nuestros 24 recuerdos', 'Hoy toca soñar sin apuro. Pensemos en las experiencias que queremos vivir y en todas las pequeñas cosas que todavía podemos construir.'),
  (21, 'Los detalles que guarda el corazón', 'El misterio de nuestros 24 recuerdos', 'A veces recordamos una fecha; otras, una mirada, una frase o una risa. Hoy pondremos a prueba esos detalles que hacen única nuestra historia.'),
  (22, 'Una canción con un secreto', 'El misterio de nuestros 24 recuerdos', 'Escucha con atención. Esta melodía trae algo más que notas: quizá esconda una pista que solo tú puedas descubrir.'),
  (23, 'Las últimas piezas de nuestra historia', 'El misterio de nuestros 24 recuerdos', 'Ya casi llegamos al final de esta primera aventura. Reúne lo que has descubierto y guarda cada pista: mañana nos espera algo muy especial.'),
  (24, 'La película de nosotros', 'El misterio de nuestros 24 recuerdos', 'Hoy se abre el regalo más esperado de esta primera parte: un pequeño viaje por nuestras fotografías, nuestras risas y esos instantes que hacen que nuestra historia sea única.'),
  (25, 'La magia permanece en nosotros', 'El año que soñamos juntos', 'La Navidad pasa, pero la ternura de estos días se queda. Quiero que hoy recordemos que la magia también vive en lo cotidiano y en nosotros.'),
  (26, 'Nuestro año en fotografías', 'El año que soñamos juntos', 'Volvamos a los momentos que hicieron especial este año. Cada imagen guarda una pequeña historia y cada historia merece ser recordada.'),
  (27, 'Todo lo que agradezco de ti', 'El año que soñamos juntos', 'Hoy quiero nombrar esas cosas grandes y pequeñas que agradezco de ti. Ojalá estas palabras te abracen incluso desde la pantalla.'),
  (28, 'Los sueños que nos esperan', 'El año que soñamos juntos', 'Imaginemos destinos, experiencias y metas que nos gustaría alcanzar. No hace falta tener todas las respuestas; basta con atrevernos a soñar.'),
  (29, 'Promesas que nos cuidan', 'El año que soñamos juntos', 'Las promesas más bonitas no son las más grandes, sino las que se cumplen en los detalles de cada día. Hoy podemos escribir las nuestras con sinceridad.'),
  (30, 'Doce deseos, un mismo camino', 'El año que soñamos juntos', 'Yo ya dejé mis doce deseos para ti y para nosotros. Léelos con calma; después será tu turno de compartir los tuyos, uno por cada mes que viene.'),
  (31, 'Por todo lo que aún nos espera', 'El año que soñamos juntos', 'No quiero que este día se sienta como una despedida. Es una pausa para mirar lo vivido, abrazar lo que somos y recibir con ilusión todo lo que todavía nos queda por escribir.')
) as v(day_number, title, subtitle, intro)
where d.day_number = v.day_number;

commit;
