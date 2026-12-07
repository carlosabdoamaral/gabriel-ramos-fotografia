// Gera as páginas de categoria a partir de tools/categoria.template.html.
// Uso (na raiz do site): node tools/gerar-categorias.cjs
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const t = fs.readFileSync(path.join(__dirname, "categoria.template.html"), "utf8");
const pages = [
  ["aniversarios", "Aniversários", "Fotografia de aniversários infantis e de família em Florianópolis e região. Veja o portfólio e peça seu orçamento."],
  ["batizados", "Batizados & Cerimônias", "Fotografia de batizados, primeira comunhão e cerimônias religiosas em Florianópolis e região."],
  ["ensaios", "Ensaios", "Ensaios externos de família, casal e individuais em Florianópolis e região."],
  ["corporativo", "Corporativo", "Retratos profissionais, fotos de equipe e cobertura de eventos corporativos em Florianópolis e região."],
  ["eventos", "Eventos & Esporte", "Fotografia de eventos sociais, institucionais e esportivos em Florianópolis e região."],
];
for (const [id, nome, desc] of pages) {
  const html = t.replaceAll("{{ID}}", id).replaceAll("{{NOME}}", nome.replace("&", "&amp;")).replaceAll("{{DESC}}", desc);
  fs.writeFileSync(path.join(root, `${id}.html`), html);
}
console.log("Páginas geradas:", pages.map((p) => p[0]).join(", "));
