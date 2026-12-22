/**
 * F1.3 · S-01 e S-04 ligadas ao servidor de identidade. Domínio e
 * conferências de código, sem navegador nem banco (o servidor está coberto
 * em tests/fase1/identidade.test.ts).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chaveLegivel, destinoAposEntrada, regrasSenha, telaInicial } from "../src/domain/acesso.ts";

test("S-01 · a área inicial vem das competências da conta; sem competência, S-03", () => {
  assert.equal(telaInicial(["professor"]), "P-01");
  assert.equal(telaInicial(["coordenacao"]), "C-01");
  assert.equal(telaInicial(["direcao"]), "D-01");
  assert.equal(telaInicial(["professor", "direcao"]), "D-01");
  assert.equal(telaInicial(["coordenacao", "professor"]), "C-01");
  assert.equal(telaInicial([]), "S-03");
  assert.equal(telaInicial(["perfil-inventado"]), "S-03");
  // A-01 e T-01 a T-04 na V1.0 desde 11/12/2026.
  assert.equal(telaInicial(["atendimento"]), "A-01");
  assert.equal(telaInicial(["tecnico"]), "T-01");
  assert.equal(telaInicial(["tecnico", "professor"]), "P-01");
});

test("S-01/S-04 · regra da senha igual à do servidor (8+, letras e números)", () => {
  const ok = (s: string) => regrasSenha(s).every((r) => r.ok);
  assert.equal(ok("senha123"), true);
  assert.equal(ok("curta1"), false);
  assert.equal(ok("somenteletras"), false);
  assert.equal(ok("12345678"), false);
});

test("Segundo fator · chave do autenticador em grupos de quatro", () => {
  assert.equal(chaveLegivel("ABCDEFGHIJKL"), "ABCD EFGH IJKL");
  assert.equal(chaveLegivel("ABCDE"), "ABCD E");
});

test("S-01 · o usuário não escolhe perfil ao entrar e nada de senha fica no navegador", () => {
  const src = readFileSync("src/features/access/access.tsx", "utf8");
  assert.ok(!/localStorage|sessionStorage/.test(src), "sem armazenamento local de credenciais");
  assert.ok(!/Versão de demonstração|access-areas/.test(src), "sem seletor de perfil");
  assert.ok(src.includes("telaInicial("), "área definida pelas competências");
  const cliente = readFileSync("src/infrastructure/acesso-cliente.ts", "utf8");
  assert.ok(!/localStorage|sessionStorage|document\.cookie/.test(cliente));
});

test("S-01 · depois da entrada só volta para endereço interno do Portal", () => {
  assert.equal(destinoAposEntrada("/direcao/d-02/?x=1"), "/direcao/d-02/?x=1");
  for (const v of [undefined, "", "https://exemplo.test/", "//exemplo.test/", "/\\exemplo.test", "/login/?voltar=/x", "direcao/d-01/"])
    assert.equal(destinoAposEntrada(v), null, String(v));
});

test("BC-X-01: o topo da barra lateral da Coordenação oferece 'Voltar à Direção' só para a Direção", async () => {
  const { readFileSync } = await import("node:fs");
  const shell = readFileSync("src/components/templates/portal-shell.tsx", "utf8");
  // Primeiro grupo da barra lateral, no formato do "Acesso à Coordenação".
  assert.match(
    shell,
    /coordinationNavDirection: readonly NavGroup\[\] = \[\s*\{\s*label: "Acesso à Direção",\s*items: \[\["D-01", "Voltar à Direção", ArrowLeftRight\]\],\s*\},\s*\.\.\.coordinationNav,/,
  );
  // Só entra no menu da Coordenação quando quem navega é a Direção: pelo
  // endereço (acting=direcao) ou pela competência da conta na sessão.
  assert.match(
    shell,
    /profile === "coordenacao"\s*\?\s*acting\.direction \|\| contaDirecao\s*\?\s*coordinationNavDirection\s*:\s*coordinationNav/,
  );
  assert.match(shell, /contaDirecao = !!sessao\.dados\?\.competencias\?\.includes\("direcao"\)/);
});

test("BC-X-02: cache de leituras nunca mostra dado de outro caminho e respeita gravações", async () => {
  const { criarCacheLeituras, estadoLeitura } = await import("../src/infrastructure/cache-leituras.ts");
  const c = criarCacheLeituras();
  c.gravar("/api/a", "A", c.geracao());
  c.gravar("/api/b", "B", c.geracao());
  // leitura anterior era do caminho A; a tela trocou para B (com cache)
  assert.deepEqual(estadoLeitura("/api/b", { caminho: "/api/a", dados: "A" }, "/api/a", c), { dados: "B", carregando: false });
  // troca para caminho sem cache: mantém o anterior, com carregando
  assert.deepEqual(estadoLeitura("/api/z", { caminho: "/api/a", dados: "A" }, "/api/a", c), { dados: "A", carregando: true });
  // resposta de outro caminho nunca vira dado do atual: com a leitura do novo caminho, vale ela
  assert.deepEqual(estadoLeitura("/api/z", { caminho: "/api/z", dados: "Z" }, "/api/z", c), { dados: "Z", carregando: false });
  // "Tentar de novo" / releitura: a tentativa zera `concluido`, a tela volta a carregando
  assert.deepEqual(estadoLeitura("/api/z", undefined, null, c), { dados: undefined, carregando: true });
  // falha concluída (erro mostrado): não fica girando
  assert.deepEqual(estadoLeitura("/api/z", undefined, "/api/z", c), { dados: undefined, carregando: false });
  // gravação invalida; GET iniciado antes dela é descartado
  const antes = c.geracao();
  c.limpar();
  assert.equal(c.ler("/api/a"), undefined);
  assert.equal(c.gravar("/api/a", "velho", antes), false);
  assert.equal(c.ler("/api/a"), undefined);
  // validade
  let t = 0;
  const v = criarCacheLeituras(() => t, 100);
  v.gravar("/x", 1, v.geracao());
  t = 101;
  assert.equal(v.ler("/x"), undefined);
});

test("BC-X-02: saída, entrada e gravações limpam o cache", () => {
  const api = readFileSync("src/infrastructure/api-portal.ts", "utf8");
  assert.match(api, /finally \{[^}]*limparCacheLeituras\(\)/);
  const shell = readFileSync("src/components/templates/portal-shell.tsx", "utf8");
  assert.match(shell, /await sair\(\);\s*\} catch \{\}\s*limparCacheLeituras\(\)/);
  assert.match(readFileSync("src/features/access/access.tsx", "utf8"), /await entrar\(.*\);\s*\/\/ BC-X-02[^]*?limparCacheLeituras\(\)/);
});

test("BC-X-02: o efeito zera `concluido` a cada tentativa e não conclui GET descartado", () => {
  const api = readFileSync("src/infrastructure/api-portal.ts", "utf8");
  assert.match(api, /setConcluido\(null\)/);
  assert.match(api, /!ctl\.signal\.aborted && !descartada\) setConcluido/);
});

test("BC-X-02: leituras iguais em voo dividem um pedido; a sincronização só limpa o cache quando muda dados", async () => {
  const api = readFileSync("src/infrastructure/api-portal.ts", "utf8");
  // A geração na chave impede aproveitar pedido anterior a gravação ou troca de conta.
  assert.match(api, /const chave = geracao \+ " " \+ caminho/);
  assert.match(api, /if \(atual && !nova\) return atual/);
  assert.match(api, /lerCompartilhado<T>\(caminho, rodada > 0\)/);
  const sync = readFileSync("src/infrastructure/use-sincronizacao-emusys.ts", "utf8");
  assert.match(sync, /if \(r\.estado === "concluida"\) limparCacheLeituras\(\)/);
  assert.match(sync, /catch \{[^}]*limparCacheLeituras\(\)/);
});

test("S-01: acesso aceito troca o formulário pelo carregamento até a área abrir, com uma só leitura da sessão", () => {
  const src = readFileSync("src/features/access/access.tsx", "utf8");
  assert.match(src, /iniciarNavegacao\(\(\) =>\s*router\.push\(/);
  assert.match(src, /if \(entrando \|\| navegando\)\s*return \([^]*?<PageLoading/);
  assert.match(src, /await irParaArea\(s\)/);
  // O carregamento só começa depois que o servidor aceita a senha.
  assert.ok(src.indexOf("await entrar(") < src.indexOf("setEntrando(true);\n        const s ="));
});
