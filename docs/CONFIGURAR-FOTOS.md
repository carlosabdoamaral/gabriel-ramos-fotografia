# Configurar a sincronização de fotos (uma vez só)

Fluxo: o Gabriel coloca fotos em pastas no Google Drive. De hora em hora, a GitHub Action
`.github/workflows/publicar.yml` confere a pasta. Se algo mudou, ela baixa as fotos, otimiza
(WebP em dois tamanhos, rotação corrigida, **sem EXIF/GPS**) e publica no GitHub Pages.
O Gabriel nunca mexe no GitHub.

## 1. Pasta no Google Drive

1. Crie uma pasta `Site Gabriel Ramos` com estas subpastas (os nomes vêm de `assets/js/data.js`;
   acentos, maiúsculas e "&"/"e" tanto faz):
   `Capa do site`, `Sobre mim`, `Aniversários`, `Batizados e Cerimônias`, `Ensaios`,
   `Corporativo`, `Eventos e Esporte`.
2. Coloque `docs/GUIA-DO-GABRIEL.txt` na raiz da pasta. Arquivos soltos na raiz são ignorados.
3. Compartilhe com o Gabriel como **Editor**.
4. Copie o **id da pasta**: é o trecho da URL depois de `/folders/`.

## 2. Conta de serviço do Google (só leitura)

1. No [Google Cloud Console](https://console.cloud.google.com/), crie um projeto (ex.: `site-gabriel`).
2. Ative a **Google Drive API**.
3. Em *IAM e administrador > Contas de serviço*, crie uma conta (ex.: `fotos-site`). Ela não precisa de papel no projeto.
4. Em *Chaves > Adicionar chave > JSON*, baixe o arquivo. Guarde com cuidado: é uma credencial.
5. No Drive, compartilhe a pasta `Site Gabriel Ramos` com o e-mail da conta de serviço como **Leitor**.
   Não deixe a pasta pública.

## 3. GitHub

1. Crie o repositório e faça push deste projeto na branch `main`.
2. *Settings > Pages > Source*: **GitHub Actions**.
3. *Settings > Secrets and variables > Actions*, crie dois segredos:
   - `GDRIVE_SA_JSON`: o conteúdo inteiro do JSON do passo 2.4
   - `GDRIVE_FOLDER_ID`: o id do passo 1.4
4. Em *Actions > Publicar site > Run workflow*, rode a primeira vez e confira o log.
   Os avisos (pasta com nome errado, foto em HEIC etc.) aparecem no passo "Baixar e otimizar as fotos".

## Monitoramento

- Se uma execução falhar, o GitHub manda e-mail para quem configurou o agendamento
  (*Settings > Notifications > Actions* da sua conta). Confirme que está ligado.
- Proteção contra apagar tudo: se a pasta não for encontrada ou não tiver nenhuma subpasta
  reconhecida, a execução falha e o site continua como estava.
- O GitHub desliga agendamentos de repositórios sem commits há 60 dias. A própria Action
  faz um commit vazio depois de 50 dias para continuar ativa.
- Custo: o agendamento sem mudanças termina em segundos. Repositório público tem minutos de
  Actions ilimitados.

## Testar localmente

```powershell
npm install
npm run fotos -- "C:\caminho\para\Site Gabriel Ramos"
```

Com o Google Drive para computador, use a pasta sincronizada. O resultado vai para `fotos/`,
que fica fora do Git: só a Action publica fotos.

## Mudar nomes ou adicionar um tipo de evento

Edite `assets/js/data.js`: `pasta` é o nome da pasta, e um novo item em `categorias` cria um
novo tipo. Para criar a página nova, adicione o tipo em `tools/gerar-categorias.cjs` e rode
`npm run paginas`.
