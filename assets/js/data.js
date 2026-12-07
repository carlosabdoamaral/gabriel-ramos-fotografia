/*
 * Textos do site. As FOTOS não ficam aqui: vêm das pastas do Gabriel
 * (veja docs/GUIA-DO-GABRIEL.txt) e são geradas em fotos/fotos.js por
 * `npm run fotos`. `pasta` é o nome da pasta de cada tipo de evento.
 */
window.SITE = {
  nome: "Gabriel Ramos",
  whatsapp: "5548988236599",
  instagram: "https://www.instagram.com/gabrielramosfotografia_/",
  regiao: "Florianópolis e região",

  pastasFixas: { hero: "Capa do site", retrato: "Sobre mim" },

  categorias: [
    {
      id: "aniversarios",
      pasta: "Aniversários",
      nome: "Aniversários",
      kicker: "Infantis e família",
      resumo: "A festa inteira, e os detalhes que passam rápido demais.",
      texto:
        "Do primeiro olhar para o bolo ao abraço dos avós. Cobertura discreta, que deixa a festa acontecer e guarda o que ninguém viu.",
    },
    {
      id: "batizados",
      pasta: "Batizados e Cerimônias",
      nome: "Batizados & Cerimônias",
      kicker: "Momentos de fé",
      resumo: "Silêncio, luz natural e respeito ao rito.",
      texto:
        "Batizados, primeira comunhão e celebrações religiosas fotografados com sensibilidade, sem interferir na cerimônia.",
    },
    {
      id: "ensaios",
      pasta: "Ensaios",
      nome: "Ensaios",
      kicker: "Família, casal, individual",
      resumo: "Ao ar livre, sem pose dura, com tempo para acontecer.",
      texto:
        "Ensaios externos em Florianópolis e região, com direção leve para que a foto pareça com vocês, não com um catálogo.",
    },
    {
      id: "corporativo",
      pasta: "Corporativo",
      nome: "Corporativo",
      kicker: "Retratos e institucional",
      resumo: "Imagem profissional à altura do seu trabalho.",
      texto:
        "Retratos para perfis profissionais, fotos de equipe e de espaço, e cobertura de eventos de empresas e instituições.",
    },
    {
      id: "eventos",
      pasta: "Eventos e Esporte",
      nome: "Eventos & Esporte",
      kicker: "Movimento e bastidores",
      resumo: "Ação, emoção e o registro que conta a história do dia.",
      texto:
        "Festas, eventos sociais e esportivos, palestras e congressos, registrados com atenção ao movimento e aos bastidores.",
    },
  ],
};
