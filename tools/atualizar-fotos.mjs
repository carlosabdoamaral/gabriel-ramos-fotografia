// Transforma as pastas de fotos do Gabriel em imagens otimizadas para o site.
//
// Uso:  npm run fotos -- "<pasta de origem>"
//       (sem argumento usa a variável FOTOS_ORIGEM ou ./fotos-origem)
//
// A pasta de origem tem uma subpasta por seção, com os nomes de assets/js/data.js
// ("Capa do site", "Sobre mim", "Aniversários", ...). Para cada foto:
//   - corrige a rotação (EXIF), redimensiona em dois tamanhos e converte para WebP;
//   - remove TODOS os metadados (inclusive localização GPS);
//   - nomeia pelo conteúdo (hash), então fotos sem mudança não são reprocessadas.
// Gera fotos/fotos.js e apaga de fotos/ o que não existe mais na origem.

import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "fotos");
const MANIFEST = path.join(OUT_DIR, "fotos.js");
const SOURCE = path.resolve(process.argv[2] || process.env.FOTOS_ORIGEM || path.join(ROOT, "fotos-origem"));

const ACCEPTED = new Set([".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"]);
const IGNORED = new Set(["desktop.ini", "thumbs.db", ".ds_store"]);
const QUALITY = 78;

// Textos e nomes das pastas vêm do mesmo arquivo que o site usa.
const ctx = { window: {} };
vm.runInNewContext(await fs.readFile(path.join(ROOT, "assets", "js", "data.js"), "utf8"), ctx);
const SITE = ctx.window.SITE;

const norm = (s) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&/g, " e ").replace(/[^a-z0-9]+/g, " ").trim();

// Seções: id de saída, nomes de pasta aceitos, tamanhos (px de largura) e quantas fotos usar.
const SECTIONS = [
  { id: "capa", key: "hero", names: [SITE.pastasFixas.hero], sizes: [1280, 2400], max: 1, label: "Gabriel Ramos Fotografia" },
  { id: "sobre", key: "retrato", names: [SITE.pastasFixas.retrato], sizes: [700, 1400], max: 1, label: "Gabriel Ramos, fotógrafo" },
  ...SITE.categorias.map((c) => ({ id: c.id, key: c.id, names: [c.pasta, c.nome], sizes: [800, 1800], max: Infinity, label: c.nome })),
];

const warnings = [];
const warn = (m) => warnings.push(m);

// Texto alternativo: usa o nome do arquivo quando ele descreve a foto; nomes de câmera viram texto genérico.
function altFor(file, section, n) {
  if (section.max === 1) return section.label;
  const stem = path.parse(file).name.replace(/[_-]+/g, " ").replace(/^\d+\s*/, "").trim();
  const cameraLike = !stem || /^(dsc|dscf|img|mg|dji|pxl|gopr|photo|foto|edit|copia|copy)?\s*\d[\d\s]*$/i.test(stem);
  return cameraLike ? `${section.label}, foto ${n} por Gabriel Ramos` : stem;
}

async function listDirs(dir) {
  try {
    return (await fs.readdir(dir, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return null;
  }
}

async function processPhoto(srcFile, section, n, keep) {
  const buf = await fs.readFile(srcFile);
  const hash = crypto.createHash("sha1").update(buf).digest("hex").slice(0, 10);
  const dir = path.join(OUT_DIR, section.id);
  const [small, large] = section.sizes.map((w) => path.join(dir, `${hash}-${w}.webp`));
  keep.add(small).add(large);

  const exists = async (f) => fs.access(f).then(() => true, () => false);
  if (!((await exists(small)) && (await exists(large)))) {
    await fs.mkdir(dir, { recursive: true });
    // sharp não copia metadados para a saída a menos que se peça (withMetadata), então GPS/EXIF somem aqui.
    const base = sharp(buf, { failOn: "error" }).rotate();
    await base.clone().resize({ width: section.sizes[0], withoutEnlargement: true }).webp({ quality: QUALITY }).toFile(small);
    await base.clone().resize({ width: section.sizes[1], withoutEnlargement: true }).webp({ quality: QUALITY }).toFile(large);
  }
  const { width, height } = await sharp(large).metadata();
  const rel = (f) => path.relative(ROOT, f).split(path.sep).join("/");
  const sw = Math.min(section.sizes[0], width);
  return { src: rel(large), sm: rel(small), sw, w: width, h: height, alt: altFor(path.basename(srcFile), section, n) };
}

async function main() {
  const dirs = await listDirs(SOURCE);
  // Proteção: se a origem não existe ou não tem nenhuma pasta reconhecida (ex.: sincronização falhou),
  // para tudo em vez de publicar um site sem fotos.
  if (!dirs) throw new Error(`Pasta de origem não encontrada: ${SOURCE}`);
  const byNorm = new Map(dirs.map((d) => [norm(d), d]));
  const matched = new Set();
  const plan = SECTIONS.map((s) => {
    const dir = s.names.map((n) => byNorm.get(norm(n))).find(Boolean);
    if (dir) matched.add(dir);
    return { section: s, dir };
  });
  if (!matched.size) throw new Error(`Nenhuma pasta reconhecida em ${SOURCE}. Esperado: ${SECTIONS.map((s) => s.names[0]).join(", ")}`);
  dirs.filter((d) => !matched.has(d)).forEach((d) => warn(`Pasta ignorada (nome não reconhecido): "${d}"`));

  const manifest = {};
  const keep = new Set();
  for (const { section, dir } of plan) {
    if (!dir) {
      warn(`Pasta "${section.names[0]}" não existe: a seção fica com molduras vazias.`);
      manifest[section.key] = section.max === 1 ? null : [];
      continue;
    }
    const entries = (await fs.readdir(path.join(SOURCE, dir), { withFileTypes: true })).filter((e) => e.isFile());
    const files = [];
    for (const e of entries) {
      const ext = path.extname(e.name).toLowerCase();
      if (IGNORED.has(e.name.toLowerCase()) || e.name.startsWith(".") || e.name.startsWith("~$")) continue;
      if (!ACCEPTED.has(ext)) { warn(`"${dir}/${e.name}": formato não aceito (exporte em JPG).`); continue; }
      files.push(e.name);
    }
    files.sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true, sensitivity: "base" }));
    if (files.length > section.max) warn(`"${dir}": usei só a primeira foto (pela ordem do nome); as outras ${files.length - section.max} foram ignoradas.`);

    const photos = [];
    for (const [i, f] of files.slice(0, section.max).entries()) {
      try {
        photos.push(await processPhoto(path.join(SOURCE, dir, f), section, i + 1, keep));
      } catch (err) {
        warn(`"${dir}/${f}": não consegui abrir a imagem (${err.message}).`);
      }
    }
    manifest[section.key] = section.max === 1 ? photos[0] || null : photos;
    console.log(`  ${dir}: ${photos.length} foto(s)`);
  }

  // Remove saídas antigas (fotos apagadas ou trocadas na origem).
  let removed = 0;
  for (const s of SECTIONS) {
    const dir = path.join(OUT_DIR, s.id);
    for (const f of (await fs.readdir(dir).catch(() => []))) {
      const full = path.join(dir, f);
      if (f.endsWith(".webp") && !keep.has(full)) { await fs.rm(full); removed++; }
    }
  }

  const body = `// Gerado por tools/atualizar-fotos.mjs a partir das pastas do Gabriel. Não edite à mão.\nwindow.FOTOS = ${JSON.stringify(manifest, null, 2)};\n`;
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(MANIFEST, body);

  console.log(`\nManifesto: ${path.relative(ROOT, MANIFEST)} · arquivos antigos removidos: ${removed}`);
  if (warnings.length) console.log(`\nAvisos:\n- ${warnings.join("\n- ")}`);
}

console.log(`Origem: ${SOURCE}\n`);
main().catch((err) => {
  console.error(`\nERRO: ${err.message}`);
  process.exit(1);
});
