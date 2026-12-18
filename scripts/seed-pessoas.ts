// Carrega pessoas, preferências e coordenadores de um arquivo LOCAL (fora do git).
// Uso: npm run db:seed-pessoas            (lê pessoas.local.json)
//      npm run db:seed-pessoas -- outro.json
// Modelo do arquivo: pessoas.exemplo.json
import { config } from "dotenv";
config({ path: ".env.local" });

import { readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { db, schema as s } from "../src/db/client";
import { gerarHash } from "../src/lib/senha";

type Nivel = "gosta" | "pode";
interface PessoaArquivo {
  nome: string;
  apelido?: string;
  telefone?: string;
  email?: string;
  /** slug da função → "gosta" | "pode". Função ausente = nunca. */
  preferencias?: Record<string, Nivel>;
  /** A senha só é gravada como hash. Troque-a no painel depois do primeiro acesso. */
  coordenador?: { usuario: string; senha: string; telefoneWhatsapp?: string; permissao: "admin" | "escala" | "consulta" };
}

async function main() {
  const arquivo = process.argv[2] ?? "pessoas.local.json";
  const pessoas: PessoaArquivo[] = JSON.parse(readFileSync(arquivo, "utf8"));
  const d = db();
  const funcoes = new Map((await d.select().from(s.funcoes)).map((f) => [f.slug, f.id]));
  if (funcoes.size === 0) throw new Error("Rode antes: npm run db:seed");

  for (const p of pessoas) {
    const dados = {
      nome: p.nome,
      apelido: p.apelido ?? p.nome.split(" ")[0],
      telefone: p.telefone?.replace(/\D/g, "") || null,
      email: p.email?.toLowerCase() || null,
    };
    const [existe] = await d.select({ id: s.pessoas.id }).from(s.pessoas).where(eq(s.pessoas.nome, p.nome));
    const id = existe
      ? (await d.update(s.pessoas).set(dados).where(eq(s.pessoas.id, existe.id)), existe.id)
      : (await d.insert(s.pessoas).values(dados).returning({ id: s.pessoas.id }))[0].id;

    await d.delete(s.preferencias).where(eq(s.preferencias.pessoaId, id));
    const prefs = Object.entries(p.preferencias ?? {}).map(([slug, nivel]) => {
      const funcaoId = funcoes.get(slug);
      if (!funcaoId) throw new Error(`Função desconhecida "${slug}" em ${p.nome}`);
      return { pessoaId: id, funcaoId, nivel };
    });
    if (prefs.length) await d.insert(s.preferencias).values(prefs);

    if (p.coordenador) {
      const c = {
        pessoaId: id,
        usuario: p.coordenador.usuario.toLowerCase(),
        senhaHash: await gerarHash(p.coordenador.senha),
        telefoneWhatsapp: p.coordenador.telefoneWhatsapp?.replace(/\D/g, "") || null,
        permissao: p.coordenador.permissao,
        ativo: true,
      };
      await d.insert(s.coordenadores).values(c).onConflictDoUpdate({ target: s.coordenadores.pessoaId, set: c });
    }
  }
  console.log(`✅ ${pessoas.length} pessoas carregadas de ${arquivo}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
