# Sistema de Gestión de la Clínica del PC

Prototipo para gestionar la atención de equipos en la Clínica del PC: inscripción por QR, recepción, revisión técnica, entrega y encuesta.

## Cómo abrirlo

Con Node 20.19 o superior (o 22.12 o superior):

```bash
npm install
npm run dev
```

Abre la dirección que muestra la terminal, en un navegador actualizado.

Para ingresar, despliega **Cuentas de demostración** en el inicio de sesión y elige una. **Restablecer datos demo**, en el menú lateral, vuelve todo al estado inicial.

## Desplegar en PythonAnywhere

1. Genera el sitio con `npm install` y `npm run build`. Queda en la carpeta `dist`.
   - En tu computador: comprime el contenido de `dist`, súbelo en **Files** y descomprímelo en una consola Bash.
   - En PythonAnywhere: clona el repositorio en una consola Bash, instala Node con nvm y ejecuta los mismos comandos.
2. En **Web**, crea una aplicación con **Manual configuration**. La versión de Python da lo mismo.
3. En **Static files**, agrega la URL `/` con la ruta completa de la carpeta, por ejemplo `/home/tu-usuario/clinica-pc/dist`.
4. Pulsa **Reload** y abre el sitio con `https://`.
5. Genera el QR de inscripción desde el sitio publicado: el enlace usa la dirección donde está abierto.

## Flujo de atención

| Paso | Dónde | Quién |
|---|---|---|
| 1. Inscripción por QR | QR de inscripción → Abrir formulario | Propietario |
| 2. Recepción con validación de RUT | Recepción → Seleccionar → Recibir | Servicio al cliente |
| 3. Verificación previa | Ficha → Verificación inicial | Técnico |
| 4. Checklist | Ficha → Checklist | Técnico |
| 5. Observaciones | Ficha → Observaciones | Técnico |
| 6. Verificación posterior | Ficha → Verificación final | Técnico |
| 7. Contacto | Teléfono en la ficha y aviso por correo (simulado) al cerrarla | Técnico |
| 8. Prueba conjunta | Ficha cerrada → Prueba conjunta | Técnico y propietario |
| 9. Cierre con estado final | Marcar como entregado o como no retirado | Técnico |

## Límites conocidos

El prototipo no tiene back end: todo funciona en el navegador. Por eso:

- Los datos quedan en el navegador donde se registran y no pasan a otros dispositivos. Lo inscrito desde un celular no llega al computador de recepción.
- Las contraseñas se guardan sin cifrar, y quien abra las herramientas del navegador puede ver o alterar los datos y saltarse los permisos.
- No hay una bitácora de auditoría a prueba de cambios ni límite de intentos de ingreso.
- Los correos son simulados: no se envía ninguno. La aceptación de términos de quienes se inscriben presencialmente queda pendiente.

En producción, estas funciones corresponden a un servidor con base de datos, contraseñas con hash y registro de auditoría.

Además:

- Las cuentas de demostración y el botón para restablecer los datos se quitan al pasar a producción.
- El formulario público completa los datos personales de un RUT ya inscrito. Es un pedido del cliente y un riesgo aceptado: quien conozca un RUT puede ver y cambiar esos datos.

## Desarrollo

Hecho con React, Vite y Tailwind CSS.

```bash
npm run dev      # servidor de desarrollo
npm run lint     # revisión del código
npm run build    # genera el sitio en dist/
npm run preview  # abre el sitio ya compilado
```
