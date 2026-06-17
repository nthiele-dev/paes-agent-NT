# Constructor PAES GPT — v2

Aplicación web para generar evaluaciones PAES con GPT y descargar:

- Word docente con clave, solución, distractores y control de calidad.
- Word estudiante solo con preguntas y alternativas.
- HTML interactivo con corrección inmediata.
- JSON estructurado del banco de ítems.

## Estructura

```text
paes-gpt-agent/
├── api/
│   └── generate.js
├── public/
│   └── index.html
├── package.json
├── .gitignore
└── README.md
```

> Importante: esta versión no necesita `vercel.json`. Si existe, elimínalo.

## Variables de entorno en Vercel

Crear dos variables separadas:

```text
OPENAI_API_KEY = sk-...
OPENAI_MODEL = gpt-4.1-mini
```

No pegar `OPENAI_API_KEY=` dentro del valor. No dejar espacios al final del modelo.

## Despliegue

1. Subir/reemplazar archivos en GitHub.
2. Eliminar `vercel.json` si existe.
3. Vercel hará redeploy automático.
4. Probar primero con 2 ítems y sin PDF.

## Mejoras v2

- Limpia espacios de `OPENAI_MODEL` con `.trim()`.
- JSON más estructurado para tablas, SVG y fórmulas.
- Tablas nativas en Word.
- SVG convertido a PNG para Word.
- Fórmulas LaTeX importantes convertidas a imagen para Word.
- HTML interactivo descargable.
