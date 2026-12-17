# Administrador de Pre-Filtro y Candidatos — UPCJ (ASR Group)

## Enfoque del Sistema
- Herramienta interna exclusiva de reclutamiento para UPCJ (Unión de Productores de Caña de Joachín — ASR Group).
- NO es una bolsa de trabajo pública.
- Ruta principal "/" (y "/admin"): Panel Administrador privado protegido por PIN para crear/editar vacantes, configurar preguntas y reglas eliminatorias, generar links directos por vacante y filtrar/administrar candidatos.
- Ruta pública "/v/:slug": Formulario mobile-first individual para adjuntar en publicaciones (Facebook, WhatsApp, flyers QR, referidos). No expone listado de otras vacantes.

## Stack Técnico
- React + Vite + Tailwind CSS v4 (@tailwindcss/vite)
- Enrutamiento: react-router-dom
- Base de datos: Firebase Cloud Firestore (src/lib/firebase.js existente)
- Iconografía: lucide-react
- Despliegue: Netlify

## Paleta Oficial Corporativa ASR Group (Predominio Verdes y Grises)
- Verde corporativo oscuro: #008F4C (botones primarios, progreso, estado APTO)
- Verde corporativo medio: #7EC34A (acentos y badges)
- Verde lima: #BCD853 (franja superior degradada de 3px)
- Negro texto principal: #000000
- Gris oscuro texto secundario e iconos: #636466
- Gris medio bordes y divisores: #A7A9AC
- Fondo neutro claro: #F5F6F7
- Amarillo estado REVISAR: #FFDD09
- Naranja/Terracota estado NO APTO / eliminar: #DB6B30
- Verde pálido hover/selección suave: #D9EA9A
- Verde oliva hover botón primario: #719949

## Contacto Corporativo Exclusivo UPCJ
- WhatsApp y llamadas: 229 394 0005 (https://wa.me/522293940005)
- Solo llamadas: 229 394 0048, 55 4351 8161, 229 394 0085

## Colecciones en Firestore
- vacantes: catálogo de vacantes UPCJ con preguntas dinámicas, opciones y reglas eliminatorias.
- postulaciones: candidatos con canal (src), respuestas, resultado (APTO | REVISAR | NO APTO), motivosFiltro, etapa de seguimiento y notas internas.
- configuracion: documento "integraciones" para Webhook opcional de Google Sheets.

## Reglas de Código
- Arquitectura estrictamente modular (pages, components, services, utils, data).
- Código limpio y absolutamente sin comentarios inline.
