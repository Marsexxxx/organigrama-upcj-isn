cat << 'EOF' > AGENTS.md
# Organigrama Interactivo UPCJ / ISN

## Stack Técnico
- React + Vite + Tailwind CSS v4
- Motor de organigrama: d3-org-chart + d3
- Exportación a PDF: jsPDF combinado con exportación de alta resolución de d3-org-chart
- Iconografía: lucide-react

## Estilo Visual y Branding
- Estética Minimalist SaaS limpia (fondos blancos y grises muy suaves, bordes sutiles, tarjetas compactas).
- Paleta corporativa ASR Group:
  - Verde primario: #008F76 (RGB 0, 143, 118)
  - Verde acento: #7EC34A (RGB 126, 195, 74)
  - Neutros: escala slate/gray limpia.
- Semántica visual de tarjetas:
  - Posiciones UPCJ diferenciadas con badge sutil.
  - Vacantes y puestos temporales resaltados con etiquetas rojas claras y filtrables.
  - Cambios o ingresos recientes resaltables en amarillo suave.

## Funcionalidades Clave
- Vistas conmutables: Completo, ISN y UPCJ.
- Colapsar y expandir ramas, zoom, paneo y buscador con enfoque automático al nodo.
- Edición directa en la web mediante panel lateral (Drawer): editar puesto, titular, estatus, conteos de personal fijo/temporal, agregar subordinados, reasignar jefe o eliminar nodos.
- Exportación a PDF (árbol completo o vista actual) e importación/exportación de respaldo en JSON.
- Barra superior con KPIs en vivo (Total, Fijos, Temporales, Vacantes).

## Reglas de Código
- Código limpio y estrictamente modular (separar datos, componentes UI, lógica del árbol y utilidades de exportación).
- Sin comentarios inline innecesarios en el código.
- Al editar, aplicar cambios puntuales sin reescribir archivos completos innecesariamente.
EOF