# Financeiro Campo Bom Futsal — acesso da diretoria

App de consulta financeira da diretoria/conselho, publicado via GitHub Pages
em `https://cecampobom2027.github.io/campobomfutsal/financeiro/`.

## Como funciona a segurança

GitHub Pages é **hospedagem estática**: não existe servidor nem banco de dados.
Um "login" comum em página estática seria apenas cosmético — qualquer pessoa
poderia ler os dados direto no repositório público.

Por isso os dados financeiros **não estão em texto aberto** neste repositório:

- `dados.enc.json` guarda o financeiro **criptografado (AES-256-GCM)** com uma
  chave de dados aleatória.
- Para cada pessoa autorizada, essa chave fica "embrulhada" (criptografada)
  com uma chave derivada da senha dela (PBKDF2-SHA256, 600 mil iterações).
- Sem a senha de uma pessoa autorizada, o arquivo público é só texto cifrado.
- Nenhuma senha, CPF, telefone ou chave Pix é publicada.

Níveis: **acesso total** (Cassiano e Giomar) e **somente consulta**
(diretoria/conselho/fiscal). A consulta é somente leitura na interface;
como não há servidor, a proteção real é a criptografia acima.

## Limitações (importante)

- A senha inicial de consulta é compartilhada e fraca: quem souber dela e um
  nome autorizado abre a consulta. Trocar a senha no app vale por aparelho.
  Para revogar de verdade, é preciso gerar novo arquivo criptografado com
  senhas novas e publicar de novo.
- Lançamentos feitos no modo administrador ficam no aparelho até exportar o
  `dados.enc.json` atualizado e publicar (commit) neste repositório.
- Não há sincronização em tempo real nem trilha de auditoria de servidor.

## Evolução recomendada

Quando o clube quiser acesso simultâneo com edição ao vivo, migrar o backend
para um serviço com autenticação e banco (ex.: Supabase com Row Level
Security, ou Cloudflare Workers + D1), mantendo este front-end no GitHub
Pages. Aí login, permissões e revogação passam a ser de servidor.

## Atualizar os dados

1. Cassiano/Giomar entra com acesso total, lança e clica em
   "Exportar dados atualizados (criptografado)".
2. O arquivo `dados.enc.json` exportado substitui o deste repositório
   (commit na branch `main`). A página passa a mostrar os dados novos.
