import OpenAI from "openai";

const PAES_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    titulo: { type: "string" },
    asignatura: { type: "string" },
    eje: { type: "string" },
    habilidad: { type: "string" },
    nivel: { type: "string" },
    instrucciones_generales: { type: "string" },
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          numero: { type: "integer" },
          asignatura: { type: "string" },
          eje: { type: "string" },
          contenido: { type: "string" },
          habilidad: { type: "string" },
          dificultad: { type: "string", enum: ["Fácil", "Media", "Difícil"] },
          objetivo_evaluativo: { type: "string" },
          enunciado: { type: "string" },
          formulas_enunciado: {
            type: "array",
            items: { type: "string" }
          },
          visual: {
            type: "object",
            additionalProperties: false,
            properties: {
              tipo: { type: "string", enum: ["ninguno", "tabla", "grafico_svg", "figura_svg", "descripcion"] },
              titulo: { type: "string" },
              descripcion: { type: "string" },
              svg: { type: "string" },
              tabla: {
                type: "object",
                additionalProperties: false,
                properties: {
                  encabezados: { type: "array", items: { type: "string" } },
                  filas: {
                    type: "array",
                    items: { type: "array", items: { type: "string" } }
                  }
                },
                required: ["encabezados", "filas"]
              }
            },
            required: ["tipo", "titulo", "descripcion", "svg", "tabla"]
          },
          alternativas: {
            type: "array",
            minItems: 4,
            maxItems: 4,
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                letra: { type: "string", enum: ["A", "B", "C", "D"] },
                texto: { type: "string" },
                es_clave: { type: "boolean" },
                justificacion: { type: "string" },
                error_tipico: { type: "string" }
              },
              required: ["letra", "texto", "es_clave", "justificacion", "error_tipico"]
            }
          },
          clave: { type: "string", enum: ["A", "B", "C", "D"] },
          solucion_paso_a_paso: { type: "string" },
          formulas_solucion: {
            type: "array",
            items: { type: "string" }
          },
          retroalimentacion_estudiante: { type: "string" },
          validez_paes: { type: "string" },
          control_calidad: {
            type: "object",
            additionalProperties: false,
            properties: {
              unica_clave: { type: "boolean" },
              distractores_plausibles: { type: "boolean" },
              originalidad: { type: "string" },
              observaciones: { type: "string" }
            },
            required: ["unica_clave", "distractores_plausibles", "originalidad", "observaciones"]
          }
        },
        required: [
          "numero",
          "asignatura",
          "eje",
          "contenido",
          "habilidad",
          "dificultad",
          "objetivo_evaluativo",
          "enunciado",
          "formulas_enunciado",
          "visual",
          "alternativas",
          "clave",
          "solucion_paso_a_paso",
          "formulas_solucion",
          "retroalimentacion_estudiante",
          "validez_paes",
          "control_calidad"
        ]
      }
    }
  },
  required: ["titulo", "asignatura", "eje", "habilidad", "nivel", "instrucciones_generales", "items"]
};

function buildPrompt(config) {
  const cantidad = Math.max(1, Math.min(Number(config.cantidad || 5), 30));

  return `Actúa como un equipo experto de construcción y validación de ítems PAES Chile para el Preuniversitario Pedro de Valdivia.

PROPÓSITO
Crear ítems NUEVOS, ORIGINALES y equivalentes al estilo PAES. No copies preguntas, contextos, tablas, figuras, datos ni secuencias de resolución de documentos fuente.

CONFIGURACIÓN
- Asignatura: ${config.asignatura || "Todas / detectar según pertinencia"}
- Eje o tema: ${config.eje || "Según pertinencia PAES"}
- Habilidad: ${config.habilidad || "Según pertinencia PAES"}
- Cantidad exacta de ítems: ${cantidad}
- Dificultad: ${config.dificultad || "Mixta"}
- Apoyos visuales solicitados: ${config.visuales || "Según necesidad pedagógica"}
- Instrucción adicional: ${config.extra || "Sin instrucción adicional"}

REGLAS GENERALES
1. Devuelve exactamente ${cantidad} ítems.
2. Cada ítem debe tener 4 alternativas A-D y una única clave.
3. Los distractores deben ser plausibles y asociados a errores típicos reales.
4. La redacción debe ser clara, sobria y alineada al estilo PAES.
5. Incluye solución paso a paso para la versión docente.
6. Incluye retroalimentación breve para la versión interactiva.
7. No uses “todas las anteriores” ni “ninguna de las anteriores”.
8. No uses pistas evidentes por longitud, gramática o formato de alternativas.

REGLAS PARA LATEX
- El campo enunciado y solucion_paso_a_paso pueden incluir LaTeX inline con $...$.
- Además, toda fórmula importante debe repetirse, sin símbolos de dólar, en formulas_enunciado o formulas_solucion.
- Ejemplo válido para formulas_solucion: "x = 10\\cdot\\frac{12}{8}=15".
- No dejes formulas_enunciado ni formulas_solucion en null; usa [] si no hay fórmulas.

REGLAS PARA TABLAS, GRÁFICOS E IMÁGENES
- Si el ítem requiere una tabla, usa visual.tipo = "tabla" y completa visual.tabla.encabezados y visual.tabla.filas. No metas la tabla solo dentro del enunciado.
- Si el ítem requiere un gráfico o figura, usa visual.tipo = "grafico_svg" o "figura_svg" y entrega un SVG completo, simple, autocontenido, con width y height.
- El SVG debe usar solo elementos básicos: svg, line, rect, circle, path, text, polyline, polygon. No uses scripts, foreignObject, estilos externos ni imágenes externas.
- Si no requiere apoyo visual, usa visual.tipo = "ninguno", svg = "", tabla.encabezados = [], tabla.filas = [].

ASIGNATURAS PAES SOPORTADAS
- Competencia Lectora
- Matemática M1
- Matemática M2
- Ciencias Biología
- Ciencias Física
- Ciencias Química
- Historia y Ciencias Sociales

Devuelve SOLO JSON válido según el esquema solicitado.`;
}

function normalizeConfig(config = {}) {
  return {
    asignatura: String(config.asignatura || "").trim(),
    eje: String(config.eje || "").trim(),
    habilidad: String(config.habilidad || "").trim(),
    cantidad: Math.max(1, Math.min(Number(config.cantidad || 5), 30)),
    dificultad: String(config.dificultad || "Mixta").trim(),
    visuales: String(config.visuales || "Según necesidad").trim(),
    extra: String(config.extra || "").trim()
  };
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-app-token");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });

  try {
    const apiKey = (process.env.OPENAI_API_KEY || "").trim();
    const model = (process.env.OPENAI_MODEL || "gpt-4.1-mini").trim();

    if (!apiKey) {
      return res.status(500).json({
        error: "Falta OPENAI_API_KEY en Vercel. Crea la variable en Settings → Environment Variables."
      });
    }

    if (process.env.APP_TOKEN) {
      const token = req.headers["x-app-token"];
      if (token !== process.env.APP_TOKEN) return res.status(401).json({ error: "No autorizado" });
    }

    const body = req.body || {};
    const config = normalizeConfig(body.config || {});
    const files = Array.isArray(body.files) ? body.files : [];

    if (files.length > 5) {
      return res.status(400).json({ error: "Máximo recomendado: 5 PDFs por generación." });
    }

    const client = new OpenAI({ apiKey });
    const content = [];

    for (const f of files) {
      if (!f || !f.data || !f.name) continue;
      content.push({
        type: "input_file",
        filename: String(f.name).slice(0, 120),
        file_data: `data:${f.mime || "application/pdf"};base64,${f.data}`
      });
    }

    content.push({ type: "input_text", text: buildPrompt(config) });

    const response = await client.responses.create({
      model,
      input: [{ role: "user", content }],
      max_output_tokens: 14000,
      text: {
        format: {
          type: "json_schema",
          name: "paes_items",
          schema: PAES_SCHEMA,
          strict: true
        }
      }
    });

    const raw = response.output_text || "";
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (_err) {
      return res.status(502).json({
        error: "La respuesta del modelo no fue JSON válido.",
        raw: raw.slice(0, 2000)
      });
    }

    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(err.status || 500).json({
      error: err.message || "Error interno en generate.js",
      name: err.name || "Error",
      status: err.status || 500,
      model: (process.env.OPENAI_MODEL || "gpt-4.1-mini").trim()
    });
  }
}
