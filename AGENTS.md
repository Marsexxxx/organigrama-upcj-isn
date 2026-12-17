# Administrador de Pre-Filtro y Candidatos — UPCJ (ASR Group)

## Enfoque del Sistema
- Herramienta interna exclusiva de reclutamiento para UPCJ (Unión de Productores de Caña de Joachín — ASR Group).
- Ruta "/" (y "/admin"): Panel Administrador privado protegido por PIN.
- Ruta "/v/:slug": Formulario público mobile-first individual para compartir en Facebook, WhatsApp y flyers QR.

## Stack Técnico
- React + Vite + Tailwind CSS v4 (@tailwindcss/vite)
- Animaciones: framer-motion
- Enrutamiento: react-router-dom
- Base de datos: Firebase Cloud Firestore (src/lib/firebase.js)
- Iconografía: lucide-react
- Logo oficial: /logoasr.png (ubicado en public/logoasr.png)

## Paleta Oficial Corporativa ASR Group
- Primary brand colors:
  - Verde corporativo oscuro: #008F4C (RGB 0, 143, 76)
  - Verde corporativo medio: #7EC34A (RGB 126, 195, 74)
  - Verde lima: #BCD853 (RGB 188, 216, 83)
- Grayscale values:
  - Negro: #000000 (RGB 0, 0, 0)
  - Gris oscuro textos secundarios: #636466 (RGB 99, 100, 102)
  - Gris medio bordes: #A7A9AC (RGB 167, 169, 172)
  - Fondo neutro claro: #F5F6F7
- Secondary palette:
  - Amarillo destacado / remates / REVISAR: #FFDD09 (RGB 255, 221, 9)
  - Azul marino corporativo (títulos de vacante y footer): #003A70 (RGB 0, 58, 112)
  - Verde pálido (selección suave / badges): #D9EA9A (RGB 217, 234, 154)
  - Naranja/Terracota (NO APTO / alertas): #DB6B30 (RGB 219, 107, 48)
  - Azul cielo (acentos informativos): #A4DBE8 (RGB 164, 219, 232)
  - Verde oliva (hover primario / profundidad hero): #719949 (RGB 113, 153, 73)

## Identidad Visual (Inspirada en Bolsa de Trabajo UPCJ)
- Encabezado blanco limpio con /logoasr.png + "UPCJ" (#008F4C) "| ASR Group" (#7EC34A) y subtítulo gris.
- Banner Hero en vista de candidato con degradado verde agrícola (#008F4C -> #719949 -> #7EC34A), textura sutil y curva blanca orgánica inferior (SVG wave).
- Tarjeta del formulario flotando ligeramente sobre la curva del Hero.
- Títulos de vacantes y secciones en azul marino #003A70.
- Footer corporativo en vista de candidato: fondo #003A70 con línea superior #FFDD09 (3px), cuadro blanco redondeado con /logoasr.png y derechos de UPCJ.
- NO mostrar botón flotante de WhatsApp durante los pasos del pre-filtro para evitar que candidatos no aptos omitan el filtro.

## Contacto Exclusivo UPCJ
- WhatsApp y llamadas: 229 394 0005 (https://wa.me/522293940005)
- Solo llamadas: 229 394 0048, 55 4351 8161, 229 394 0085

## Reglas de Código
- Arquitectura modular (pages, components, services, utils, data).
- Código limpio y estrictamente sin comentarios inline.
