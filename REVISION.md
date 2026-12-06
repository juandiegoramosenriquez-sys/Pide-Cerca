# Revisión de PideCerca (27/11/2026)

## Qué queremos hacer

1. Diseño nuevo, uno por rol (ver `maquetas/propuesta-web.html`).
2. Pasar a Supabase (base, login, fotos) y publicar en Vercel.
3. Notificaciones que lleguen con la web cerrada.

## Qué se comprobó

- Pruebas del backend (`ReglasTest`, `PedidoServiceTest`): 33 pasan.
- La web compila.
- `npm audit` (dependencias de producción): 0 vulnerabilidades.
- Los hallazgos salen de leer el código. No se atacó ni se probó la app en un navegador.
- Backend leído casi completo. Del frontend se leyó el núcleo, cliente (inicio, carrito, pedidos) y negocio (marco, pedidos). Faltan leer a fondo: Admin, Control, Menú, Ventas, Mi puesto, Puesto, Acceso, Mi cuenta y los mapas.

## Urgente antes de publicar

| # | Problema | Dónde | Arreglo |
|---|---|---|---|
| 1 | La clave que firma las sesiones tiene un valor por defecto que está en el repositorio. Si se publica así, cualquiera puede fabricar una sesión de administrador | `application.properties` | Quitar el valor por defecto y exigir `JWT_SECRET` |
| 2 | Contraseña de admin por defecto (`admin123`) y datos de demostración activados por defecto, con cuentas conocidas | `application.properties`, `DataInitializer` | Sin valores por defecto; `DEMO=false` |
| 3 | Un pedido en efectivo cancelado queda como "reembolsado": el cliente ve "Te devolvimos tu dinero" y el admin cuenta reembolsos que no existieron | `PedidoService.crear` y `cancelarConReembolso`, `cliente/Pedidos.jsx` | El efectivo no debe nacer como `PAGADO` |
| 4 | Un cliente puede enviar pedidos sin límite; con efectivo no cuesta nada llenar de pedidos falsos a un puesto | `PedidoService.crear` | Máximo de pedidos activos por cliente |
| 5 | No hay recuperación de contraseña ni confirmación de correo | acceso | Lo da Supabase Auth |
| 6 | Se pide aceptar el aviso de privacidad, pero no hay texto para leerlo | `Acceso.jsx` | Escribirlo y enlazarlo |

## Importante

| # | Problema | Dónde |
|---|---|---|
| 7 | Dos acciones a la vez sobre un pedido pueden pisarse (por ejemplo, confirmar el pago mientras vence). No hay control de versión | `Pedido`, `Vigilante` |
| 8 | Cualquier error interno llega al usuario con su mensaje técnico | `GlobalExceptionHandler` |
| 9 | Cambiar la contraseña no cierra las sesiones abiertas | `UsuarioService` |
| 10 | El bloqueo por intentos es por correo: otra persona puede bloquear tu cuenta, incluida la del admin. El registro no tiene límite | `AuthService` |
| 11 | La consulta de un puesto devuelve también puestos no aprobados y datos de más de la dueña (apellido, faltas) | `Negocio`, `NegocioService.obtenerPorId` |
| 12 | `PUT /negocios/mio` permite marcar "abierto" saltándose la validación de aprobación | `NegocioService.actualizarMio` |
| 13 | Los reportes para Excel no neutralizan celdas que empiezan con `=`, `+`, `-` o `@` | `ControlAdminService.fila` |
| 14 | La nota del pedido no tiene límite de largo; una muy larga falla con un mensaje confuso | `Carrito.jsx`, `Pedido.notas` |
| 15 | El aviso del sistema usa `new Notification`, que Chrome de Android no permite | `util/sonido.js` |
| 16 | "Hoy" se calcula con la hora del servidor en unas partes y con la de Lima en otras; en la nube los totales y límites pueden salir corridos | `ResumenService`, `ControlAdminService`, `ReclamoService` |

## Mejoras

- El admin carga todos los pedidos en memoria para calcular cifras.
- Las listas no tienen paginación y la web vuelve a pedirlas cada 8 a 15 segundos; gasta la cuota gratis.
- El dinero se guarda como `Double`; conviene decimal.
- La subida de fotos confía en el tipo declarado y no revisa el contenido.
- Las ventanas emergentes no retienen el foco del teclado.
- Contraseña mínima de 6 caracteres y validación de correo muy simple.
- `manifest.webmanifest` e `index.html` conservan el naranja antiguo.
- `docs/Interfaces` describe un diseño anterior.
- No hay pruebas de la web ni de permisos por rol.

## Para publicar en Supabase y Vercel

- Pasar de MySQL a PostgreSQL y dejar `ddl-auto=update`.
- Decidir si se mantiene Java. `Vigilante` corre cada 30 segundos y necesita un servidor siempre encendido, o tareas programadas en Supabase.
- Configurar `VITE_API_URL` (hoy apunta al puerto 8080 del mismo equipo) y los orígenes permitidos (hoy solo red local).
- Agregar la regla de rutas en Vercel para que recargar una página no dé error 404.
- Agregar cabeceras de seguridad.
- Correo propio (SMTP) para las confirmaciones.

## Orden recomendado

1. Probar y subir con commit lo que está pendiente.
2. Arreglar 3, 4, 14 y 15 (pequeños y no dependen de Supabase).
3. Aprobar el diseño y aplicarlo.
4. Migrar a Supabase; ahí se resuelven 1, 2, 5, 9 y 10.
5. Publicar y probar con uno o dos puestos reales.
