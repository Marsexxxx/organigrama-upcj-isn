# Organigrama Interactivo UPCJ / ISN

## Stack Técnico
- React + Vite + Tailwind CSS v4
- Motor de organigrama: d3-org-chart + d3
- Exportación a PDF: jsPDF combinado con exportación de alta resolución de d3-org-chart
- Iconografía: lucide-react

## Paleta Oficial Corporativa ASR Group (Prioridad Verdes y Grises)
- Primary brand colors:
  - Verde corporativo oscuro: #008F4C (RGB 0, 143, 76)
  - Verde corporativo medio: #7EC34A (RGB 126, 195, 74)
  - Verde lima acento: #BCD853 (RGB 188, 216, 83)
- Grayscale values:
  - Negro texto principal: #000000 (RGB 0, 0, 0)
  - Gris oscuro texto/iconos: #636466 (RGB 99, 100, 102)
  - Gris medio bordes/conectores: #A7A9AC (RGB 167, 169, 172)
- Secondary palette (uso estrictamente semántico y discreto):
  - Amarillo destacado: #FFDD09 (RGB 255, 221, 9)
  - Azul cielo (Posiciones UPCJ en vista ISN): #A4DBE8 (RGB 164, 219, 232)
  - Naranja/Terracota (Vacantes y Temporales): #DB6B30 (RGB 219, 107, 48)
  - Verde oliva apoyo: #719949 (RGB 113, 153, 73)
  - Verde pálido resaltado suave: #D9EA9A (RGB 217, 234, 154)
  - Azul marino acento puntual: #003A70 (RGB 0, 58, 112)

## Funcionalidades Clave
- Dos vistas independientes fieles al PDF: UPCJ e ISN.
- Layout compacto con colapsar/expandir, zoom, paneo y buscador con enfoque automático.
- Edición en vivo mediante NodeDrawer lateral derecho con guardado persistente.
- Exportación a PDF horizontal de alta nitidez con encabezado corporativo.

## Reglas de Código
- Código limpio y modular, sin comentarios inline.
- Modificaciones puntuales sin reescribir archivos completos innecesariamente.
