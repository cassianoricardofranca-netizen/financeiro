# Financeiro Campo Bom Futsal — acesso da diretoria

App publicado via GitHub Pages em
https://cassianoricardofranca-netizen.github.io/financeiro/
(portaria separada em `/portaria/`, sem acesso ao financeiro).

## Backend: Supabase Auth + RLS (desde 18/12/2026)

- Login individual por e-mail/senha (Supabase Auth), recuperação por e-mail,
  troca de senha no app valendo em todos os aparelhos.
- Dados no Postgres do projeto `ahvmbwxqckbhzclwjavg`; permissão aplicada no
  servidor por Row Level Security, não só na tela.
- Papéis: **presidente** (Cassiano, total + gerenciamento de usuários/permissões),
  **admin** (Giomar, total financeiro) e **consulta** (somente leitura das telas
  liberadas; sócios/patrocinadores só pelas views públicas, sem CPF/foto/WhatsApp/contato).
- A chave no front é a publishable (pública por design); a segurança vem de
  Auth + RLS. `service_role`/secret key nunca vai ao front nem ao repositório.
- Lançamentos de presidente/admin salvam direto no servidor e sincronizam
  entre aparelhos. Auditoria automática por trigger (`audit_log`).
- O antigo `dados.enc.json` (pacote criptografado com senha compartilhada)
  foi desativado; distribuição de acessos só com login individual.

## Pendências de ativação

1. Criar usuários Auth de Cassiano (presidente) e Giomar (admin) e rodar
   `criar-usuarios-presidente-admin.sql` (pasta backend-migracao no workspace).
2. Ativar MFA nos dois; rodar os testes de permissão via API antes de
   convidar os 12 de consulta (convite individual, senha de cada um).
3. Backup: export semanal pelo app + dump mensal (plano free sem backup automático;
   projeto pausa após ~1 semana sem uso).

## Validação de segurança/usabilidade (18/12/2026)
- CSP sem `unsafe-inline` de script (JS/CSS externos cacheáveis), login como
  formulário (Enter funciona), troca de senha em diálogo com campo oculto e
  mínimo de 12 caracteres, sessão de 15 min encerra de verdade (logout).
- Consulta sem permissão vê só o Resumo; novo usuário nasce só com Lançamento.
- Datas no fuso America/Sao_Paulo; CSV protegido contra fórmula; links só https.
- Portaria: PIN novo com PBKDF2+salt (mín. 6 dígitos), bloqueio após 5 erros.
- SQL complementar a rodar no Supabase: `endurecimento-validacao-2026-12-18.sql`
  (app_settings p/ meta e orçamentos, constraints, proteção do presidente).
