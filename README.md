# Proyecto Final del Curso de Finanzas Corporativas

**Desarrollado por:** Andrea Zamora, Víctor Hernández y José Salinas

Análisis financiero de **Administración e Inversiones Comerciales S.A.** (ADEINCO, NIT 890304297) con dashboard web interactivo.

## Estructura del proyecto

```
final_finanzas_corporativas2026/
├── data/           # Datos financieros (SIIS / Supersociedades)
├── dashboard/      # Aplicación web interactiva
└── README.md
```

## Dashboard financiero

### Requisito importante

El dashboard **debe ejecutarse con un servidor local**. Abrir `index.html` directamente (`file://`) no funciona por restricciones de CORS al cargar los archivos JSON y CSV.

### Cómo ejecutar

**Opción 1 — Python (recomendada):**

```bash
cd final_finanzas_corporativas2026
python -m http.server 8080
```

Abrir en el navegador: `http://localhost:8080/dashboard/`

**Opción 2 — Node.js (npx serve):**

```bash
cd final_finanzas_corporativas2026
npx serve
```

**Opción 3 — Live Server (VS Code / Cursor):**

Instalar la extensión "Live Server" y abrir `dashboard/index.html` con "Open with Live Server".

### Secciones del dashboard

1. **Resumen** — KPIs, alertas y evolución de ingresos/utilidad
2. **Estados Financieros** — Resultados, balance, tablas detalladas
3. **Indicadores** — Ratios de liquidez, endeudamiento, rentabilidad
4. **Flujo de Caja** — Operación, inversión, financiación
5. **Benchmark Sectorial** — Comparación vs peers CIIU 6493
6. **TRM** — Comportamiento histórico del tipo de cambio USD/COP

### Fuentes de datos

- Estados financieros e indicadores: SIIS — Supersociedades
- Benchmark sectorial: Analítica Empresarial
- TRM: serie histórica 5 años

### Tecnologías

- HTML5, CSS3 (Grid, Flexbox, Custom Properties)
- JavaScript ES Modules
- Chart.js 4.x (CDN)
