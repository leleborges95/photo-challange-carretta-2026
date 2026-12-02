# Photo Challenge Carretta 2026

## O que já está pronto
- Interface responsiva para celular e computador.
- 13 missões em 10/12/2026: primeira às 20h30, última às 23h30, em intervalos de 15 minutos; encerramento às 23h45.
- Contagem regressiva baseada no horário de Brasília.
- Seleção de foto do celular, limite de 10 MB e consentimento.
- Estrutura inicial para Supabase com fotos pendentes e galeria aprovada.

## 1. Data e horário já configurados
A data está configurada para **10/12/2026**, com início às **20h30** e missões a cada 15 minutos.
A missão 13 é liberada às **23h30** e fica disponível até **23h45**, para que os participantes tenham 15 minutos para realizá-la. O encerramento automático ocorre às 23h45.
O cálculo usa o fuso de Brasília (UTC-03:00).

## 2. Publicar no GitHub Pages
Este projeto é estático e não precisa de Vite, Node ou compilação.
Na raiz do repositório devem ficar `index.html`, `style.css`, `app.js`, `config.js` e `supabase-schema.sql`.
Em Settings > Pages, selecione Deploy from a branch, branch `main`, pasta `/ (root)`.
Aguarde a publicação e use o endereço do repositório:
https://leticiaborges95.github.io/carretta-photo-challenge/

## 3. Ativar envio real de fotos
Crie um projeto no Supabase. No SQL Editor, execute `supabase-schema.sql`.
Copie Project URL e anon/publishable key para `config.js`.
Atenção: o SQL fornecido cria a estrutura básica de envio pendente; a aprovação administrativa autenticada e a exibição da galeria precisam ser configuradas antes do evento. Não compartilhe a service_role key.

## 4. QR Code
Depois que o endereço público estiver funcionando, gere um QR Code apontando para:
https://leticiaborges95.github.io/carretta-photo-challenge/
O mesmo QR Code pode ser usado durante todo o evento.
