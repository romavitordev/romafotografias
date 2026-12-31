# Roma Fotografias 📷

> Portfólio de **Vitor Roma** montado como uma exposição: parede branca, salas temáticas e a foto como assunto.

🌐 **Ao vivo:** https://romavitordev.github.io/romafotografias/

Site estático feito à mão: HTML, CSS e JavaScript puros, sem frameworks e sem build. Tudo é renderizado a partir de um único manifesto ([`galeria/fotos.json`](galeria/fotos.json)).

## 🖼 Como a exposição funciona

- **Entrada** (`index.html`): a parede de destaques (lista `"destaques"` do manifesto), o índice das salas, o texto de parede (sobre) e o contato.
- **Salas**: cada categoria do manifesto é uma sala, numerada na ordem em que aparece no JSON. Dentro de cada sala, as obras aparecem na ordem do JSON: **as mais recentes primeiro** — foto nova entra no topo da sala. A exceção são as capturas virtuais (`"ordem": "serie"` no manifesto), agrupadas por jogo (primeiro The Last of Us, depois outros jogos e por fim Forza); lá a foto nova entra no fim.
- **Link direto pra foto**: cada foto tem um link próprio, `<sala>.html#<nome-do-arquivo>` (sem o prefixo, com hífens — ex.: `arquitetura.html#sombra-na-esquina`). Quem abre o link cai na sala com a foto já ampliada. Na foto ampliada, o botão **Copiar link** copia esse endereço (no celular, abre o compartilhar). O link vem do nome do arquivo, então editar o título não quebra links já divulgados — mas renomear o arquivo quebra.

| Sala | Página | Pasta | Prefixo |
|---|---|---|---|
| I. Retratos | `retratos.html` | `RetratosFotos/` | `ret_` |
| II. Resenha | `resenha.html` | `ResenhaFotos/` | `res_` |
| III. Fim de tarde | `tarde.html` | `TardeFotos/` | `tar_` |
| IV. Pelas ruas | `arquitetura.html` | `ArquiteturaFotos/` | `arq_` |
| V. Uma casa cheia de memórias | `memorias.html` | `MemoriasFotos/` | `mem_` |
| VI. Natureza | `natureza.html` | `NaturezaFotos/` | `nat_` |
| VII. Animais | `animais.html` | `AnimaisFotos/` | `ani_` |
| VIII. Máquinas | `maquinas.html` | `CarrosFotos/` | `car_` |
| IX. Capturas virtuais | `forza.html` | `ForzaFotos/` | `for_` (Forza), `game_` (outros games) |

## 🌎 Idiomas (PT / EN)

O menu de cima tem **PT | EN**. O idioma é escolhido assim: `?lang=pt` ou `?lang=en` na URL → a última escolha do visitante → o idioma do navegador (português vê PT; qualquer outro vê EN). Robôs de busca sempre leem o português; a versão em inglês é anunciada a eles com `hreflang` (`<página>?lang=en`).

- **Textos fixos** (menu, sobre, contato, botões): o HTML é escrito em português e o inglês fica no dicionário de [`assets/idioma.js`](assets/idioma.js). Elementos com `data-i18n="chave"` (ou `data-i18n-attr="atributo:chave"`) são trocados.
- **Salas**: só a descrição é traduzida, pelo campo `descricao_en` no manifesto. Sala nova sem ele mostra a descrição em português.
- **Nomes das fotos e das salas** são obra do autor e ficam **sempre no original**, em qualquer idioma.
- A página de estatísticas (`views.html`) é só para o dono do site e continua só em português.

## 📸 Como adicionar fotos (o jeito fácil)

1. Abra a pasta da sala aqui no GitHub.
2. **Add file → Upload files**, arraste as fotos e faça o commit.
3. Pronto. O resto é automático:
   - o [GitHub Action](.github/workflows/galeria.yml) **otimiza** as imagens (máx. 1920px, compressão web);
   - atualiza o **manifesto** `galeria/fotos.json` com as fotos novas;
   - gera as **miniaturas** (`miniaturas/`, 1000px) usadas na parede; a foto original abre no lightbox;
   - o GitHub Pages republica o site.

A foto entra no topo da sala com um título derivado do nome do arquivo (`ret_ensaio_ana.jpg` → "Ensaio ana"). Quer um título melhor? Edite o campo `"titulo"` dela em `galeria/fotos.json`: títulos editados **nunca** são sobrescritos.

**Parede de destaques:** a entrada se cura sozinha. A cada foto nova, [`scripts/curadoria.mjs`](scripts/curadoria.mjs) escolhe as 20 mais recentes, com no máximo 2 por série e 4 por sala, e arruma a parede para que cores parecidas fiquem próximas. Para interferir, edite o bloco `"curadoria"` em `galeria/fotos.json`:

| Opção | O que faz |
|---|---|
| `fixas` | fotos que sempre entram |
| `fora` | fotos que nunca entram |
| `favoritas` | passam na frente entre fotos do mesmo dia |
| `quantidade`, `porSerie`, `porSala` | tamanho da parede e limites |
| `automatica: false` | desliga tudo: a lista `"destaques"` volta a ser escolhida à mão, na ordem de exibição |

> Dica: evite exportar com moldura branca. Na parede, a própria página já faz o papel de passe-partout.

Substituiu uma foto mantendo o mesmo nome? Apague a miniatura correspondente em `miniaturas/` para que ela seja gerada de novo.

## 🗂 Estrutura

```
index.html              entrada: destaques, salas, sobre, contato
<sala>.html             uma página por sala (conteúdo vem do manifesto)
galeria/fotos.json      manifesto: salas, títulos, dimensões e destaques
miniaturas/             versões leves para a parede (geradas)
assets/styles.css       visual da exposição (Cormorant Garamond + Jost)
assets/main.js          parede, índice das salas, lightbox, formulário
scripts/gera-galeria.mjs  manifesto + miniaturas (roda no Action ou local)
scripts/curadoria.mjs   escolhe e arruma os destaques da entrada
.github/workflows/galeria.yml  otimização, manifesto e miniaturas automáticos
```

### Criar uma sala nova

1. Crie a pasta (ex.: `EventosFotos/`) com as fotos.
2. Adicione a categoria em `galeria/fotos.json` (`slug`, `pagina`, `titulo`, `descricao`, `capa`, `pasta`, `fotos: []`).
3. Copie uma página de sala (ex.: `resenha.html`) para `eventos.html` e troque `data-sala`, `<title>` e o texto do cabeçalho.
4. Inclua a pasta nos `paths` e no laço de otimização do workflow, e a página no `sitemap.xml`.

## 🔧 Rodar local

Qualquer servidor estático serve (o `fetch` do manifesto não funciona via `file://`):

```bash
npx http-server . -p 3001
# http://localhost:3001
```

Para atualizar o manifesto e as miniaturas localmente (usa ImageMagick ou ffmpeg):

```bash
node scripts/gera-galeria.mjs
```

## ✉️ Contato do site

- Formulário: Formspree (endpoint em `index.html`)
- WhatsApp, e-mail, Instagram e VSCO: links diretos na seção de contato
